// Shared by every page: creates the Supabase client and draws the top bar.
const config = await fetch("/api/health").then((r) => r.json()).catch(() => ({}));
export let db = null;
export let user = null;

if (config.supabase_url && config.supabase_key) {
  const { createClient } = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.118.0/+esm");
  db = createClient(config.supabase_url, config.supabase_key);
  user = (await db.auth.getSession()).data.session?.user ?? null;
}

const make = (tag, props) => Object.assign(document.createElement(tag), props);
const bar = document.getElementById("top");
const links = make("div", { className: "links" });
links.append(make("a", { href: "/", className: "brand", textContent: "Resume match" }));
bar.append(links);
if (db) {
  const side = make("div", { className: "links" });
  if (user) {
    const out = make("button", { type: "button", id: "signout", className: "ghost", textContent: "Sign out" });
    out.onclick = async () => { await db.auth.signOut(); sessionStorage.clear(); location.assign("/"); };
    links.append(make("a", { href: "/tracker.html", textContent: "Tracker" }));
    side.append(make("span", { id: "avatar", textContent: user.email[0], title: user.email }), out);
  } else {
    side.append(make("a", { href: "/login.html", textContent: "Sign in" }),
      make("a", { href: "/signup.html", className: "btn", textContent: "Sign up" }));
  }
  bar.append(side);
}
