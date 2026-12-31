// Accounts and tracker. Runs only if the server has Supabase settings. Saves scores and notes, not resume text.
const $ = (id) => document.getElementById(id);
const STATUSES = ["saved", "applied", "interview", "offer", "rejected"];
const say = (text) => ($("status").textContent = text);
const make = (tag, props) => Object.assign(document.createElement(tag), props);

const config = await fetch("/api/health").then((r) => r.json()).catch(() => ({}));
if (config.supabase_url && config.supabase_key) {
  const { createClient } = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.118.0/+esm");
  start(createClient(config.supabase_url, config.supabase_key));
}

function start(db) {
  let user = null;
  const check = ({ error }) => { if (error) say(error.message); return !error; };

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
    if (!data.length) $("saved").append(make("p", { textContent: "Nothing saved yet." }));
  }

  db.auth.onAuthStateChange((_event, session) => {
    user = session?.user ?? null;
    $("who").textContent = user ? `Signed in as ${user.email} ` : "Sign in to save results and track applications";
    $("auth").hidden = !!user;
    for (const id of ["signout", "save", "tracker"]) $(id).hidden = !user;
    if (user) setTimeout(list); // Supabase advises no calls inside this callback
    else $("saved").replaceChildren();
  });
  $("account").hidden = false;

  $("auth").onsubmit = async (e) => {
    e.preventDefault();
    const creds = { email: $("email").value, password: $("password").value };
    const up = e.submitter.value === "up";
    const res = await (up ? db.auth.signUp(creds) : db.auth.signInWithPassword(creds));
    if (check(res)) say(up && !res.data.session ? "Check your email to confirm your account." : "");
  };
  $("google").onclick = async () =>
    check(await db.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin } }));
  $("signout").onclick = () => db.auth.signOut();
  $("save").onclick = async () => {
    const job = document.querySelector("[name=job_text]").value.trim().split("\n")[0].slice(0, 80);
    const row = { title: job || "Untitled job", score: last.score, missing: last.keywords.missing };
    if (check(await db.from("analyses").insert(row))) { say("Saved."); list(); }
  };
}
