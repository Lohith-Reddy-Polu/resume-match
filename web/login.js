import { db, user } from "./auth.js";

const $ = (id) => document.getElementById(id);
const mode = document.body.dataset.mode; // in, up, forgot, reset
const note = (text) => ($("authMsg").textContent = text);

if (!db) {
  note("Accounts are not set up on this server yet.");
  $("submit").disabled = true;
} else if (user && mode !== "reset") {
  location.replace("/");
} else if (mode === "reset" && !user) {
  note("This reset link has expired. Request a new one from the sign in page.");
  $("submit").disabled = true;
}
// errors from Google or an email link come back in the address
const problem = new URLSearchParams(location.hash.slice(1) || location.search).get("error_description");
if (problem) note(problem);

if ($("show")) $("show").onchange = () =>
  document.querySelectorAll("[data-secret]").forEach((i) => (i.type = $("show").checked ? "text" : "password"));

if ($("google")) $("google").onclick = async () => {
  if (!db) return;
  const { error } = await db.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${location.origin}/login.html` } });
  if (error) note(error.message);
};

$("auth").onsubmit = async (e) => {
  e.preventDefault();
  const email = $("email")?.value, password = $("password")?.value;
  if ($("confirm") && password !== $("confirm").value) return void note("Passwords do not match.");
  $("submit").disabled = true;
  note("");
  const res = await {
    in: () => db.auth.signInWithPassword({ email, password }),
    up: () => db.auth.signUp({ email, password, options: { emailRedirectTo: `${location.origin}/login.html` } }),
    forgot: () => db.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/reset.html` }),
    reset: () => db.auth.updateUser({ password }),
  }[mode]();
  $("submit").disabled = false;
  if (res.error) note(res.error.message);
  else if (mode === "up" && !res.data.session) note("Check your email to confirm your account.");
  else if (mode === "forgot") note("If that email has an account, a reset link is on its way.");
  else location.assign("/");
};
