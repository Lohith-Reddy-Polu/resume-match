# Resume match

Shows which job requirements a resume covers. Runs fully in the browser with Transformers.js and all-MiniLM-L6-v2.

Pipeline: split into lines, embed, find the closest resume line per requirement, score.

## Run
    python -m http.server      # open http://localhost:8000
    npm test

## Limits
Similarity of meaning is not proof of a skill. The thresholds are untuned.
