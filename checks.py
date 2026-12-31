"""Rule-based checks, no model: hard-skill keywords and resume hygiene."""
import re

SKILLS = """python java javascript typescript c++ golang rust sql nosql postgresql mysql mongodb redis kafka spark
airflow hadoop snowflake pandas numpy scikit-learn pytorch tensorflow xgboost lightgbm transformers llm rag
langchain nlp mlflow mlops docker kubernetes terraform aws azure gcp linux git ci/cd fastapi flask django
react node.js graphql rest grpc microservices tableau statistics
machine learning|deep learning|computer vision|data engineering|system design|a/b testing|feature engineering|recommendation"""
TERMS = [t for part in SKILLS.replace("\n", "|").split("|")
         for t in ([part] if part in ("machine learning", "deep learning", "computer vision", "data engineering",
                                      "system design", "a/b testing", "feature engineering") else part.split())]
WEAK = ("responsible for", "worked on", "helped", "involved in", "assisted")


def has(term: str, text: str) -> bool:
    return re.search(rf"(?<![\w+#]){re.escape(term)}(?![\w+#])", text, re.I) is not None


def keywords(resume: str, job: str) -> dict:
    wanted = [t for t in TERMS if has(t, job)]
    return {"found": [t for t in wanted if has(t, resume)], "missing": [t for t in wanted if not has(t, resume)]}


def health(resume: str) -> list[dict]:
    words = len(resume.split())
    bullets = [l for l in resume.splitlines() if len(l.split()) >= 6]
    numbered = sum(bool(re.search(r"\d", l)) for l in bullets)
    weak = [w for w in WEAK if w in resume.lower()]
    items = [
        ("Email address", bool(re.search(r"[\w.+-]+@[\w-]+\.\w+", resume)), "Add an email."),
        ("Phone number", bool(re.search(r"(\+?\d[\d\s-]{8,}\d)", resume)), "Add a phone number."),
        ("Education section", has("education", resume), "Add an Education heading."),
        ("Experience section", bool(re.search(r"experience|internship", resume, re.I)), "Add an Experience heading."),
        ("Skills section", bool(re.search(r"skills", resume, re.I)), "Add a Skills heading."),
        ("Length", 200 <= words <= 900, f"{words} words. Aim for 200 to 900."),
        ("Measured results", bool(bullets) and numbered / len(bullets) >= 0.3,
         f"{numbered} of {len(bullets)} longer lines have a number."),
        ("Strong verbs", not weak, "Replace: " + ", ".join(weak)),
    ]
    return [{"name": n, "ok": ok, "tip": "" if ok else tip} for n, ok, tip in items]
