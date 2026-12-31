import { db, user } from "./auth.js";

const button = document.getElementById("save");
button.hidden = !db;
button.textContent = user ? "Save to tracker" : "Sign in to save";
button.onclick = async () => {
  if (!user) return location.assign("/login.html"); // the result is kept for when they come back
  const title = sessionStorage.getItem("title") || "Untitled job";
  const { error } = await db.from("analyses").insert({ title, score: last.score, missing: last.keywords.missing });
  document.getElementById("status").textContent = error ? error.message : "Saved. See it in your Tracker.";
};
