"""Backend: serves the page and the /api/match endpoint. Nothing uploaded is saved or logged."""
from pathlib import Path

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.staticfiles import StaticFiles

import pipeline

MAX_BYTES = 5 * 1024 * 1024
app = FastAPI(title="Resume match")


def text_from(upload: UploadFile | None, pasted: str) -> str:
    if upload is None or not upload.filename:
        return pasted[:50_000]
    data = upload.file.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise ValueError("Files must be under 5 MB.")
    return pipeline.read_file(upload.filename, data)[:50_000]


@app.get("/api/health")
def health():
    return {"ok": True}


@app.post("/api/match")
def match(resume: UploadFile | None = File(None), job_file: UploadFile | None = File(None),
          job_text: str = Form("")):
    try:
        return pipeline.match(text_from(resume, ""), text_from(job_file, job_text))
    except ValueError as exc:
        raise HTTPException(422, str(exc))


app.mount("/", StaticFiles(directory=Path(__file__).parent / "web", html=True), name="web")
