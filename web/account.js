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

  // mode: "in" sign in, "up" create account, "forgot" send reset link, "new" set a new password
  let mode = "in";
  const note = (text) => ($("authMsg").textContent = text);
  const TEXT = {
    in: ["Welcome back", "Sign in"], up: ["Create your account", "Create account"],
    forgot: ["Reset your password", "Send reset link"], new: ["Choose a new password", "Save password"],
  };
  function setMode(next) {
    mode = next;
    [$("authTitle").textContent, $("submit").textContent] = TEXT[mode];
    const entering = mode === "in" || mode === "up";
    const confirm = mode === "up" || mode === "new";
    $("google").hidden = document.querySelector(".or").hidden = !entering;
    $("emailRow").hidden = mode === "new";
    $("email").required = mode !== "new";
    $("passRow").hidden = mode === "forgot";
    $("password").required = mode !== "forgot";
    $("password").autocomplete = mode === "in" ? "current-password" : "new-password";
    $("confirmRow").hidden = !confirm;
    $("confirm").required = confirm;
    $("forgot").hidden = mode !== "in";
    $("ask").textContent = mode === "in" ? "New here?" : "Have an account?";
    $("swap").textContent = mode === "in" ? "Create an account" : "Sign in";
    note("");
  }
  const openModal = (next) => { $("auth").reset(); $("password").type = $("confirm").type = "password"; setMode(next); if (!$("modal").open) $("modal").showModal(); };

  db.auth.onAuthStateChange((event, session) => {
    user = session?.user ?? null;
    $("open").hidden = !!user;
    for (const id of ["user", "save", "tracker"]) $(id).hidden = !user;
    $("who").textContent = user?.email ?? "";
    $("avatar").textContent = user?.email?.[0] ?? "";
    if (event === "PASSWORD_RECOVERY") openModal("new");
    else if (user && mode !== "new") $("modal").close();
    if (user) setTimeout(list); // Supabase advises no calls inside this callback
    else $("saved").replaceChildren();
  });
  $("account").hidden = false;

  $("open").onclick = () => openModal("in");
  $("close").onclick = () => $("modal").close();
  $("swap").onclick = () => setMode(mode === "in" ? "up" : "in");
  $("forgot").onclick = () => setMode("forgot");
  $("show").onchange = () => ($("password").type = $("confirm").type = $("show").checked ? "text" : "password");
  $("auth").onsubmit = async (e) => {
    e.preventDefault();
    const email = $("email").value, password = $("password").value;
    if ((mode === "up" || mode === "new") && password !== $("confirm").value) return void note("Passwords do not match.");
    $("submit").disabled = true;
    note("");
    const res = await {
      in: () => db.auth.signInWithPassword({ email, password }),
      up: () => db.auth.signUp({ email, password, options: { emailRedirectTo: location.origin } }),
      forgot: () => db.auth.resetPasswordForEmail(email, { redirectTo: location.origin }),
      new: () => db.auth.updateUser({ password }),
    }[mode]();
    $("submit").disabled = false;
    if (res.error) note(res.error.message);
    else if (mode === "up" && !res.data.session) note("Check your email to confirm your account.");
    else if (mode === "forgot") note("If that email has an account, a reset link is on its way.");
    else if (mode === "new") { setMode("in"); $("modal").close(); say("Password updated."); }
  };
  $("google").onclick = async () => {
    const { error } = await db.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin } });
    if (error) note(error.message);
  };
  $("signout").onclick = () => db.auth.signOut();
  $("save").onclick = async () => {
    const job = document.querySelector("[name=job_text]").value.trim().split("\n")[0].slice(0, 80);
    const row = { title: job || "Untitled job", score: last.score, missing: last.keywords.missing };
    if (check(await db.from("analyses").insert(row))) { say("Saved."); list(); }
  };
}
