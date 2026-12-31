// Saved applications. Row security in Supabase limits each person to their own rows.
import { db, user } from "./auth.js";

const $ = (id) => document.getElementById(id);
const STATUSES = ["saved", "applied", "interview", "offer", "rejected"];
const make = (tag, props) => Object.assign(document.createElement(tag), props);
const check = ({ error }) => { if (error) $("status").textContent = error.message; return !error; };

async function list() {
  const { data, error } = await db.from("analyses").select("*").order("created_at", { ascending: false });
  if (!check({ error })) return;
  $("saved").replaceChildren(...data.map((row) => {
    const title = make("input", { value: row.title, ariaLabel: "Job title" });
    const status = make("select", { ariaLabel: "Status" });
    status.append(...STATUSES.map((s) => make("option", { value: s, textContent: s })));
    status.value = row.status;
    const notes = make("input", { value: row.notes, placeholder: "Notes", ariaLabel: "Notes" });
    const remove = make("button", { textContent: "Delete", className: "ghost" });
    for (const [field, box] of [["title", title], ["status", status], ["notes", notes]])
      box.onchange = async () => check(await db.from("analyses").update({ [field]: box.value }).eq("id", row.id));
    remove.onclick = async () => check(await db.from("analyses").delete().eq("id", row.id)) && list();
    const entry = make("div", { className: "entry" });
    entry.append(title, make("b", { textContent: `${row.score}/100` }), status, notes, remove);
    return entry;
  }));
  if (!data.length) $("saved").append(make("p", { textContent: "Nothing saved yet. Run a match and press Save to tracker." }));
}

if (user) list();
else location.replace("/login.html");
