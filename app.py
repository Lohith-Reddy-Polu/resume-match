"""Backend: serves the page and the /api/match endpoint. Nothing uploaded is saved or logged."""
import os
from pathlib import Path

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.staticfiles import StaticFiles

import checks
import github
import pipeline
import reviewer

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
    return {"ok": True, "ai": reviewer.enabled(), "commit": os.getenv("RENDER_GIT_COMMIT", "local")[:7],
            "supabase_url": os.getenv("SUPABASE_URL", ""), "supabase_key": os.getenv("SUPABASE_ANON_KEY", "")}


@app.post("/api/match")
def match(resume: UploadFile | None = File(None), job_file: UploadFile | None = File(None),
          job_text: str = Form(""), ai: bool = Form(False), github_user: str = Form("")):
    try:
        cv, job = text_from(resume, ""), text_from(job_file, job_text)
        result = pipeline.match(cv, job)
        result["keywords"] = checks.keywords(cv, job)
        result["health"] = checks.health(cv)
        if github_user.strip():
            try:
                pipeline.add_github(result, github.evidence(github_user.strip()))
            except ValueError as exc:  # GitHub is a bonus, keep the match result
                result["github_error"] = str(exc)
    except ValueError as exc:
        raise HTTPException(422, str(exc))
    if ai:
        try:
            result["review"] = reviewer.review(cv, job)
        except ValueError as exc:  # keep the match result even if the review fails
            result["review"] = str(exc)
    return result


app.mount("/", StaticFiles(directory=Path(__file__).parent / "web", html=True), name="web")
