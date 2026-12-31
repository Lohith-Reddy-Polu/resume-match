import { match } from "./pipeline.js";

const $ = (id) => document.getElementById(id);
let extractor;

async function embed(texts) {
  if (!extractor) {
    $("status").textContent = "Loading the model (first visit only)...";
    const { pipeline } = await import("https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2");
    extractor = await pipeline("feature-extraction", "Xenova/all-MiniLM-L6-v2");
  }
  $("status").textContent = "Comparing...";
  return (await extractor(texts, { pooling: "mean", normalize: true })).tolist();
}

$("go").addEventListener("click", async () => {
  $("go").disabled = true;
  $("results").replaceChildren();
  try {
    const { score, rows } = await match($("resume").value, $("job").value, embed);
    $("status").textContent = `Match score: ${score}/100 (weakest requirements first)`;
    for (const r of rows) {
      const card = document.createElement("div");
      card.className = `card ${r.level.toLowerCase()}`;
      for (const [tag, text] of [["strong", `${r.level}: ${r.requirement}`], ["p", `Closest resume line: ${r.evidence}`]]) {
        const el = document.createElement(tag);
        el.textContent = text; // textContent keeps pasted text from running as HTML
        card.append(el);
      }
      $("results").append(card);
    }
  } catch (err) {
    $("status").textContent = err.message;
  } finally {
    $("go").disabled = false;
  }
});
