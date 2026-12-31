import assert from "node:assert";
import { splitLines, match } from "./pipeline.js";
// fake embedder: checks the logic without downloading a model
const embed = async (t) => t.map((s) => (/python/i.test(s) ? [1, 0] : [0, 1]));
assert.equal(splitLines("- Built APIs in Python\n• Led a small team").length, 2);
const r = await match("Built services in Python", "Strong Python skills\nKubernetes in production", embed);
assert.equal(r.score, 50);
assert.equal(r.rows[0].level, "Weak");
console.log("tests passed");
