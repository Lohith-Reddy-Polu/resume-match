// The AI pipeline: split -> embed -> compare -> score. No DOM code here, so it can be tested alone.
export const STRONG = 0.55; // starting guesses, tune on real examples
export const PARTIAL = 0.40;

export function splitLines(text) {
  return text
    .split(/\n|•|;|(?<=[.!?])\s+/)
    .map((s) => s.replace(/^[\s\-*\d.)]+(?=\D)/, "").trim())
    .filter((s) => s.length >= 12);
}

export const cosine = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0); // inputs are unit vectors

// embed: async (string[]) => number[][]
export async function match(resume, job, embed) {
  const have = splitLines(resume);
  const need = splitLines(job);
  if (!have.length || !need.length) throw new Error("Add a longer resume and job description.");
  const [h, n] = [await embed(have), await embed(need)];
  const rows = need.map((requirement, i) => {
    let best = 0;
    h.forEach((v, j) => { if (cosine(n[i], v) > cosine(n[i], h[best])) best = j; });
    const similarity = cosine(n[i], h[best]);
    const level = similarity >= STRONG ? "Covered" : similarity >= PARTIAL ? "Partial" : "Weak";
    return { requirement, evidence: have[best], similarity, level };
  });
  const points = { Covered: 1, Partial: 0.5, Weak: 0 };
  const score = Math.round((100 * rows.reduce((s, r) => s + points[r.level], 0)) / rows.length);
  return { score, rows: rows.sort((a, b) => a.similarity - b.similarity) };
}
