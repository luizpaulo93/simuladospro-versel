from fastapi import FastAPI, File, UploadFile, HTTPException, Form
from fastapi.middleware.cors import CORSMiddleware
from typing import Optional
import cv2
import numpy as np
import uvicorn
import base64
from omr_engine import process_omr_image

app = FastAPI(title="SimuladosPro OMR Engine")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.post("/api/scan")
async def scan_exam(
    file: Optional[UploadFile] = File(None),
    base64_image: Optional[str] = Form(None),
    question_count: int = Form(90)
):
    try:
        if file:
            if not file.content_type.startswith("image/"):
                raise HTTPException(status_code=400, detail="Invalid file type. Please upload an image.")
            contents = await file.read()
            nparr = np.frombuffer(contents, np.uint8)
        elif base64_image:
            # Handle base64 string, remove data header if present
            if ',' in base64_image:
                base64_image = base64_image.split(',')[1]
            contents = base64.b64decode(base64_image)
            nparr = np.frombuffer(contents, np.uint8)
        else:
            raise HTTPException(status_code=400, detail="No image provided.")

        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

        if img is None:
            raise HTTPException(status_code=400, detail="Could not decode image.")

        # process_omr_image will return dict with answers, barcode, status
        result = process_omr_image(img, question_count=question_count)
        return {"success": True, "data": result}
    except Exception as e:
        return {"success": False, "error": str(e)}

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
