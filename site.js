const el = id => document.getElementById(id);
let data = STARTER, picked = "";

// A project without a picture gets its own pixel pattern, drawn from its name
function pattern(name) {
  let h = 7;
  for (const c of name) h = (h * 31 + c.codePointAt(0)) >>> 0;
  const c = document.createElement("canvas"); c.width = 32; c.height = 18;
  const g = c.getContext("2d");
  const [back, a, b] = [["#5628a4", "#f1caff", "#ffd84d"], ["#2d3e69", "#ff9d6b", "#f1caff"], ["#2f6b4a", "#ffd84d", "#f1caff"]][h % 3];
  g.fillStyle = back; g.fillRect(0, 0, 32, 18);
  for (let y = 0; y < 5; y++) for (let x = 0; x < 4; x++) {
    h = (h * 1103515245 + 12345) >>> 0;
    const r = (h >>> 16) % 5;
    if (r > 2) continue;
    g.fillStyle = r ? a : b;
    g.fillRect(9 + x * 2, 4 + y * 2, 2, 2); g.fillRect(21 - x * 2, 4 + y * 2, 2, 2);
  }
  c.className = "pic"; c.setAttribute("aria-hidden", "true");
  return c;
}

function link(text, url, cls) {
  const a = make("a", cls, text); a.href = url; a.target = "_blank"; a.rel = "noopener"; return a;
}

function showProjects() {
  const list = data.projects.filter(p => !picked || (p.skills || []).includes(picked));
  el("project-list").replaceChildren(...list.map(p => {
    const card = make("article", "project"), img = safeImage(p.image);
    if (img) {
      const i = make("img", "pic"); i.src = img; i.alt = ""; i.loading = "lazy"; i.width = 640; i.height = 360;
      i.onerror = () => i.replaceWith(pattern(p.title));
      card.append(i);
    } else card.append(pattern(p.title));
    const body = make("div", "body"), h = make("h3", "", p.title);
    if (p.status) h.append(" ", make("span", "tag", p.status));
    body.append(h, make("p", "", p.text), make("p", "uses", (p.skills || []).join(", ")));
    const links = make("p", "links");
    if (safeUrl(p.live)) links.append(link("Open it", p.live, "btn small"));
    if (safeUrl(p.code)) links.append(link("See the code", p.code, "plain"));
    if (links.childNodes.length) body.append(links);
    card.append(body);
    return card;
  }));
  el("filter").hidden = !picked;
  el("filter-name").textContent = "Projects using " + picked;
}

function pick(name) {
  picked = picked === name ? "" : name;
  showSkills(); showProjects();
  if (picked) el("projects").scrollIntoView();
}

// Each skill is a test tube filled to its level. Tapping one shows the projects that used it.
function showSkills() {
  const groups = [...new Set(data.skills.map(s => s.group))];
  el("skill-list").replaceChildren(...groups.map(g => {
    const box = make("div", "rack"), row = make("ul", "tubes");
    box.append(make("h3", "", g));
    for (const s of data.skills.filter(s => s.group === g)) {
      const n = data.projects.filter(p => (p.skills || []).includes(s.name)).length;
      const b = make(n ? "button" : "div", "skill");
      const tube = make("span", "tube"); const fill = make("i"); fill.style.width = s.level + "%"; tube.append(fill);
      const words = make("span", "words");
      words.append(make("b", "", s.name), make("small", "", s.level + "%, " + levelName(s.level) + (n ? ", " + n + (n > 1 ? " projects" : " project") : "")));
      b.append(tube, words);
      if (n) { b.type = "button"; b.setAttribute("aria-pressed", picked === s.name); b.onclick = () => pick(s.name); }
      const li = make("li"); li.append(b); row.append(li);
    }
    box.append(row);
    return box;
  }));
}

const niceDate = d => new Date(d + "T00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const paragraphs = t => t.split(/\n\s*\n/).filter(x => x.trim()).map(x => make("p", "", x.trim()));

function show(d) {
  data = complete(d);
  const p = data.profile;
  el("tagline").textContent = p.tagline;
  el("intro").textContent = p.intro;
  el("status").textContent = p.status; el("status").hidden = !p.status;
  const photo = safeImage(p.photo) || STARTER.profile.photo;
  if (el("photo").getAttribute("src") !== photo) el("photo").src = photo;
  el("about-text").replaceChildren(...paragraphs(p.about));
  if (!data.projects.some(x => (x.skills || []).includes(picked))) picked = "";
  showSkills(); showProjects();

  const ups = [...data.updates].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
  el("updates").hidden = !ups.length;
  el("update-list").replaceChildren(...ups.map(u => {
    const li = make("li"), t = make("time", "", niceDate(u.date));
    t.dateTime = u.date; li.append(t, make("span", "", u.text)); return li;
  }));

  el("video-list").replaceChildren(...data.videos.filter(v => videoId(v.url)).map(v => {
    const a = link("", v.url, "video"), i = make("img");
    i.src = "https://i.ytimg.com/vi/" + videoId(v.url) + "/mqdefault.jpg"; i.alt = ""; i.loading = "lazy"; i.width = 320; i.height = 180;
    a.append(i, make("span", "", v.title)); return a;
  }));

  el("focus").hidden = !data.focus.length;
  el("focus-list").replaceChildren(...data.focus.map(t => make("li", "", t)));

  const texts = [...data.writings].sort((a, b) => b.date.localeCompare(a.date));
  el("writing").hidden = !texts.length;
  el("writing-list").replaceChildren(...texts.map(w => {
    const box = make("details"), head = make("summary");
    head.append(make("b", "", w.title), make("time", "", niceDate(w.date)));
    box.append(head, ...paragraphs(w.text));
    return box;
  }));

  el("ranks").hidden = !data.ranks.length;
  el("rank-list").replaceChildren(...data.ranks.map(r => {
    const li = make("li");
    li.append(make("b", "", r.rank), make("span", "", r.name));
    if (r.note) li.append(make("small", "", r.note));
    return li;
  }));
}

const saved = () => { try { return JSON.parse(localStorage.getItem("portfolio")); } catch { return null; } };
show(saved() || STARTER);
el("year").textContent = new Date().getFullYear();

// Get the latest content. If this fails, what is already on the page stays.
fetch(DB_URL + "/rest/v1/portfolio?id=eq.1&select=data", { headers: { apikey: DB_KEY } })
  .then(r => r.ok ? r.json() : [])
  .then(rows => {
    if (!rows[0] || !rows[0].data) return;
    const fresh = JSON.stringify(rows[0].data);
    if (fresh === JSON.stringify(saved())) return;
    show(rows[0].data);
    try { localStorage.setItem("portfolio", fresh); } catch {}
  }).catch(() => {});
