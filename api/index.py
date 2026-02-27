from fastapi import FastAPI, File, UploadFile, HTTPException, Form
from fastapi.middleware.cors import CORSMiddleware
from typing import Optional
import cv2
import numpy as np
import base64
import os
import sys

# Add the current directory to sys.path so we can import omr_engine
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from omr_engine import process_omr_image

app = FastAPI(title="SimuladosPro OMR Engine")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/api/health")
async def health_check():
    return {"status": "ok", "message": "SimuladosPro OMR Engine is running"}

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
            if ',' in base64_image:
                base64_image = base64_image.split(',')[1]
            contents = base64.b64decode(base64_image)
            nparr = np.frombuffer(contents, np.uint8)
        else:
            raise HTTPException(status_code=400, detail="No image provided.")

        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

        if img is None:
            raise HTTPException(status_code=400, detail="Could not decode image.")

        result = process_omr_image(img, question_count=question_count)
        return {"success": True, "data": result}
    except Exception as e:
        return {"success": False, "error": str(e)}

# Vercel entry point
# No uvicorn.run here as Vercel handles the execution
