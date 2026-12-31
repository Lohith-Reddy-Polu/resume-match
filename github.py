"""Public GitHub repos as extra evidence. No login: reads public data only."""
import json
import os
import re
import time
import urllib.error
import urllib.request

_cache: dict[str, tuple[float, list]] = {}


def _get(path: str, raw: bool = False):
    headers = {"User-Agent": "resume-match",
               "Accept": "application/vnd.github.raw+json" if raw else "application/vnd.github+json"}
    if os.getenv("GITHUB_TOKEN"):
        headers["Authorization"] = f"Bearer {os.environ['GITHUB_TOKEN']}"
    with urllib.request.urlopen(urllib.request.Request("https://api.github.com" + path, headers=headers), timeout=15) as r:
        body = r.read(2_000_000)
    text = body.decode("utf-8", "ignore")
    return text if raw else json.loads(text)


def evidence(username: str) -> list[tuple[str, str]]:
    """Returns (repo, line) pairs from the 6 most recently pushed non-fork repos."""
    if not re.fullmatch(r"[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})", username):
        raise ValueError("That does not look like a GitHub username.")
    hit = _cache.get(username.lower())
    if hit and time.time() - hit[0] < 3600:
        return hit[1]
    try:
        repos = _get(f"/users/{username}/repos?per_page=30&sort=pushed")
    except urllib.error.HTTPError as exc:
        raise ValueError("GitHub user not found." if exc.code == 404 else "GitHub rate limit reached. Try later.") from exc
    except OSError as exc:
        raise ValueError("Could not reach GitHub.") from exc
    lines = []
    for repo in [r for r in repos if not r.get("fork")][:6]:
        name = repo["name"]
        about = " ".join(filter(None, [repo.get("description"), repo.get("language"), *repo.get("topics", [])]))
        lines.append((name, f"{name}: {about}"))
        try:
            readme = _get(f"/repos/{username}/{name}/readme", raw=True)
        except OSError:
            continue
        useful = [l.strip(" #*-") for l in readme.splitlines()]
        lines += [(name, l[:300]) for l in useful if len(l.split()) >= 4 and not l.startswith(("!", "[", "<", "|"))][:20]
    _cache[username.lower()] = (time.time(), lines)
    return lines
