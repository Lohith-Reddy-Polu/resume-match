# Instructions for coding agents

Resume match: FastAPI backend, plain HTML/CSS/JS frontend, deployed on Render's free plan.

## Layout
- `app.py` routes; `pipeline.py` file reading and embedding match; `reviewer.py` LLM review; `checks.py` keyword and resume checks; `github.py` public repo evidence; `supabase.sql` tables and row security
- `prompts/reviewer.md` the LLM's runtime instructions; `web/` frontend; `tests/`

## Rules
- Never save or log resume or job text.
- Render file text with `textContent`, never `innerHTML`.
- Secrets come from environment variables. Never commit a token.
- Keep the server small: no PyTorch and no local LLM.
- Run `python tests/test_app.py` before committing. Pushing to `main` deploys.

- Every push must make a visible UI change and update `web/version.json` (version and a one-line note).

## Open work
- Tune STRONG and PARTIAL on labelled resume/requirement pairs.
