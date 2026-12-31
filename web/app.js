const $ = (id) => document.getElementById(id);
let rows = [];
let last = null; // latest result, also read by account.js

const json = (url) => fetch(url, { cache: "no-store" }).then((r) => r.json());
Promise.all([json("/api/health"), json("/version.json")]).then(([health, build]) => {
  $("aiBox").hidden = !health.ai;
  $("version").textContent = `v${build.version} (${health.commit}): ${build.news}`;
  $("version").hidden = false;
}).catch(() => {});

for (const drop of document.querySelectorAll(".drop")) {
  const input = drop.querySelector("input"), name = drop.querySelector(".name"), hint = name.textContent;
  const show = () => {
    drop.classList.toggle("full", input.files.length > 0);
    name.textContent = input.files[0]?.name ?? hint;
  };
  input.addEventListener("change", show);
  drop.addEventListener("dragover", (e) => { e.preventDefault(); drop.classList.add("over"); });
  drop.addEventListener("dragleave", () => drop.classList.remove("over"));
  drop.addEventListener("drop", (e) => {
    e.preventDefault();
    drop.classList.remove("over");
    input.files = e.dataTransfer.files;
    show();
  });
}

function el(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text; // never innerHTML: file contents are untrusted
  return node;
}

function draw(level) {
  const shown = rows.filter((r) => level === "all" || r.level === level);
  $("rows").replaceChildren(...shown.map((r) => {
    const card = el("article", "");
    card.className = `card ${r.level}`;
    card.append(el("small", r.level), el("p", r.requirement), el("p", `Closest resume line: ${r.evidence}`));
    if (r.github) card.append(el("p", `Possible proof on GitHub (${r.github.repo}): ${r.github.line}`));
    return card;
  }));
  if (!shown.length) $("rows").append(el("p", "Nothing in this group."));
  for (const b of $("tabs").children) b.classList.toggle("on", b.dataset.level === level);
}

function show(data) {
  rows = data.rows;
  const n = (l) => rows.filter((r) => r.level === l).length;
  $("score").textContent = data.score;
  $("ring").style.setProperty("--p", data.score);
  $("verdict").textContent = data.score >= 70 ? "Strong match" : data.score >= 45 ? "Partial match" : "Big gaps";
  $("counts").textContent = `${n("covered")} covered, ${n("partial")} partial, ${n("missing")} missing`;
    last = data;
    const chip = (text, level) => { const c = el("span", text); c.className = `chip ${level}`; return c; };
    const k = data.keywords;
    $("keywords").replaceChildren(...k.found.map((t) => chip(`✓ ${t}`, "covered")), ...k.missing.map((t) => chip(`✗ ${t}`, "missing")));
    if (!k.found.length && !k.missing.length) $("keywords").append(el("p", "No known skill keywords in this job description."));
    $("health").replaceChildren(...data.health.map((h) => el("li", `${h.ok ? "✅" : "⚠️"} ${h.name}${h.tip ? `: ${h.tip}` : ""}`)));
    $("review").textContent = data.review ?? "";
    $("review").hidden = !data.review;
    $("result").hidden = false;
    draw("all");
}

$("form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const form = new FormData(e.target);
  if (!form.get("resume").name) return void ($("status").textContent = "Add your resume file first.");
  if (!form.get("job_file").name && !form.get("job_text").trim())
    return void ($("status").textContent = "Paste or upload a job description.");
  $("go").disabled = true;
  $("result").hidden = true;
  $("status").textContent = "Reading and comparing...";
  const slow = setTimeout(() => ($("status").textContent = "Waking the server, this can take about a minute..."), 6000);
  try {
    const res = await fetch("/api/match", { method: "POST", body: form });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(typeof data.detail === "string" ? data.detail : "The server failed. Try again.");
    sessionStorage.setItem("result", JSON.stringify(data));
    sessionStorage.setItem("title", String(form.get("job_text")).trim().split("\n")[0].slice(0, 80));
    show(data);
    $("status").textContent = data.github_error ?? "";
  } catch (err) {
    $("status").textContent = err.message;
  } finally {
    clearTimeout(slow);
    $("go").disabled = false;
  }
});

$("tabs").addEventListener("click", (e) => e.target.dataset.level && draw(e.target.dataset.level));
$("copy").addEventListener("click", async () => {
  const text = rows.filter((r) => r.level === "missing").map((r) => `- ${r.requirement}`).join("\n");
  await navigator.clipboard.writeText(text || "Nothing missing.");
  $("status").textContent = "Copied.";
});

$("download").addEventListener("click", () => {
  const report = [`# Match score: ${last.score}/100`, ...rows.map((r) => `- [${r.level}] ${r.requirement}`),
    `\nMissing keywords: ${last.keywords.missing.join(", ") || "none"}`, last.review ?? ""].join("\n");
  const link = Object.assign(document.createElement("a"),
    { href: URL.createObjectURL(new Blob([report], { type: "text/markdown" })), download: "resume-match.md" });
  link.click();
  URL.revokeObjectURL(link.href);
});

const kept = sessionStorage.getItem("result");
if (kept) show(JSON.parse(kept));
