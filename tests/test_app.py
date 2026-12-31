"""Run: python tests/test_app.py  (uses a fake model, so no download)"""
import io
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).parent.parent))
from docx import Document
from fastapi.testclient import TestClient

import pipeline
from app import app

pipeline.embed = lambda t: np.array([[1.0, 0] if "python" in s.lower() else [0, 1.0] for s in t])
client = TestClient(app)
doc = Document()
doc.add_paragraph("Built services in Python")
buf = io.BytesIO()
doc.save(buf)
job = {"job_text": "Strong Python skills\nKubernetes in production"}
r = client.post("/api/match", files={"resume": ("cv.docx", buf.getvalue())}, data=job)
assert r.status_code == 200 and r.json()["score"] == 50, r.text
assert client.post("/api/match", files={"resume": ("cv.exe", b"x")}, data=job).status_code == 422
assert client.post("/api/match", files={"resume": ("cv.pdf", b"broken")}, data=job).status_code == 422
assert client.post("/api/match", files={"resume": ("cv.txt", b"a" * 6_000_000)}, data=job).status_code == 422
assert client.get("/").status_code == 200

import json, os, urllib.request
import reviewer
os.environ["HF_TOKEN"] = "test"
urllib.request.urlopen = lambda req, timeout: io.BytesIO(json.dumps({"choices": [{"message": {"content": "VERDICT ok"}}]}).encode())
r = client.post("/api/match", files={"resume": ("cv.docx", buf.getvalue())}, data={**job, "ai": "true"})
assert r.json()["review"] == "VERDICT ok", r.text
reviewer.DAILY_LIMIT = 1
r = client.post("/api/match", files={"resume": ("cv.docx", buf.getvalue())}, data={**job, "ai": "true"})
assert "limit" in r.json()["review"] and r.json()["score"] == 50
import checks, github
assert checks.keywords("I use Python", "Need Python, C++ and Java") == {"found": ["python"], "missing": ["java", "c++"]}
assert not checks.has("java", "javascript")
github.evidence = lambda u: [("ml-repo", "python service")]
r = client.post("/api/match", files={"resume": ("cv.txt", b"Led a small team well")}, data={"job_text": "Strong Python skills", "github_user": "someone"})
assert r.json()["rows"][0]["github"]["repo"] == "ml-repo", r.text
for page in ("login", "signup", "forgot", "reset", "tracker"):
    assert client.get(f"/{page}.html").status_code == 200, page
print("tests passed")
