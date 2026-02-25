/// <reference lib="webworker" />

import jsQR from 'jsqr';
import cv from '@techstark/opencv-js';

// Configuration is now dynamic based on physical A4 dimensions

export type ProcessImagePayload = {
    imageData: ImageData;
    width: number;
    height: number;
    detectMarkersOnly?: boolean;
    code?: string | null;
    questionCount?: number;
    // Pass reference data so the worker can lookup the decoded payload
    schoolIds?: string[];
    classIds?: string[];
    examIds?: string[];
    studentCodes?: string[];
};

self.onmessage = async (e: MessageEvent<ProcessImagePayload>) => {
    const { imageData, width, height, detectMarkersOnly } = e.data;
    const startTime = performance.now();

    try {
        // 1. Read Image to OpenCV Mat
        const srcMat = cv.matFromImageData(imageData);

        // 2. Pre-processing
        const grayMat = new cv.Mat();
        cv.cvtColor(srcMat, grayMat, cv.COLOR_RGBA2GRAY);

        // Use adaptive thresholding to isolate dark shapes (fiducials) independent of lighting
        const blurredMat = new cv.Mat();
        cv.GaussianBlur(grayMat, blurredMat, new cv.Size(5, 5), 0, 0, cv.BORDER_DEFAULT);

        const threshMat = new cv.Mat();
        cv.adaptiveThreshold(blurredMat, threshMat, 255, cv.ADAPTIVE_THRESH_MEAN_C, cv.THRESH_BINARY_INV, 51, 15);

        // Morphological closing to fill small holes in the black squares caused by glare or print quality
        const kernel = cv.getStructuringElement(cv.MORPH_RECT, new cv.Size(5, 5));
        const morphMat = new cv.Mat();
        cv.morphologyEx(threshMat, morphMat, cv.MORPH_CLOSE, kernel);

        // 3. Find Contours to locate the 4 fiducial markers
        const contours = new cv.MatVector();
        const hierarchy = new cv.Mat();
        cv.findContours(morphMat, contours, hierarchy, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE);

        const fiducials: { x: number, y: number, area: number, rect: any }[] = [];

        for (let i = 0; i < contours.size(); ++i) {
            const cnt = contours.get(i);
            const area = cv.contourArea(cnt);

            // Fiducial area constraints: 10mm square. Allow it to be very small if far away.
            // 0.01% to 10% of the screen.
            if (area > (width * height) * 0.1 || area < (width * height) * 0.0001) {
                continue;
            }

            const peri = cv.arcLength(cnt, true);
            const approx = new cv.Mat();
            cv.approxPolyDP(cnt, approx, 0.04 * peri, true);

            // A square should have roughly 4 corners (approx Poly), but allow 4-8 due to noise
            if (approx.rows >= 4 && approx.rows <= 8) {
                const rect = cv.boundingRect(approx);
                const aspectRatio = rect.width / rect.height;

                // Allow extreme perspective distortion (0.3 to 3.0) to capture from tough angles
                if (aspectRatio >= 0.3 && aspectRatio <= 3.0) {
                    // Check if it's solid (filled). Fiducials are solid black.
                    // The bounding rect should have an area close to the contour area
                    const extent = area / (rect.width * rect.height);
                    if (extent > 0.45) {
                        const M = cv.moments(cnt, false);
                        if (M.m00 !== 0) {
                            const cX = M.m10 / M.m00;
                            const cY = M.m01 / M.m00;
                            fiducials.push({ x: cX, y: cY, area, rect });
                        }
                    }
                }
            }
            approx.delete();
        }

        let tl = null, tr = null, bl = null, br = null;

        if (fiducials.length >= 4) {
            // We expect exactly 8, but might find anywhere from 4 to 10 due to noise. 
            // Pick up to the top 12 largest squares to filter out Tiny noise.
            fiducials.sort((a, b) => b.area - a.area);
            const candidates = fiducials.slice(0, 12);

            // Find the global bounding box of all candidates to know where the extremes are
            const minX = Math.min(...candidates.map(f => f.x));
            const maxX = Math.max(...candidates.map(f => f.x));
            const minY = Math.min(...candidates.map(f => f.y));
            const maxY = Math.max(...candidates.map(f => f.y));

            // Assign the candidate closest to each mathematical corner
            const dist = (x1: number, y1: number, x2: number, y2: number) => (x1 - x2) ** 2 + (y1 - y2) ** 2;

            tl = candidates.reduce((best, f) => dist(f.x, f.y, minX, minY) < dist(best.x, best.y, minX, minY) ? f : best, candidates[0]);
            tr = candidates.reduce((best, f) => dist(f.x, f.y, maxX, minY) < dist(best.x, best.y, maxX, minY) ? f : best, candidates[0]);
            bl = candidates.reduce((best, f) => dist(f.x, f.y, minX, maxY) < dist(best.x, best.y, minX, maxY) ? f : best, candidates[0]);
            br = candidates.reduce((best, f) => dist(f.x, f.y, maxX, maxY) < dist(best.x, best.y, maxX, maxY) ? f : best, candidates[0]);

            // To ensure we don't pick the same marker for two corners (e.g. if badly framed), 
            // ensure there is a minimum distance between corners.
            const minSafeDistSq = ((maxX - minX) * 0.2) ** 2; // at least 20% of width
            if (
                dist(tl.x, tl.y, tr.x, tr.y) < minSafeDistSq ||
                dist(bl.x, bl.y, br.x, br.y) < minSafeDistSq ||
                dist(tl.x, tl.y, bl.x, bl.y) < minSafeDistSq ||
                dist(tr.x, tr.y, br.x, br.y) < minSafeDistSq
            ) {
                // Invalid layout, reset corners to force failure/empty
                tl = null; tr = null; bl = null; br = null;
            }
        }

        if ((!tl || !tr || !bl || !br) && detectMarkersOnly) {
            // Cleanup and return failure
            srcMat.delete(); grayMat.delete(); blurredMat.delete(); threshMat.delete(); morphMat.delete(); kernel.delete();
            contours.delete(); hierarchy.delete();

            self.postMessage({ type: 'ALIGNMENT_FAILED' });
            return;
        }

        // If we only want alignment check and we found the 4 anchors, return success
        if (detectMarkersOnly) {
            srcMat.delete(); grayMat.delete(); blurredMat.delete(); threshMat.delete(); morphMat.delete(); kernel.delete();
            contours.delete(); hierarchy.delete();

            self.postMessage({ type: 'ALIGNMENT_SUCCESS' });
            return;
        }

        // If we missed anchors during full scan, try to fall back or fail
        if (!detectMarkersOnly && !e.data.code) {
            // Proceed even without QR - barcode will be read after warp
        }
        if (!tl || !tr || !bl || !br) {
            // Bypass the error and return an empty grid so the user can manually input everything.
            const emptyAnswers: { questionNumber: number, selected: 'A' | 'B' | 'C' | 'D' | 'E' | 'NULL' | 'INVALID' }[] = [];
            const tq = e.data.questionCount || 90;
            for (let i = 1; i <= tq; i++) {
                emptyAnswers.push({ questionNumber: i, selected: 'NULL' });
            }

            srcMat.delete(); grayMat.delete(); blurredMat.delete(); threshMat.delete(); morphMat.delete(); kernel.delete();
            contours.delete(); hierarchy.delete();

            const endTime = performance.now();
            self.postMessage({
                type: 'PROCESSING_SUCCESS',
                payload: {
                    code: e.data.code,
                    answers: emptyAnswers,
                    confidence: 0,
                    processingTimeMs: endTime - startTime,
                }
            });
            return;
        }

        // Compute max width
        const widthA = Math.hypot(br.x - bl.x, br.y - bl.y);
        const widthB = Math.hypot(tr.x - tl.x, tr.y - tl.y);
        const targetWidth = Math.max(widthA, widthB);

        // Compute max height
        const heightA = Math.hypot(tr.x - br.x, tr.y - br.y);
        const heightB = Math.hypot(tl.x - bl.x, tl.y - bl.y);
        const targetHeight = Math.max(heightA, heightB);

        // Aspect Ratio Check to prevent badly distorted readings
        const aspectRatio = targetWidth / targetHeight;
        if (aspectRatio < 0.60 || aspectRatio > 0.85) { // Expected A4 ratio ~ 0.707
            srcMat.delete(); grayMat.delete(); blurredMat.delete(); threshMat.delete(); morphMat.delete(); kernel.delete();
            contours.delete(); hierarchy.delete();
            if (detectMarkersOnly) {
                self.postMessage({ type: 'ALIGNMENT_FAILED' });
            } else {
                self.postMessage({ type: 'PROCESSING_ERROR', error: 'Ângulo muito inclinado. Aproxime e alinhe novamente o documento.' });
            }
            return;
        }

        // Define source and destination arrays
        const srcTri = cv.matFromArray(4, 1, cv.CV_32FC2, [
            tl.x, tl.y, tr.x, tr.y, br.x, br.y, bl.x, bl.y
        ]);

        const dstTri = cv.matFromArray(4, 1, cv.CV_32FC2, [
            0, 0,
            targetWidth - 1, 0,
            targetWidth - 1, targetHeight - 1,
            0, targetHeight - 1
        ]);

        // Transform!
        const M = cv.getPerspectiveTransform(srcTri, dstTri);
        const warpedMat = new cv.Mat();
        const dsize = new cv.Size(targetWidth, targetHeight);

        // We warp the original color image, so we can convert it to grayscale cleanly
        cv.warpPerspective(srcMat, warpedMat, M, dsize, cv.INTER_LINEAR, cv.BORDER_CONSTANT, new cv.Scalar());

        // 1. Convert warpedMat to Grayscale
        const warpedGray = new cv.Mat();
        cv.cvtColor(warpedMat, warpedGray, cv.COLOR_RGBA2GRAY);

        // 2. Improve contrast before thresholding
        // CLAHE: Contrast Limited Adaptive Histogram Equalization
        const equalizedGray = new cv.Mat();
        cv.equalizeHist(warpedGray, equalizedGray);

        // Gaussian Blur to reduce noise from print texture
        const blurredWarped = new cv.Mat();
        cv.GaussianBlur(equalizedGray, blurredWarped, new cv.Size(3, 3), 0, 0, cv.BORDER_DEFAULT);

        // ADAPTIVE_THRESH_GAUSSIAN_C: blockSize 51, C 15 (balances extreme contrast from shadows without reading paper texture)
        const thresh = new cv.Mat();
        cv.adaptiveThreshold(blurredWarped, thresh, 255, cv.ADAPTIVE_THRESH_GAUSSIAN_C, cv.THRESH_BINARY_INV, 51, 15);

        // Morphological Dilation to thicken pencil/pen marks slightly
        const dilKernel = cv.getStructuringElement(cv.MORPH_ELLIPSE, new cv.Size(3, 3));
        const dilated = new cv.Mat();
        cv.dilate(thresh, dilated, dilKernel);
        dilKernel.delete();

        // ─── 2b. Read Binary Barcode Strip (right margin) ──────────────────────
        // Physical layout: barcodeX = pageWidth - fMarginX - BARCODE_W = 210 - 8 - 6 = 196mm
        // Strip is 6mm wide, 36 cells of 6mm each, centered vertically on A4
        const PAGE_W_MM = 210;
        const PAGE_H_MM = 297;
        const CELL_H_MM = 6;
        const BARCODE_W_MM = 6;
        const CELLS = 36;
        const BARCODE_X_MM = PAGE_W_MM - 8 - BARCODE_W_MM; // 196mm
        const TOTAL_H_MM = CELLS * CELL_H_MM;              // 216mm
        const BARCODE_START_Y_MM = (PAGE_H_MM - TOTAL_H_MM) / 2;

        // Scale: warped image pixels per mm
        const sX = targetWidth / PAGE_W_MM;
        const sY = targetHeight / PAGE_H_MM;

        // ─── 2a. Read QR Code from Warped Image ─────────────────────────────
        // Since perspective is corrected, jsQR has near 100% success rate here.
        let finalCode = e.data.code;
        if (!finalCode) {
            const warpedRgbaData = new Uint8ClampedArray(warpedMat.data);
            const qrResult = jsQR(warpedRgbaData, targetWidth, targetHeight, { inversionAttempts: 'dontInvert' });
            if (qrResult) {
                finalCode = qrResult.data;
            }
        }

        let barcodePayload: number | null = null;
        let syncOk = false;
        try {
            // Sample center of each cell using dilated map
            const bX = Math.floor(BARCODE_X_MM * sX + (BARCODE_W_MM * sX) / 2);
            const cellBits: boolean[] = [];
            for (let cell = 0; cell < CELLS; cell++) {
                const cellCenterY = Math.floor((BARCODE_START_Y_MM + cell * CELL_H_MM + CELL_H_MM / 2) * sY);
                const sampleW = Math.max(1, Math.floor(BARCODE_W_MM * sX * 0.6));
                const sampleH = Math.max(1, Math.floor(CELL_H_MM * sY * 0.5));
                const sampleX = Math.max(0, bX - Math.floor(sampleW / 2));
                const sampleY = Math.max(0, cellCenterY - Math.floor(sampleH / 2));

                if (sampleX + sampleW > dilated.cols || sampleY + sampleH > dilated.rows) break;

                const roi = dilated.roi(new cv.Rect(sampleX, sampleY, sampleW, sampleH));
                const fillRatio = cv.countNonZero(roi) / (sampleW * sampleH);
                roi.delete();

                cellBits.push(fillRatio > 0.35);
            }

            // Validate sync markers: cell 0 & 1 must be black, cells 34 & 35 must be black
            if (cellBits.length === 36 && cellBits[0] && cellBits[1] && cellBits[34] && cellBits[35]) {
                syncOk = true;
                let value = 0;
                for (let b = 0; b < 32; b++) {
                    if (cellBits[b + 2]) value |= (1 << (31 - b));
                }
                barcodePayload = value >>> 0; // ensure unsigned
            }
        } catch (_) {
            // barcode read failure is non-fatal
        }

        // 3. Bubble Grid — coordinates matched to the NEW PDF layout (AnswerSheetGenerator v2)
        //
        // PDF constants (must mirror AnswerSheetGenerator.tsx exactly):
        //   fMarginX=8, fSize=8  → contentLeft = 8+8+4 = 20mm
        //   barcodeX = 210-8-6 = 196  → contentRight = 196-4 = 192mm
        //   contentWidth = 192-20 = 172mm / 3 cols = 57.33mm per col
        //   qrY=18, qrSize=36 → dividerY = 18+36+8 = 62mm → startY = 62+6 = 68mm
        //   rowHeight = 7mm
        //   bubbleX = contentLeft + col*colWidth + 9 + opt*7.5
        //   bubbleRadius = 2.8mm
        const CONTENT_LEFT_MM = 20;                           // mm
        const COL_WIDTH_MM = 172 / 3;                      // 57.33mm
        const START_Y_MM = 68;                           // mm from top
        const ROW_HEIGHT_MM = 7;                            // mm
        const BUBBLE_OFFSET_MM = 9;                            // question number → first bubble
        const BUBBLE_STEP_MM = 7.5;                          // bubble-to-bubble spacing
        const BUBBLE_R_MM = 1.6;                          // sampling STRICT INNER CORE (1.6mm avoids 2.8mm printed circle edge)

        const answers: { questionNumber: number; selected: 'A' | 'B' | 'C' | 'D' | 'E' | 'NULL' | 'INVALID' }[] = [];

        const totalQuestions = e.data.questionCount || 90;
        const cols = 3;
        const questionsPerCol = Math.ceil(totalQuestions / cols);

        // Pixel-per-mm scale from the warped (perspective-corrected) image
        const scaleX = targetWidth / PAGE_W_MM;
        const scaleY = targetHeight / PAGE_H_MM;

        let questionIndex = 1;

        for (let col = 0; col < cols; col++) {
            for (let row = 0; row < questionsPerCol; row++) {
                if (questionIndex > totalQuestions) break;

                const optionLetters: ('A' | 'B' | 'C' | 'D' | 'E')[] = ['A', 'B', 'C', 'D', 'E'];
                // Store fill ratio per option so we can always pick the strongest mark
                const fillRatios: number[] = [0, 0, 0, 0, 0];

                // y-center of this row's bubbles
                const y_mm = START_Y_MM + row * ROW_HEIGHT_MM;
                const y_px = Math.floor(y_mm * scaleY);
                const rY_px = Math.max(2, Math.floor(BUBBLE_R_MM * scaleY));

                for (let opt = 0; opt < 5; opt++) {
                    // x-center of this bubble in mm
                    const x_mm = CONTENT_LEFT_MM + col * COL_WIDTH_MM + BUBBLE_OFFSET_MM + opt * BUBBLE_STEP_MM;
                    const x_px = Math.floor(x_mm * scaleX);
                    const rX_px = Math.max(2, Math.floor(BUBBLE_R_MM * scaleX));

                    const x = x_px - rX_px;
                    const y = y_px - rY_px;
                    const w = rX_px * 2;
                    const h = rY_px * 2;

                    if (x < 0 || y < 0 || x + w > dilated.cols || y + h > dilated.rows) continue;

                    const roi = dilated.roi(new cv.Rect(x, y, w, h));
                    fillRatios[opt] = cv.countNonZero(roi) / (w * h);
                    roi.delete();
                }

                // Pick the option above the threshold; if multiple, it's an invalid mark
                // FILL_THRESHOLD=0.20 (20%) — enough to capture 'X' and checkmarks in the inner core
                const FILL_THRESHOLD = 0.20;

                const marcacoesValidas = fillRatios
                    .map((f, i) => ({ opt: optionLetters[i], fill: f }))
                    .filter(o => o.fill >= FILL_THRESHOLD)
                    .sort((a, b) => b.fill - a.fill);

                let finalAnswer: 'A' | 'B' | 'C' | 'D' | 'E' | 'NULL' | 'INVALID' = 'NULL';

                if (marcacoesValidas.length > 0) {
                    if (marcacoesValidas.length > 1) {
                        // Se houver 2 marcações, só anula se a 2ª for realmente forte (maior que 60% da força da 1ª)
                        // Isso previne que sujeiras residuais/apaga mal-feita anulem a marcação clara.
                        if (marcacoesValidas[1].fill > marcacoesValidas[0].fill * 0.6) {
                            finalAnswer = 'INVALID';
                        } else {
                            finalAnswer = marcacoesValidas[0].opt;
                        }
                    } else {
                        finalAnswer = marcacoesValidas[0].opt;
                    }
                }

                answers.push({ questionNumber: questionIndex, selected: finalAnswer });
                questionIndex++;
            }
        }

        // Cleanup memory
        srcMat.delete();
        grayMat.delete();
        blurredMat.delete();
        threshMat.delete();
        morphMat.delete();
        kernel.delete();
        contours.delete();
        hierarchy.delete();
        srcTri.delete();
        dstTri.delete();
        M.delete();
        warpedMat.delete();
        warpedGray.delete();
        equalizedGray.delete();
        blurredWarped.delete();
        thresh.delete();
        dilated.delete();

        const endTime = performance.now();
        self.postMessage({
            type: 'PROCESSING_SUCCESS',
            payload: {
                code: finalCode,
                barcodePayload: barcodePayload,
                barcodeSyncOk: syncOk,
                answers: answers,
                confidence: syncOk ? 0.99 : 0.95,
                processingTimeMs: endTime - startTime,
            }
        });

    } catch (error: any) {
        self.postMessage({
            type: 'PROCESSING_ERROR',
            error: error.message || 'Unknown OpenCV error'
        });
    }
};
