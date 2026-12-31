# Resume match

Upload a resume (PDF, DOCX, TXT), add a job description, and see which requirements are covered.

FastAPI backend, all-MiniLM-L6-v2 embeddings (fastembed/ONNX), plain HTML, CSS and JS frontend.

## Run locally
    pip install -r requirements.txt
    uvicorn app:app          # http://localhost:8000
    pip install httpx && python tests/test_app.py

## Deploy (Render)
New > Blueprint > pick this repo.

## Limits
Similarity of meaning is not proof of a skill. Thresholds are untuned. Scanned PDFs are not supported.
