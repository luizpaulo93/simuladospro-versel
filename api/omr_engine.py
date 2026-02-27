import cv2
import numpy as np
import math

# PDF constants (mirroring AnswerSheetGenerator.tsx and omrWorker.ts exactly)
PAGE_W_MM = 210
PAGE_H_MM = 297
CELL_H_MM = 6
BARCODE_W_MM = 6
CELLS = 36
BARCODE_X_MM = PAGE_W_MM - 8 - BARCODE_W_MM # 196
TOTAL_H_MM = CELLS * CELL_H_MM # 216
BARCODE_START_Y_MM = (PAGE_H_MM - TOTAL_H_MM) / 2

CONTENT_LEFT_MM = 20
COL_WIDTH_MM = 172 / 3
START_Y_MM = 68
ROW_HEIGHT_MM = 7
BUBBLE_OFFSET_MM = 9
BUBBLE_STEP_MM = 7.5
BUBBLE_R_MM = 1.6
FILL_THRESHOLD = 0.20

def process_omr_image(src_img, question_count=90):
    gray = cv2.cvtColor(src_img, cv2.COLOR_BGR2GRAY)
    height, width = gray.shape

    # Pre-processing
    blurred = cv2.GaussianBlur(gray, (5, 5), 0)
    thresh = cv2.adaptiveThreshold(blurred, 255, cv2.ADAPTIVE_THRESH_MEAN_C, cv2.THRESH_BINARY_INV, 51, 15)

    # Morphological closing
    kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (5, 5))
    morph = cv2.morphologyEx(thresh, cv2.MORPH_CLOSE, kernel)

    # Contours
    contours, hierarchy = cv2.findContours(morph, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

    fiducials = []
    
    for cnt in contours:
        area = cv2.contourArea(cnt)
        if area > (width * height) * 0.1 or area < (width * height) * 0.0001:
            continue
            
        peri = cv2.arcLength(cnt, True)
        approx = cv2.approxPolyDP(cnt, 0.04 * peri, True)

        if 4 <= len(approx) <= 8:
            x, y, w, h = cv2.boundingRect(approx)
            aspect_ratio = w / float(h)
            
            if 0.3 <= aspect_ratio <= 3.0:
                extent = area / (w * h)
                if extent > 0.45:
                    M = cv2.moments(cnt)
                    if M["m00"] != 0:
                        cX = M["m10"] / M["m00"]
                        cY = M["m01"] / M["m00"]
                        fiducials.append({"x": cX, "y": cY, "area": area})

    if len(fiducials) < 4:
        raise Exception("ALIGNMENT_FAILED: Não foi possível localizar os 4 cantos.")

    # Sort by area and keep top 12
    fiducials.sort(key=lambda f: f["area"], reverse=True)
    candidates = fiducials[:12]

    minX = min(f["x"] for f in candidates)
    maxX = max(f["x"] for f in candidates)
    minY = min(f["y"] for f in candidates)
    maxY = max(f["y"] for f in candidates)

    def dist(x1, y1, x2, y2):
        return (x1 - x2)**2 + (y1 - y2)**2

    tl = min(candidates, key=lambda f: dist(f["x"], f["y"], minX, minY))
    tr = min(candidates, key=lambda f: dist(f["x"], f["y"], maxX, minY))
    bl = min(candidates, key=lambda f: dist(f["x"], f["y"], minX, maxY))
    br = min(candidates, key=lambda f: dist(f["x"], f["y"], maxX, maxY))

    minSafeDistSq = ((maxX - minX) * 0.2) ** 2

    if (dist(tl["x"], tl["y"], tr["x"], tr["y"]) < minSafeDistSq or
        dist(bl["x"], bl["y"], br["x"], br["y"]) < minSafeDistSq or
        dist(tl["x"], tl["y"], bl["x"], bl["y"]) < minSafeDistSq or
        dist(tr["x"], tr["y"], br["x"], br["y"]) < minSafeDistSq):
        raise Exception("ALIGNMENT_FAILED: Cantos muito próximos ou distorcidos.")

    # Compute target sizes
    widthA = math.hypot(br["x"] - bl["x"], br["y"] - bl["y"])
    widthB = math.hypot(tr["x"] - tl["x"], tr["y"] - tl["y"])
    targetWidth = int(max(widthA, widthB))

    heightA = math.hypot(tr["x"] - br["x"], tr["y"] - br["y"])
    heightB = math.hypot(tl["x"] - bl["x"], tl["y"] - bl["y"])
    targetHeight = int(max(heightA, heightB))

    aspectRatio = targetWidth / targetHeight
    if aspectRatio < 0.60 or aspectRatio > 0.85:
        raise Exception("PROCESSING_ERROR: Ângulo muito inclinado.")

    srcTri = np.array([
        [tl["x"], tl["y"]],
        [tr["x"], tr["y"]],
        [br["x"], br["y"]],
        [bl["x"], bl["y"]]
    ], dtype="float32")

    dstTri = np.array([
        [0, 0],
        [targetWidth - 1, 0],
        [targetWidth - 1, targetHeight - 1],
        [0, targetHeight - 1]
    ], dtype="float32")

    M = cv2.getPerspectiveTransform(srcTri, dstTri)
    warpedColor = cv2.warpPerspective(src_img, M, (targetWidth, targetHeight))

    warpedGray = cv2.cvtColor(warpedColor, cv2.COLOR_BGR2GRAY)
    equalizedGray = cv2.equalizeHist(warpedGray)
    blurredWarped = cv2.GaussianBlur(equalizedGray, (3, 3), 0)

    # Adaptive scale C=15, block=51
    thresh_warped = cv2.adaptiveThreshold(blurredWarped, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY_INV, 51, 15)

    # Dilation
    dilKernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
    dilated = cv2.dilate(thresh_warped, dilKernel)

    # Scale
    sX = targetWidth / PAGE_W_MM
    sY = targetHeight / PAGE_H_MM

    # Barcode
    barcodePayload = None
    syncOk = False
    
    bX = int(BARCODE_X_MM * sX + (BARCODE_W_MM * sX) / 2)
    cellBits = []

    for cell in range(CELLS):
        cellCenterY = int((BARCODE_START_Y_MM + cell * CELL_H_MM + CELL_H_MM / 2) * sY)
        sampleW = max(1, int(BARCODE_W_MM * sX * 0.6))
        sampleH = max(1, int(CELL_H_MM * sY * 0.5))
        sampleX = max(0, bX - int(sampleW / 2))
        sampleY = max(0, cellCenterY - int(sampleH / 2))
        
        if sampleX + sampleW > targetWidth or sampleY + sampleH > targetHeight:
            break

        roi = dilated[sampleY:sampleY+sampleH, sampleX:sampleX+sampleW]
        fillRatio = cv2.countNonZero(roi) / (sampleW * sampleH)
        cellBits.append(fillRatio > 0.35)

    if len(cellBits) == 36 and cellBits[0] and cellBits[1] and cellBits[34] and cellBits[35]:
        syncOk = True
        val = 0
        for b in range(32):
            if cellBits[b + 2]:
                val |= (1 << (31 - b))
        barcodePayload = val

    # Read bubbles
    answers = []
    cols = 3
    questionsPerCol = math.ceil(question_count / cols)
    questionIndex = 1

    for col in range(cols):
        for row in range(questionsPerCol):
            if questionIndex > question_count:
                break
            
            optionLetters = ['A', 'B', 'C', 'D', 'E']
            fillRatios = [0, 0, 0, 0, 0]

            y_mm = START_Y_MM + row * ROW_HEIGHT_MM
            y_px = int(y_mm * sY)
            rY_px = max(2, int(BUBBLE_R_MM * sY))

            for opt in range(5):
                x_mm = CONTENT_LEFT_MM + col * COL_WIDTH_MM + BUBBLE_OFFSET_MM + opt * BUBBLE_STEP_MM
                x_px = int(x_mm * sX)
                rX_px = max(2, int(BUBBLE_R_MM * sX))

                x = x_px - rX_px
                y = y_px - rY_px
                w = rX_px * 2
                h = rY_px * 2

                if x < 0 or y < 0 or x + w > targetWidth or y + h > targetHeight:
                    continue

                roi = dilated[y:y+h, x:x+w]
                fill_val = cv2.countNonZero(roi) / (w * h)
                fillRatios[opt] = fill_val

            marcacoesValidas = [{"opt": optionLetters[i], "fill": fillRatios[i]} for i in range(5) if fillRatios[i] >= FILL_THRESHOLD]
            marcacoesValidas.sort(key=lambda x: x["fill"], reverse=True)

            finalAnswer = 'NULL'
            if len(marcacoesValidas) > 0:
                if len(marcacoesValidas) > 1:
                    if marcacoesValidas[1]["fill"] > marcacoesValidas[0]["fill"] * 0.6:
                        finalAnswer = 'INVALID'
                    else:
                        finalAnswer = marcacoesValidas[0]["opt"]
                else:
                    finalAnswer = marcacoesValidas[0]["opt"]

            answers.append({"questionNumber": questionIndex, "selected": finalAnswer})
            questionIndex += 1

    return {
        "barcodePayload": barcodePayload,
        "barcodeSyncOk": syncOk,
        "answers": answers,
        "confidence": 0.99 if syncOk else 0.95
    }
