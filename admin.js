const db = supabase.createClient(DB_URL, DB_KEY);
const main = document.getElementById("main"), toastBox = document.getElementById("toast"), outBtn = document.getElementById("out");
const LIVE_ADMIN = "https://nahiarabeer.github.io/nahiarabeer-portfolio/admin.html";
let data, stamp, busy = false, moved = false;
const copy = x => JSON.parse(JSON.stringify(x));

function toast(text, undo, bad) {
  clearTimeout(toast.t);
  toastBox.hidden = false; toastBox.className = bad ? "bad" : "";
  toastBox.firstElementChild.textContent = text;
  const b = toastBox.lastElementChild; b.hidden = !undo; b.onclick = undo || null;
  toast.t = setTimeout(() => toastBox.hidden = true, bad ? 12000 : 8000);
}
function button(text, cls, fn) { const b = make("button", cls, text); b.type = "button"; b.onclick = fn; return b; }

async function load() {
  const { data: row, error } = await db.from("portfolio").select("data, updated_at").eq("id", 1).single();
  if (error) throw error;
  data = complete(row.data);
  stamp = row.updated_at;
}

// Every change goes through here. It is live as soon as it is saved.
async function save(next, text, isUndo) {
  if (busy) return false;
  busy = true;
  const before = copy(data);
  try {
    // Only writes if nobody saved from another phone or tab since this page loaded
    const { data: rows, error } = await db.from("portfolio").update({ data: next }).eq("id", 1).eq("updated_at", stamp).select("updated_at");
    if (error) throw error;
    if (!rows.length) {
      const { data: ok } = await db.rpc("is_portfolio_owner");
      if (!ok) { toast("Not saved. Please sign in again.", null, true); return false; }
      toast("Not saved: the portfolio was changed in another tab or phone. Go back to see the latest, then try again.", null, true);
      await load(); return false;
    }
    data = next; stamp = rows[0].updated_at;
    toast(text, isUndo ? null : () => save(before, "Undone", true).then(ok => ok && home()));
    return true;
  } catch (e) {
    toast("Not saved. Check your internet and try again.", null, true); return false;
  } finally { busy = false; }
}

/* ---------- Pictures ---------- */
function openImage(file) {
  return new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = URL.createObjectURL(file); });
}
// Your photo: a square whose edges break into pixels, like the first one
function framePhoto(img, zoom, x, y) {
  const S = 672, c = document.createElement("canvas"); c.width = c.height = S;
  const g = c.getContext("2d"), side = Math.min(img.naturalWidth, img.naturalHeight) / zoom;
  const sx = (img.naturalWidth - side) * x, sy = (img.naturalHeight - side) * y;
  g.drawImage(img, sx, sy, side, side, 0, 0, S, S);
  const n = 42, s = document.createElement("canvas"); s.width = s.height = n;
  const q = s.getContext("2d"); q.imageSmoothingQuality = "high"; q.drawImage(c, 0, 0, n, n);
  g.imageSmoothingEnabled = false;
  let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) {
    const d = Math.min(a, b, n - 1 - a, n - 1 - b);
    if (d < 3 && rnd() < [1, .6, .25][d]) g.drawImage(s, a, b, 1, 1, a * 16, b * 16, 16, 16);
  }
  return c;
}
function projectPicture(img) {
  const c = document.createElement("canvas"); c.width = 640; c.height = 360;
  const g = c.getContext("2d"), k = Math.max(640 / img.naturalWidth, 360 / img.naturalHeight);
  g.fillStyle = "#fff"; g.fillRect(0, 0, 640, 360);
  g.drawImage(img, (640 - img.naturalWidth * k) / 2, (360 - img.naturalHeight * k) / 2, img.naturalWidth * k, img.naturalHeight * k);
  return c;
}
async function upload(canvas) {
  const blob = await new Promise(ok => canvas.toBlob(ok, "image/webp", .82));
  const name = Date.now() + "." + blob.type.split("/")[1];
  const { error } = await db.storage.from("portfolio").upload(name, blob, { contentType: blob.type, cacheControl: "31536000" });
  if (error) throw error;
  return db.storage.from("portfolio").getPublicUrl(name).data.publicUrl;
}

/* ---------- Forms ---------- */
function field(label, value, o = {}) {
  const l = make("label", "", label), i = make(o.long ? "textarea" : "input");
  if (!o.long) i.type = o.type || "text";
  i.value = value || ""; i.required = !!o.required; i.maxLength = o.max || 1500;
  if (o.hint) l.append(make("small", "", o.hint));
  if (o.choices) { const d = make("datalist"); d.id = "choices"; o.choices.forEach(c => { const x = make("option"); x.value = c; d.append(x); }); i.setAttribute("list", "choices"); l.append(d); }
  l.append(i); l.read = () => i.value.trim(); return l;
}
function form(title, parts, done, text) {
  const f = make("form"), end = make("div", "end"), ok = make("button", "btn", "Save");
  end.append(ok, button("Cancel", "plain", home));
  f.append(make("h2", "", title), ...parts, end);
  f.onsubmit = async e => {
    e.preventDefault(); if (ok.disabled) return;
    ok.disabled = true; ok.textContent = "Saving";
    try {
      const next = copy(data);
      if (await done(next) !== false && await save(next, text)) return home();
    } catch (x) { toast("The picture could not be uploaded. Try again.", null, true); }
    ok.disabled = false; ok.textContent = "Save";
  };
  toastBox.hidden = true;
  main.replaceChildren(f); scrollTo(0, 0);
}
const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const put = (list, i, item) => i == null ? list.push(item) : list[i] = item;

function knob(value, label, moving) {
  const k = make("input", "knob"); k.type = "range"; k.min = 5; k.max = 100; k.step = 5; k.value = value;
  k.setAttribute("aria-label", label);
  const paint = () => { k.style.setProperty("--v", k.value + "%"); k.setAttribute("aria-valuetext", k.value + "%, " + levelName(Number(k.value))); };
  k.oninput = () => { paint(); moving(Number(k.value)); };
  paint(); return k;
}
function skillForm(i) {
  const s = i == null ? { name: "", group: "", level: 30 } : data.skills[i];
  const name = field("Skill", s.name, { required: true, max: 40 });
  const group = field("Group", s.group, { required: true, max: 40, choices: [...new Set(data.skills.map(x => x.group))], hint: "Pick one or type a new group." });
  const level = make("label", "level", "How far you have come "), out = make("output"), pick = knob(s.level, "Level", v => out.textContent = v + "%");
  out.textContent = s.level + "%"; level.append(out, pick);
  form(i == null ? "Add a skill" : "Edit skill", [name, group, level], next => {
    if (next.skills.some((x, k) => k !== i && x.name.toLowerCase() === name.read().toLowerCase())) { toast("This skill is already on the list.", null, true); return false; }
    // Projects keep pointing to the skill after it is renamed
    if (i != null) next.projects.forEach(p => p.skills = (p.skills || []).map(x => x === s.name ? name.read() : x));
    put(next.skills, i, { name: name.read(), group: group.read(), level: Number(pick.value) });
  }, "Skill saved. It is live now.");
}

function projectForm(i) {
  const p = i == null ? { skills: [] } : data.projects[i];
  const title = field("Name", p.title, { required: true, max: 60 });
  const text = field("What it does", p.text, { long: true, required: true, max: 300, hint: "One or two sentences." });
  const status = field("Label", p.status, { max: 20, hint: "Optional, such as In progress or Live." });
  const live = field("Link to open it", p.live, { type: "url", hint: "Optional. Starts with https://" });
  const code = field("Link to the code", p.code, { type: "url", hint: "Optional. Starts with https://" });
  const used = make("fieldset"); used.append(make("legend", "", "Skills used"));
  data.skills.forEach(s => { const l = make("label"), c = make("input"); c.type = "checkbox"; c.value = s.name; c.checked = (p.skills || []).includes(s.name); l.append(c, s.name); used.append(l); });
  const pic = make("label", "", "Picture"), file = make("input"); file.type = "file"; file.accept = "image/*";
  pic.append(make("small", "", "Optional. Wide pictures and screenshots fit best."), file);
  const seen = make("img", "preview"); seen.alt = "Current picture"; seen.hidden = !safeImage(p.image); if (!seen.hidden) seen.src = p.image;
  let canvas, image = p.image || "";
  const remove = button("Remove picture", "plain", () => { image = ""; canvas = null; file.value = ""; seen.hidden = remove.hidden = true; });
  remove.hidden = seen.hidden;
  file.onchange = async () => {
    if (!file.files[0]) return;
    try { canvas = projectPicture(await openImage(file.files[0])); seen.src = canvas.toDataURL(); seen.hidden = remove.hidden = false; }
    catch { toast("This picture could not be opened. Use a JPG or PNG.", null, true); file.value = ""; }
  };
  form(i == null ? "Add a project" : "Edit project", [title, text, used, pic, seen, remove, live, code, status], async next => {
    if ([live, code].some(f => f.read() && !safeUrl(f.read()))) { toast("Links must start with https://", null, true); return false; }
    if (canvas) { image = await upload(canvas); canvas = null; }
    const item = { title: title.read(), text: text.read(), skills: [...used.querySelectorAll(":checked")].map(c => c.value), status: status.read(), image, live: live.read(), code: code.read() };
    if (i == null) next.projects.unshift(item); else next.projects[i] = item;
  }, "Project saved. It is live now.");
}

function updateForm(i) {
  const u = i == null ? { date: today() } : data.updates[i];
  const text = field("Update", u.text, { required: true, max: 200, long: true }), date = field("Date", u.date, { type: "date", required: true });
  form(i == null ? "Write an update" : "Edit update", [text, date], next => {
    put(next.updates, i, { text: text.read(), date: date.read() });
    next.updates.sort((a, b) => b.date.localeCompare(a.date));
  }, "Update saved. It is live now.");
}

function videoForm(i) {
  const v = i == null ? {} : data.videos[i];
  const url = field("YouTube link", v.url, { type: "url", required: true }), title = field("Title", v.title, { required: true, max: 100 });
  form(i == null ? "Add a video" : "Edit video", [url, title], next => {
    if (!safeUrl(url.read()) || !videoId(url.read())) { toast("This does not look like a YouTube video link.", null, true); return false; }
    const item = { title: title.read(), url: url.read() };
    if (i == null) next.videos.unshift(item); else next.videos[i] = item;
  }, "Video saved. It is live now.");
}

function writingForm(i) {
  const w = i == null ? { date: today() } : data.writings[i];
  const title = field("Title", w.title, { required: true, max: 120 }), date = field("Date", w.date, { type: "date", required: true });
  const text = field("Your writing", w.text, { required: true, long: true, max: 20000, hint: "Bangla or English. Leave an empty line to start a new paragraph." });
  text.querySelector("textarea").style.minHeight = "18rem";
  form(i == null ? "Write something" : "Edit writing", [title, text, date], next => {
    put(next.writings, i, { title: title.read(), text: text.read(), date: date.read() });
    next.writings.sort((a, b) => b.date.localeCompare(a.date));
  }, "Writing saved. It is live now.");
}

function rankForm(i) {
  const r = i == null ? {} : data.ranks[i];
  const name = field("University or test", r.name, { required: true, max: 40 }), rank = field("Rank", r.rank, { required: true, max: 10 });
  const note = field("Note", r.note, { max: 60, hint: "Optional." });
  form(i == null ? "Add a rank" : "Edit rank", [name, rank, note], next => put(next.ranks, i, { name: name.read(), rank: rank.read(), note: note.read() }), "Rank saved. It is live now.");
}

function profileForm() {
  const p = data.profile;
  const status = field("Speech bubble over your photo", p.status, { max: 60, hint: "Such as: Now building a new robot. Leave empty to hide it." });
  const tagline = field("Line under your name", p.tagline, { required: true, max: 80 });
  const intro = field("Short introduction", p.intro, { required: true, long: true, max: 200 });
  const about = field("About me", p.about, { required: true, long: true, hint: "Leave an empty line to start a new paragraph." });
  const focus = field("Working on AI now", data.focus.join("\n"), { long: true, hint: "One thing per line." });
  form("Edit about me", [status, tagline, intro, focus, about], next => {
    Object.assign(next.profile, { status: status.read(), tagline: tagline.read(), intro: intro.read(), about: about.read() });
    next.focus = focus.read().split("\n").map(x => x.trim()).filter(Boolean);
  }, "About me saved. It is live now.");
}

function photoForm() {
  const pic = make("label", "", "New photo"), file = make("input"); file.type = "file"; file.accept = "image/*"; pic.append(file);
  const seen = make("img", "preview"); seen.src = data.profile.photo; seen.alt = "Photo as it will look";
  let img, canvas;
  const slide = (t, v, min, max) => { const l = make("label", "", t), i = make("input"); i.type = "range"; i.min = min; i.max = max; i.step = .01; i.value = v; i.oninput = draw; l.append(i); l.hidden = true; l.value = () => Number(i.value); return l; };
  const zoom = slide("Zoom", 1, 1, 4), x = slide("Left or right", .5, 0, 1), y = slide("Up or down", .5, 0, 1);
  function draw() { canvas = framePhoto(img, zoom.value(), x.value(), y.value()); seen.src = canvas.toDataURL("image/jpeg", .8); }
  file.onchange = async () => {
    if (!file.files[0]) return;
    try { img = await openImage(file.files[0]); zoom.hidden = x.hidden = y.hidden = false; draw(); }
    catch { toast("This photo could not be opened. Use a JPG or PNG.", null, true); }
  };
  form("Change photo", [pic, seen, zoom, x, y], async next => {
    if (!canvas) { toast("Choose a photo first.", null, true); return false; }
    next.profile.photo = await upload(canvas);
  }, "Photo saved. It is live now.");
}

/* ---------- Main screen ---------- */
function listBox(title, add, key, edit, line) {
  const box = make("section"), levels = {}, bar = make("div", "end");
  bar.id = "levels"; bar.hidden = true;
  bar.append(button("Save levels", "btn small", async () => {
    const n = copy(data); for (const i in levels) n.skills[i].level = levels[i];
    if (await save(n, "Levels saved. They are live now.")) { moved = false; home(true); }
  }), button("Cancel", "plain", () => { moved = false; home(true); }));
  box.append(make("h2", "", title));
  if (key === "skills") box.append(make("p", "empty", "Drag a knob to show how far you have come."));
  data[key].forEach((item, i) => {
    const row = make("div", "row"), [a, b] = line(item), words = make("span", "", a);
    if (b) words.append(make("small", "", b));
    row.append(words);
    if (key !== "updates" && key !== "writings") {
      const up = button("Up", "", async () => { const n = copy(data); n[key].splice(i - 1, 0, n[key].splice(i, 1)[0]); if (await save(n, "Moved up")) home(true); });
      up.disabled = !i; up.setAttribute("aria-label", "Move " + a + " up"); row.append(up);
    }
    const ed = button("Edit", "", () => edit(i)); ed.setAttribute("aria-label", "Edit " + a);
    const del = button("Delete", "", async () => {
      const n = copy(data); n[key].splice(i, 1);
      if (key === "skills") n.projects.forEach(p => p.skills = (p.skills || []).filter(s => s !== item.name));
      if (await save(n, "Deleted: " + a)) home(true);
    });
    del.setAttribute("aria-label", "Delete " + a);
    row.append(ed, del);
    if (key === "skills") {
      const out = make("output", "", item.level + "%");
      row.classList.add("level"); words.after(out);
      row.append(knob(item.level, a + " level", v => { out.textContent = v + "%"; levels[i] = v; moved = true; toastBox.hidden = true; bar.hidden = false; }));
    }
    box.append(row);
  });
  if (!data[key].length) box.append(make("p", "empty", "Nothing here yet, so this part is hidden on the site."));
  if (key === "skills") box.append(bar);
  box.append(button(add, "btn small", () => edit()));
  return box;
}
function home(stay) {
  const y = scrollY, me = make("section");
  me.append(make("h2", "", "You"), button("Edit about me", "btn small", profileForm), " ", button("Change photo", "btn small", photoForm));
  main.replaceChildren(
    listBox("Updates", "Write an update", "updates", updateForm, u => [u.text, u.date]),
    listBox("Skills", "Add a skill", "skills", skillForm, s => [s.name, s.group]),
    listBox("Projects", "Add a project", "projects", projectForm, p => [p.title, p.status]),
    listBox("My writing", "Write something", "writings", writingForm, w => [w.title, w.date]),
    listBox("Videos", "Add a video", "videos", videoForm, v => [v.title]),
    listBox("Admission ranks", "Add a rank", "ranks", rankForm, r => [r.name + ": " + r.rank, r.note]), me);
  scrollTo(0, stay === true ? y : 0);
}

// Moved knobs must be saved or cancelled before anything else is opened
main.addEventListener("click", e => {
  const b = e.target.closest("button");
  if (!moved || !b || b.closest("#levels, form")) return;
  e.stopPropagation(); toast("Save or cancel your skill levels first.", null, true);
  document.getElementById("levels").scrollIntoView({ block: "center" });
}, true);
addEventListener("beforeunload", e => { if (moved) e.preventDefault(); });

/* ---------- Sign in ---------- */
function gate(text, label, fn) { main.replaceChildren(make("p", "lead", text), button(label, "btn", fn)); }
const signIn = async () => {
  const { error } = await db.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin + location.pathname, queryParams: { prompt: "select_account" } } });
  if (error) toast("Google sign in did not open. Try again.", null, true);
};
outBtn.onclick = async () => { await db.auth.signOut({ scope: "local" }); start(); };
async function start() {
  // Google can only send you back to a web address, not to a file on a computer
  if (location.protocol === "file:") return gate("You opened this page from a folder on your computer. Sign in only works on the live site.", "Open the live edit page", () => location.href = LIVE_ADMIN);
  const { data: s } = await db.auth.getSession();
  outBtn.hidden = !s.session;
  if (!s.session) return gate("Sign in to change your projects, skills, updates and photo.", "Sign in with Google", signIn);
  const { data: ok, error } = await db.rpc("is_portfolio_owner");
  if (error) return gate("The database could not be reached. If you have not run setup-portfolio.sql yet, do that first.", "Try again", start);
  if (!ok) return gate(s.session.user.email + " cannot edit this portfolio. Use the Gmail that owns it.", "Use another Gmail", signIn);
  try { await load(); home(); } catch { gate("Your content could not be loaded. Check your internet.", "Try again", start); }
}
start();
