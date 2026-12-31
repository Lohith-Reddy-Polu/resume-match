"""AI pipeline: file -> text -> lines -> embeddings -> requirement-by-requirement match."""
import io
import re
from functools import lru_cache

import numpy as np
from docx import Document
from pypdf import PdfReader

MODEL = "BAAI/bge-small-en-v1.5"
STRONG, PARTIAL = 0.72, 0.60  # bge scores run high; starting guesses, tune on real examples
MAX_LINES = 200


def read_file(name: str, data: bytes) -> str:
    ext = name.lower().rsplit(".", 1)[-1]
    try:
        if ext == "pdf":
            text = "\n".join(p.extract_text() or "" for p in PdfReader(io.BytesIO(data)).pages[:10])
        elif ext == "docx":
            doc = Document(io.BytesIO(data))
            cells = [c.text for t in doc.tables for row in t.rows for c in row.cells]
            text = "\n".join([p.text for p in doc.paragraphs] + cells)
        elif ext in ("txt", "md"):
            text = data.decode("utf-8", errors="ignore")
        else:
            raise ValueError("Use a PDF, DOCX or TXT file.")
    except ValueError:
        raise
    except Exception as exc:
        raise ValueError(f"Could not read {name}. Is the file damaged or locked?") from exc
    if not text.strip():
        raise ValueError(f"No text found in {name}. Scanned PDFs are not supported yet.")
    return text


def split_lines(text: str) -> list[str]:
    # PDFs wrap sentences: join a line that starts in lower case to the one before.
    text = re.sub(r"(?<![.!?:;])\n(?=[a-z])", " ", text.replace("\r", ""))
    parts = re.split(r"\n|•|●|▪|;|(?<=[.!?])\s+", text)
    cleaned = (re.sub(r"^\s*(?:[-*–]|\d+[.)])\s+", "", p).strip() for p in parts)
    return list(dict.fromkeys(p for p in cleaned if len(p) >= 12))[:MAX_LINES]


@lru_cache(maxsize=1)
def _model():
    from fastembed import TextEmbedding
    return TextEmbedding(MODEL, threads=1)


def embed(texts: list[str]) -> np.ndarray:
    v = np.array(list(_model().embed(texts, batch_size=16)))
    return v / np.linalg.norm(v, axis=1, keepdims=True)


def match(resume: str, job: str) -> dict:
    have, need = split_lines(resume), split_lines(job)
    if not have or not need:
        raise ValueError("Add a fuller resume and job description.")
    sims = embed(need) @ embed(have).T
    rows = []
    for i, requirement in enumerate(need):
        j = int(sims[i].argmax())
        s = float(sims[i, j])
        level = "covered" if s >= STRONG else "partial" if s >= PARTIAL else "missing"
        rows.append({"requirement": requirement, "evidence": have[j], "similarity": round(s, 3), "level": level})
    points = {"covered": 1, "partial": 0.5, "missing": 0}
    score = round(100 * sum(points[r["level"]] for r in rows) / len(rows))
    return {"score": score, "rows": sorted(rows, key=lambda r: r["similarity"])}


def add_github(result: dict, lines: list[tuple[str, str]]) -> None:
    """For requirements the resume does not cover, point to a repo that might."""
    gaps = [r for r in result["rows"] if r["level"] != "covered"]
    if not gaps or not lines:
        return
    sims = embed([r["requirement"] for r in gaps]) @ embed([l for _, l in lines]).T
    for i, row in enumerate(gaps):
        j = int(sims[i].argmax())
        if sims[i, j] >= PARTIAL:
            row["github"] = {"repo": lines[j][0], "line": lines[j][1]}
