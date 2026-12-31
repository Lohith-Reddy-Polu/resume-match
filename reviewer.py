"""Optional written review by an LLM through Hugging Face Inference Providers (paid credits)."""
import json
import os
import time
import urllib.request
from pathlib import Path

URL = "https://router.huggingface.co/v1/chat/completions"
MODEL = os.getenv("LLM_MODEL", "deepseek-ai/DeepSeek-V4.1-Flash")
DAILY_LIMIT = int(os.getenv("REVIEWS_PER_DAY", "25"))  # protects your credits on a public site
INSTRUCTIONS = (Path(__file__).parent / "prompts" / "reviewer.md").read_text()
_used: dict[str, int] = {}


def enabled() -> bool:
    return bool(os.getenv("HF_TOKEN"))


def review(resume: str, job: str) -> str:
    if not enabled():
        raise ValueError("AI review is not set up on this server.")
    day = time.strftime("%Y-%m-%d")
    if _used.get(day, 0) >= DAILY_LIMIT:
        raise ValueError("Today's AI review limit is used up.")
    _used[day] = _used.get(day, 0) + 1
    body = {
        "model": MODEL,
        "max_tokens": 2000,
        "temperature": 0.2,
        "messages": [
            {"role": "system", "content": INSTRUCTIONS},
            {"role": "user", "content": f"<resume>\n{resume[:12000]}\n</resume>\n<job>\n{job[:8000]}\n</job>"},
        ],
    }
    req = urllib.request.Request(URL, json.dumps(body).encode(), {
        "Authorization": f"Bearer {os.environ['HF_TOKEN']}", "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=90) as res:
            text = json.load(res)["choices"][0]["message"]["content"]
    except Exception as exc:
        print("review failed:", type(exc).__name__, getattr(exc, "code", ""))  # never log resume text
        raise ValueError("AI review failed. Check the token and credits.") from exc
    if not text:
        raise ValueError("The model returned an empty review. Try again.")
    return text
