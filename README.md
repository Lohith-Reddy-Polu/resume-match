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

## Accounts and tracker (optional, Supabase free plan)
1. Create a project at supabase.com and run `supabase.sql` in the SQL editor.
2. Set `SUPABASE_URL` and `SUPABASE_ANON_KEY` (the anon or publishable key, never the service key) on the server.
3. In Supabase, under Authentication, set the Site URL to your Render URL and enable the Google provider.

## Limits
GitHub evidence covers public repos only.
Similarity of meaning is not proof of a skill. Thresholds are untuned. Scanned PDFs are not supported.
