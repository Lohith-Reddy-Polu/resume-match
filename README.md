# Resume match

Upload a resume (PDF, DOCX, TXT), add a job description, and see which requirements are covered.

FastAPI backend, bge-small-en-v1.5 embeddings (fastembed/ONNX), optional DeepSeek review, plain HTML, CSS and JS frontend.

## Run locally
    pip install -r requirements.txt
    uvicorn app:app          # http://localhost:8000
    pip install httpx && python tests/test_app.py

## Deploy (Render)
New > Blueprint > pick this repo.

## AI review (optional, costs credits)
Set `HF_TOKEN` (a token with Inference Providers permission). Instructions: `prompts/reviewer.md`.

## Limits
Similarity of meaning is not proof of a skill. Thresholds are untuned. Scanned PDFs are not supported.
