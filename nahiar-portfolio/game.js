// Beach run: a small runner game. Nothing runs until someone presses Play.
const game = (() => {
  const cv = el("screen"), g = cv.getContext("2d"), H = 110, GROUND = 92, PX = 22;
  const scene = new Image(); scene.src = "img/scene.png";
  const COLORS = { k: "#17121f", s: "#8d5524", w: "#ffffff", b: "#6b3a1f", n: "#2d3e69", v: "#d43d7a", d: "#8c1c4a", y: "#ffd84d", g: "#37a566", l: "#f1caff" };
  const art = rows => {
    const c = document.createElement("canvas"); c.width = rows[0].length; c.height = rows.length;
    const q = c.getContext("2d");
    rows.forEach((r, y) => [...r].forEach((ch, x) => { if (COLORS[ch]) { q.fillStyle = COLORS[ch]; q.fillRect(x, y, 1, 1); } }));
    return c;
  };
  const top = ["...kkkkkk...", "..kkkkkkkk..", "..kkssssss..", "..kssssssss.", "..skkkskkks.", "..skwkkkwks.", "..skkkskkks.", "..sssssssss.", "...sskwwks..", "....sssss...", "..wwwbwwww..", ".wwwwwbwwww.", ".swwwwwbwws.", ".swwwwbbbws.", "...wwwbbbw..", "...nnnnnnn.."];
  const runner = [
    art([...top, "...nnn.nnn..", "..nnn...nnn.", "..kk.....kk."]),
    art([...top, "....nnnnn...", "....nnnn....", "....kkkk...."]),
    art([...top, "..nnnn.nnn..", "..kn....nnk.", "..k......k.."])];
  const virus = art([".....v.....", ".v..vvv..v.", "..vvvvvvv..", "..vvdvvvv..", ".vvvvvvdvv.", "vvvvdvvvvvv", ".vvvvvvvvv.", "..vvdvvdv..", "..vvvvvvv..", ".v..vvv..v.", ".....v....."]);
  const tube = art(["kkkkkkk", ".kwwwk.", ".kwwwk.", ".kgggk.", ".kgwgk.", ".kgggk.", "..kkk.."]);

  let W = 164, on = false, y, vy, held, t, dist, speed, things, next, tubes, names, raf, last, extra;
  let best = 0; try { best = Number(localStorage.getItem("beach-best")) || 0; } catch {}
  el("best").textContent = best;
  const score = () => Math.floor(dist / 12) + tubes * 10;

  function size() {
    const css = cv.parentElement.clientWidth, k = Math.max(2, Math.min(4, Math.floor(css / 170)));
    W = Math.ceil(css / k); cv.width = W; cv.height = H; g.imageSmoothingEnabled = false; draw();
  }
  function reset() { y = 0; vy = 0; held = false; t = 0; dist = 0; speed = 1.35; things = []; next = 110; tubes = 0; names = []; extra = 0; }

  function step() {
    t++; dist += speed; speed = Math.min(2.7, speed + .00045);
    vy -= held && vy > 0 ? .11 : .24;               // holding makes the jump higher
    y += vy; if (y <= 0) { y = 0; vy = 0; }
    if ((next -= speed) <= 0) {
      const pair = dist > 1500 && Math.random() < .3;
      things.push({ x: W + 4, y: 0, w: 11, virus: true });
      if (pair) things.push({ x: W + 15, y: 0, w: 11, virus: true });
      if (Math.random() < .75) things.push(Math.random() < .5 ? { x: W + 5, y: 34, w: 7 } : { x: W + 55, y: 5, w: 7 });
      next = speed * (62 + Math.random() * 55) + (pair ? 14 : 0);
    }
    for (const o of things) {
      o.x -= speed;
      const near = o.x < PX + 10 && o.x + o.w > PX + 2;
      if (o.virus) { if (near && o.x + 2 < PX + 10 && o.x + 9 > PX + 2 && y < 8) return end(); }
      else if (near && y < o.y + 8 && y + 18 > o.y) {
        o.x = -99; tubes++;
        const list = data.skills.map(s => s.name).filter(n => !names.includes(n));
        if (list.length) names.push(list[Math.floor(Math.random() * list.length)]);
        el("got").textContent = "Collected: " + names.join(", ");
      }
    }
    things = things.filter(o => o.x > -20);
  }
  function draw() {
    if (scene.complete && scene.naturalWidth) {
      const off = Math.floor((dist || 0) * .25) % 640;
      for (let x = -off; x < W; x += 640) g.drawImage(scene, 0, 166, 640, H, x, 0, 640, H);
    } else { g.fillStyle = "#5628a4"; g.fillRect(0, 0, W, H); }
    // The wall he runs on
    g.fillStyle = "#746a8a"; g.fillRect(0, GROUND, W, H - GROUND);
    g.fillStyle = "#a79cc0"; g.fillRect(0, GROUND, W, 2);
    g.fillStyle = "#5e5474"; g.fillRect(0, GROUND + 9, W, 1);
    const w = Math.floor(dist || 0) % 18;
    for (let x = -w; x < W + 18; x += 18) { g.fillRect(x, GROUND + 2, 1, 7); g.fillRect(x + 9, GROUND + 10, 1, 8); }
    for (const o of things) g.drawImage(o.virus ? virus : tube, Math.round(o.x), Math.round(GROUND - o.y - (o.virus ? 11 : 7) + (o.virus ? 0 : Math.sin(t / 12) * 1.5)));
    g.drawImage(runner[y > 0 ? 2 : on ? Math.floor(t / 7) % 2 : 1], PX, Math.round(GROUND - 19 - y));
  }
  function loop(now) {
    if (!on) return;
    extra = Math.min(100, extra + now - last); last = now;
    while (on && extra >= 1000 / 60) { step(); extra -= 1000 / 60; }   // same speed on every screen
    draw(); el("points").textContent = score();
    if (on) raf = requestAnimationFrame(loop);
  }
  function start() {
    reset(); on = true; last = performance.now();
    el("cover").hidden = true; el("got").textContent = ""; el("play").blur();
    raf = requestAnimationFrame(loop);
  }
  function end(quiet) {
    on = false; cancelAnimationFrame(raf);
    const s = score(), record = s > best;
    if (record) { best = s; el("best").textContent = s; try { localStorage.setItem("beach-best", s); } catch {} }
    el("result").textContent = quiet ? "Game stopped at " + s : record ? "New best: " + s : "You scored " + s;
    el("play").textContent = "Play again";
    // A short wait, so a late jump does not press the button
    setTimeout(() => el("cover").hidden = false, quiet ? 0 : 350);
  }
  const jump = () => { if (on && y === 0) { vy = 2.9; held = true; } };
  cv.addEventListener("pointerdown", jump);
  addEventListener("pointerup", () => held = false);
  addEventListener("pointercancel", () => held = false);
  cv.addEventListener("contextmenu", e => e.preventDefault());
  addEventListener("keydown", e => { if (on && (e.code === "Space" || e.code === "ArrowUp")) { e.preventDefault(); if (!e.repeat) jump(); } });
  addEventListener("keyup", () => held = false);
  document.addEventListener("visibilitychange", () => { if (document.hidden && on) end(true); });
  new IntersectionObserver(([e]) => { if (!e.isIntersecting && on) end(true); }).observe(cv);
  el("play").onclick = start;
  reset(); scene.onload = draw; addEventListener("resize", size); size();
  return { jump, get state() { return { on, y, speed, things, score: score(), tubes, PX }; } };
})();
