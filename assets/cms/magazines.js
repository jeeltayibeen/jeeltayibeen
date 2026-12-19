"use strict";
const $ = (id) => document.getElementById(id);
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const book = $("book"),
  reader = $("reader"),
  viewport = $("viewport");
let catalog = [],
  issue = null,
  manifest = null,
  current = 1,
  single = innerWidth < 700,
  zoom = 1,
  turn = null,
  opening = false,
  toastTimer = 0,
  cols = 5,
  cardOrigin = null;
const imgCache = new Map();

pdfjsLib.GlobalWorkerOptions.workerSrc = "./assets/pdfjs/pdf.worker.min.js";
let pdf = null;
const asset = (id) => "./library.php?kind=magazines&id=" + id + "&asset=cover";
const pageURL = (n) => imgCache.get(n)?.src;
function releasePages() {
  for (const page of imgCache.values())
    if (page.src) URL.revokeObjectURL(page.src);
  imgCache.clear();
  if (pdf) pdf.destroy();
  pdf = null;
}
async function openPdf(item) {
  releasePages();
  pdf = await pdfjsLib.getDocument({
    url: "./collection/magazines/" + item.id + ".pdf",
    isEvalSupported: false,
    rangeChunkSize: 524288,
  }).promise;
  const { width, height } = (await pdf.getPage(1)).getViewport({ scale: 1 });
  return {
    id: item.id,
    title: item.title,
    pageCount: pdf.numPages,
    ratio: width / height,
  };
}
function preload(n) {
  if (!pdf || n < 1 || n > pdf.numPages) return Promise.resolve();
  if (imgCache.has(n)) return imgCache.get(n).ready;
  const entry = {};
  imgCache.set(n, entry);
  entry.ready = renderSheet(pdf, n, entry).catch(() => {
    if (imgCache.get(n) === entry) {
      imgCache.delete(n);
      message("تعذر تحميل الصفحة");
    }
  });
  return entry.ready;
}
async function renderSheet(doc, n, entry) {
  const page = await doc.getPage(n);
  const viewport = page.getViewport({
    scale: 1350 / page.getViewport({ scale: 1 }).width,
  });
  const canvas = document.createElement("canvas");
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  await page.render({ canvasContext: canvas.getContext("2d"), viewport })
    .promise;
  const blob = await new Promise((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.92),
  );
  canvas.width = 0;
  if (doc === pdf && imgCache.get(n) === entry)
    entry.src = URL.createObjectURL(blob);
}

function message(text) {
  clearTimeout(toastTimer);
  $("toast").textContent = text;
  $("toast").hidden = false;
  toastTimer = setTimeout(() => ($("toast").hidden = true), 4200);
}
function resumeKey(id) {
  return "jt.magazine.page." + id;
}
function remembered(id) {
  try {
    return Number(localStorage.getItem(resumeKey(id))) || 1;
  } catch (_) {
    return 1;
  }
}
function remember() {
  if (issue)
    try {
      localStorage.setItem(resumeKey(issue.id), String(current));
    } catch (_) {}
}

function loadCatalog() {
  catalog = JSON.parse($("catalog").textContent).map((item, i) => ({
    ...item,
    number: Number(item.id.split("-").pop()) || i + 1,
  }));
  renderCatalog();
}

function renderCatalog() {
  const root = $("shelves"),
    q = $("search")
      .value.trim()
      .replace(/[٠-٩]/g, (n) => "٠١٢٣٤٥٦٧٨٩".indexOf(n));
  root.replaceChildren();
  const list = catalog.filter(
    (x) => !q || String(x.number).includes(q) || x.title.includes(q),
  );
  const w = root.clientWidth || innerWidth * 0.5;
  cols = w < 420 ? 3 : w < 600 ? 4 : 5;
  root.style.setProperty("--cols", cols);
  for (let i = 0; i < list.length; i += cols) {
    const row = document.createElement("div");
    row.className = "shelf-row";
    for (const item of list.slice(i, i + cols)) {
      const b = document.createElement("button");
      b.className = "issue";
      b.dataset.id = item.id;
      b.setAttribute("aria-label", item.title);
      const c = document.createElement("div");
      c.className = "cover";
      c.textContent = String(item.number);
      const img = new Image();
      img.loading = "lazy";
      img.decoding = "async";
      img.alt = item.title;
      const placeholder = document.createElement("span");
      placeholder.className = "cover-label";
      placeholder.textContent = String(item.number);
      c.replaceChildren(placeholder, img);
      img.onload = () => {
        img.classList.add("loaded");
        placeholder.hidden = true;
      };
      img.onerror = () => {
        if (!img.dataset.retry) {
          img.dataset.retry = "1";
          img.src = asset(item.id, "cover.webp") + "&retry=" + Date.now();
        }
      };
      img.src = asset(item.id, "cover.webp", item.version);
      const n = document.createElement("span");
      n.className = "issue-number";
      n.textContent = "العدد " + item.number;
      b.append(c, n);
      b.onclick = () => openIssue(item, c);
      row.append(b);
    }
    root.append(row);
  }
  if (!list.length) {
    const p = document.createElement("div");
    p.className = "empty";
    p.textContent = catalog.length
      ? "لا يوجد عدد مطابق"
      : "لم تُرفع المجلات بعد";
    root.append(p);
  }
  $("catalog-status").textContent = catalog.length + " عدد متاح";
}
function normalized(n) {
  n = Math.max(1, Math.min(manifest.pageCount, Math.trunc(n) || 1));
  return single || n === 1 ? n : n - (n % 2);
}
function positions(n) {
  if (single) return { left: n, right: 0 };
  if (n === 1) return { left: 1, right: 0 };
  return { right: n, left: n + 1 <= manifest.pageCount ? n + 1 : 0 };
}
function adjacent(dir) {
  return single
    ? current + dir
    : dir === 1
      ? current === 1
        ? 2
        : current + 2
      : current <= 2
        ? 1
        : current - 2;
}
function allowed(dir) {
  return dir === 1 ? adjacent(dir) <= manifest.pageCount : current > 1;
}

function showPage(el, n) {
  el.classList.toggle("empty", !n);
  const img = el.querySelector("img");
  img.hidden = !n;
  el.dataset.page = n;
  img.removeAttribute("src");
  if (!n) return;
  img.alt = "صفحة " + n;
  const apply = () => {
    if (+el.dataset.page === n && pageURL(n)) img.src = pageURL(n);
  };
  if (pageURL(n)) apply();
  else preload(n).then(apply);
}

function renderPages() {
  const p = positions(current);
  book.classList.toggle("single", single);
  book.classList.toggle("cover-only", !single && current === 1);
  showPage($("left"), p.left);
  showPage($("right"), p.right);
  $("drag-next").hidden = !allowed(1);
  $("drag-prev").hidden = single || !allowed(-1);
  $("prev").disabled = !allowed(-1);
  $("next").disabled = !allowed(1);
  $("counter").textContent =
    single || current === 1
      ? current + " / " + manifest.pageCount
      : current +
        "–" +
        Math.min(current + 1, manifest.pageCount) +
        " / " +
        manifest.pageCount;
  $("jump").value = current;
  $("jump").max = manifest.pageCount;
  $("single").textContent = single ? "صفحتان" : "صفحة واحدة";
  $("schedule").hidden = !(
    Number.isInteger(manifest.schedulePage) &&
    manifest.schedulePage >= 1 &&
    manifest.schedulePage <= manifest.pageCount
  );
  for (const [n, entry] of imgCache)
    if (Math.abs(current - n) > 6) {
      if (entry.src) URL.revokeObjectURL(entry.src);
      imgCache.delete(n);
    }
  for (
    let n = Math.max(1, current - 2);
    n <= Math.min(manifest.pageCount, current + 3);
    n++
  )
    preload(n);
}
function sizeBook() {
  if (!manifest || reader.hidden) return;
  const ratio = Math.max(0.45, Math.min(1.5, Number(manifest.ratio) || 0.73)),
    pages = single ? 1 : 2;
  const availW = Math.max(100, viewport.clientWidth - 28),
    availH = Math.max(140, viewport.clientHeight - 28);
  const fitH = Math.min(availH, availW / (pages * ratio));
  const height = Math.max(120, fitH * zoom),
    width = height * ratio * pages;
  book.style.width = width + "px";
  book.style.height = height + "px";
  $("zoom-fit").textContent =
    zoom === 1 ? "ملاءمة" : Math.round(zoom * 100) + "%";
}
function goto(n) {
  if (!manifest || turn) return;
  current = normalized(n);
  renderPages();
  remember();
}
let flipping = false;
const soundFiles = [
  "page_flip_01.mp3",
  "page_flip_02.mp3",
  "page_flip_soft_01.mp3",
  "close_book_01.mp3",
];
let audioCtx = null,
  soundBuffers = [],
  soundOn = true,
  soundIndex = 0;
try {
  soundOn = localStorage.getItem("jt.magazine.sound") !== "off";
} catch (_) {}
function displaySound() {
  const b = $("sound-toggle");
  b.textContent = soundOn ? "الصوت ✓" : "الصوت ×";
  b.setAttribute("aria-pressed", String(soundOn));
}
displaySound();
function unlockAudio() {
  if (!soundOn) return;
  try {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audioCtx = new AC();

      // A short, filtered paper rustle for installations without audio samples.
      for (let i = 0; i < 4; i++) {
        const b = audioCtx.createBuffer(
          1,
          audioCtx.sampleRate * (i === 3 ? 0.32 : 0.22),
          audioCtx.sampleRate,
        );
        const wave = b.getChannelData(0);
        let sample = 0;
        for (let j = 0; j < wave.length; j++) {
          sample = 0.8 * sample + 0.2 * (Math.random() - 0.5);
          wave[j] = sample * Math.sin((Math.PI * j) / wave.length);
        }
        soundBuffers[i] = b;
      }
    }
    if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
  } catch (_) {}
}
function paperSound(close = false) {
  if (!soundOn) return;
  unlockAudio();
  if (!audioCtx) return;
  const play = () => {
    const index = close ? 3 : soundIndex++ % 3,
      buffer = soundBuffers[index] || soundBuffers.find(Boolean);
    if (!buffer) return;
    try {
      const src = audioCtx.createBufferSource(),
        gain = audioCtx.createGain();
      src.buffer = buffer;
      src.playbackRate.value = 0.87 + Math.random() * 0.17;
      gain.gain.value = 0.72;
      src.connect(gain).connect(audioCtx.destination);
      src.start();
    } catch (_) {}
  };
  if (audioCtx.state === "running") play();
  else
    audioCtx
      .resume()
      .then(play)
      .catch(() => {});
}
$("sound-toggle").onclick = () => {
  soundOn = !soundOn;
  try {
    localStorage.setItem("jt.magazine.sound", soundOn ? "on" : "off");
  } catch (_) {}
  displaySound();
  if (soundOn) unlockAudio();
};
// Real paper turn: the point of the page you grab follows the pointer, and the sheet folds along the
// perpendicular bisector of that point and the pointer, as a real page does under a finger. The leaf
// stays bound at the spine, its back face is the next page, and the fold casts light and shadow.
const CURL_HOVER = 76;
function curlBox(dir) {
  const W = book.clientWidth,
    h = book.clientHeight,
    w = single ? W : W / 2;
  const X0 = single || dir === 1 ? 0 : w,
    S = single ? (dir === 1 ? w : 0) : w;
  return { w, h, X0, S, free: S === X0 ? X0 + w : X0 };
}
function curlLayer(g, src, cls) {
  const el = document.createElement("div");
  el.className = "curl-layer " + cls;
  el.style.left = g.X0 + "px";
  el.style.width = g.w + "px";
  el.style.height = g.h + "px";
  if (src) {
    const img = new Image();
    img.alt = "";
    img.draggable = false;
    img.src = src;
    el.append(img);
  }
  return el;
}
function curlBand(parent) {
  const band = document.createElement("i");
  band.className = "curl-band";
  parent.append(band);
  return band;
}
function beginTurn(dir, grab, hover = false) {
  if (turn || !allowed(dir)) return false;
  const target = adjacent(dir),
    from = positions(current),
    to = positions(target);
  let front, back, under;
  if (single) [front, back, under] = [from.left, to.left, $("left")];
  else if (dir === 1) [front, back, under] = [from.left, to.right, $("left")];
  else [front, back, under] = [from.right, to.left, $("right")];
  if (!front) {
    if (!hover) goto(target);
    return false;
  }
  const g = curlBox(dir);
  showPage(under, single ? to.left : dir === 1 ? to.left : to.right);
  const leaf = document.createElement("div");
  leaf.className = "curl";
  const cast = curlLayer(g, "", "curl-cast"),
    sheet = curlLayer(g, pageURL(front), "curl-front " + (single ? "s" : dir === 1 ? "l" : "r")),
    wrap = document.createElement("div"),
    flap = curlLayer(g, pageURL(back), "curl-back");
  wrap.className = "curl-wrap";
  wrap.append(flap);
  leaf.append(cast, sheet, wrap);
  book.append(leaf);
  book.classList.add("turning");
  const G = grab || [g.free + (g.free > g.S ? -1 : 1), g.h - 1];
  turn = {
    dir, target, leaf, shadow: cast, g, G, P: G.slice(), hover,
    cast, sheet, wrap, flap,
    castBand: curlBand(cast), flapBand: curlBand(flap),
    progress: 0, sounded: false, raf: 0,
  };
  $("prev").disabled = $("next").disabled = true;
  curlTo(G[0], G[1]);
  return true;
}
function curlClip(poly, M, n, sign) {
  const side = (p) => sign * ((p[0] - M[0]) * n[0] + (p[1] - M[1]) * n[1]);
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], sa = side(a), sb = side(b);
    if (sa >= 0) out.push(a);
    if (sa * sb < 0) {
      const k = sa / (sa - sb);
      out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
    }
  }
  return out.length > 2
    ? "polygon(" + out.map((p) => p[0].toFixed(2) + "px " + p[1].toFixed(2) + "px").join(",") + ")"
    : "polygon(0 0,0 0,0 0)";
}
function curlTo(px, py) {
  const t = turn;
  if (!t) return;
  const g = t.g, G = t.G;
  let P = [px, Math.max(-g.h * 0.35, Math.min(g.h * 1.35, py))];
  const toward = Math.sign(g.S - g.free);
  // Paper only folds back over itself, never outwards past its free edge.
  if ((P[0] - G[0]) * toward < 0) P[0] = G[0];
  // The leaf is bound at the spine: neither spine corner may end up on the folded side.
  for (let k = 0; k < 3; k++)
    for (const B of [[g.S, 0], [g.S, g.h]]) {
      const r = Math.hypot(G[0] - B[0], G[1] - B[1]),
        d = Math.hypot(P[0] - B[0], P[1] - B[1]);
      if (d > r) P = [B[0] + ((P[0] - B[0]) * r) / d, B[1] + ((P[1] - B[1]) * r) / d];
    }
  t.P = P;
  const reach = 2 * Math.abs(G[0] - g.S) || 1;
  const p = (t.progress = Math.max(0, Math.min(1, ((P[0] - G[0]) * toward) / reach)));
  const len = Math.hypot(P[0] - G[0], P[1] - G[1]);
  if (len < 0.5) {
    t.sheet.style.clipPath = "none";
    t.flap.style.visibility = t.cast.style.visibility = "hidden";
    return;
  }
  t.flap.style.visibility = t.cast.style.visibility = "visible";
  const n = [(P[0] - G[0]) / len, (P[1] - G[1]) / len],
    M = [(P[0] + G[0]) / 2, (P[1] + G[1]) / 2],
    Ml = [M[0] - g.X0, M[1]],
    rect = [[0, 0], [g.w, 0], [g.w, g.h], [0, g.h]];
  const folded = curlClip(rect, Ml, n, -1);
  t.sheet.style.clipPath = curlClip(rect, Ml, n, 1);
  t.cast.style.clipPath = folded;
  t.flap.style.clipPath = folded;
  // Reflection across the fold line, written for an element whose origin sits at (X0, 0).
  const a = 1 - 2 * n[0] * n[0], b = -2 * n[0] * n[1], d = 1 - 2 * n[1] * n[1],
    m = 2 * (M[0] * n[0] + M[1] * n[1]);
  t.flap.style.transform =
    "matrix(" + [a, b, b, d, a * g.X0 + m * n[0] - g.X0, b * g.X0 + m * n[1]].map((v) => v.toFixed(5)).join(",") + ")";
  const lift = Math.sin(Math.PI * Math.min(1, p * 1.15)),
    width = Math.min(len / 2, g.w) + 2,
    roll = Math.max(10, Math.min(46, len * 0.16));
  const place = (band, angle, size) => {
    band.style.left = Ml[0] + "px";
    band.style.top = Ml[1] - 2 * g.h + "px";
    band.style.height = 4 * g.h + "px";
    band.style.width = size + "px";
    band.style.transform = "rotate(" + angle + "rad)";
  };
  const back = Math.atan2(-n[1], -n[0]);
  place(t.castBand, back, width);
  t.castBand.style.background =
    "linear-gradient(90deg,rgba(28,14,4," + (0.5 * lift + 0.12).toFixed(3) + "),rgba(28,14,4," +
    (0.2 * lift + 0.04).toFixed(3) + ") " + roll * 0.7 + "px,transparent " + roll * 2.6 + "px)";
  place(t.flapBand, back, width);
  t.flapBand.style.background =
    "linear-gradient(90deg,rgba(60,36,16,.34) 0,rgba(60,36,16,.12) " + roll * 0.35 + "px,rgba(255,250,235,.32) " +
    roll * 0.9 + "px,rgba(255,250,235,.06) " + roll * 2.2 + "px,rgba(40,24,10," + (0.1 + 0.08 * lift).toFixed(3) + ") 100%)";
  t.wrap.style.filter =
    "drop-shadow(" + (n[0] * -4 * lift).toFixed(1) + "px " + (3 + 4 * lift).toFixed(1) + "px " +
    (6 + 14 * lift).toFixed(1) + "px rgba(30,14,4," + (0.18 + 0.3 * lift).toFixed(3) + "))";
  if (p > 0.08 && !t.sounded && !t.hover) {
    t.sounded = true;
    paperSound();
  }
}
function finishTurn(commit) {
  if (!turn) return;
  const t = turn, g = t.g, G = t.G, start = t.P.slice(),
    end = commit ? [2 * g.S - G[0], G[1]] : G.slice(),
    lift = (G[1] > g.h / 2 ? -1 : 1) * g.h * (commit ? 0.2 : 0.04),
    began = performance.now(),
    span = Math.hypot(end[0] - start[0], end[1] - start[1]) / (2 * g.w),
    duration = reduced ? 0 : Math.max(170, 760 * Math.min(1, span + 0.12));
  cancelAnimationFrame(t.raf);
  t.hover = false;
  if (commit && !t.sounded) {
    t.sounded = true;
    paperSound();
  }
  function frame(now) {
    if (turn !== t) return;
    const u = duration ? Math.min(1, (now - began) / duration) : 1,
      e = commit ? 1 - Math.pow(1 - u, 3) : u * u * (3 - 2 * u);
    curlTo(start[0] + (end[0] - start[0]) * e, start[1] + (end[1] - start[1]) * e + Math.sin(Math.PI * e) * lift);
    if (u < 1) {
      t.raf = requestAnimationFrame(frame);
      return;
    }
    t.leaf.remove();
    book.classList.remove("turning");
    turn = null;
    if (commit) current = t.target;
    renderPages();
    remember();
  }
  t.raf = requestAnimationFrame(frame);
}
async function flip(dir) {
  if (turn?.hover) {
    if (turn.dir === dir) return finishTurn(true);
    cancelAnimationFrame(turn.raf);
    turn.leaf.remove();
    turn = null;
    renderPages();
  }
  if (flipping || turn || opening || !allowed(dir)) return;
  unlockAudio();
  flipping = true;
  const t = adjacent(dir), p = positions(t);
  try {
    await Promise.all([preload(p.left), preload(p.right)]);
    if (!turn && !reader.hidden && !opening && allowed(dir) && adjacent(dir) === t && beginTurn(dir))
      requestAnimationFrame(() => finishTurn(true));
  } finally {
    flipping = false;
  }
}
function curlPoint(e) {
  const r = book.getBoundingClientRect();
  return [e.clientX - r.left, e.clientY - r.top];
}
// Which leaf a point would lift: the outer part of either page, never the strip along the spine.
function curlSide(x, y) {
  const W = book.clientWidth, h = book.clientHeight;
  if (y < 0 || y > h || x < 0 || x > W) return 0;
  if (single) return x < W / 2 ? (allowed(1) ? 1 : 0) : allowed(-1) ? -1 : 0;
  const w = W / 2;
  if (x < w * 0.82) return allowed(1) && positions(current).left ? 1 : 0;
  if (x > w * 1.18) return allowed(-1) && positions(current).right ? -1 : 0;
  return 0;
}
function curlReady(dir) {
  const to = positions(adjacent(dir)), from = positions(current);
  return [from.left, from.right, to.left, to.right].every((n) => !n || pageURL(n));
}
let curlDrag = null;
book.addEventListener("pointerdown", (e) => {
  if (opening || flipping || reader.hidden || e.button > 0 || (turn && !turn.hover)) return;
  const [x, y] = curlPoint(e), dir = turn ? turn.dir : curlSide(x, y);
  if (!dir) return;
  unlockAudio();
  if (!turn && (!curlReady(dir) || !beginTurn(dir, [x, Math.max(1, Math.min(book.clientHeight - 1, y))]))) {
    if (!curlReady(dir)) flip(dir);
    return;
  }
  cancelAnimationFrame(turn.raf);
  turn.hover = false;
  curlDrag = { id: e.pointerId, x: e.clientX, y: e.clientY, at: performance.now(), vx: 0, lx: e.clientX, lt: performance.now() };
  book.setPointerCapture?.(e.pointerId);
  e.preventDefault();
});
book.addEventListener("pointermove", (e) => {
  const [x, y] = curlPoint(e);
  if (curlDrag && turn && e.pointerId === curlDrag.id) {
    const now = performance.now();
    curlDrag.vx = (e.clientX - curlDrag.lx) / Math.max(1, now - curlDrag.lt);
    curlDrag.lx = e.clientX;
    curlDrag.lt = now;
    curlTo(x, y);
    e.preventDefault();
    return;
  }
  if (e.pointerType !== "mouse" || opening || flipping || reader.hidden) return;
  // A mouse near an outer corner lifts it a little, like a reader taking hold of the page.
  const g1 = curlBox(1), gm = curlBox(-1), h = book.clientHeight;
  let hit = null;
  for (const [dir, g] of [[1, g1], [-1, gm]])
    for (const cy of [0, h])
      if (Math.hypot(x - g.free, y - cy) < CURL_HOVER && (!single || (dir === 1 ? x < g.w / 2 : x > g.w / 2)))
        hit = { dir, corner: [g.free + (g.free > g.S ? -1 : 1), cy ? h - 1 : 1] };
  if (turn?.hover) {
    if (hit && hit.dir === turn.dir && Math.abs(hit.corner[1] - turn.G[1]) < 2) {
      cancelAnimationFrame(turn.raf);
      return curlTo(x, y);
    }
    return finishTurn(false);
  }
  if (!hit || turn || !allowed(hit.dir) || !curlReady(hit.dir) || curlSide(x, y) !== hit.dir) return;
  if (beginTurn(hit.dir, hit.corner, true)) curlTo(x, y);
});
book.addEventListener("pointerleave", () => {
  if (turn?.hover && !curlDrag) finishTurn(false);
});
function curlRelease(e, cancelled) {
  if (!curlDrag || e.pointerId !== curlDrag.id) return;
  const drag = curlDrag;
  curlDrag = null;
  if (!turn) return;
  const toward = Math.sign(turn.g.S - turn.g.free),
    moved = Math.hypot(e.clientX - drag.x, e.clientY - drag.y),
    tap = moved < 7 && performance.now() - drag.at < 400;
  finishTurn(!cancelled && (tap || turn.progress > 0.42 || (drag.vx * toward > 0.45 && turn.progress > 0.04)));
}
book.addEventListener("pointerup", (e) => curlRelease(e, false));
book.addEventListener("pointercancel", (e) => curlRelease(e, true));
$("drag-next").onclick = (e) => { if (!e.detail) flip(1); };
$("drag-prev").onclick = (e) => { if (!e.detail) flip(-1); };
async function flyCover(from, to, src) {
  if (reduced || !from || !to || !Element.prototype.animate) return;
  const f = new Image();
  f.className = "fly";
  f.src = src;
  document.body.append(f);
  Object.assign(f.style, {
    left: from.left + "px",
    top: from.top + "px",
    width: from.width + "px",
    height: from.height + "px",
  });
  try {
    await f.animate(
      [
        {
          left: from.left + "px",
          top: from.top + "px",
          width: from.width + "px",
          height: from.height + "px",
          transform: "rotateZ(-3deg) rotateX(0deg)",
          filter: "brightness(1)",
        },
        {
          offset: 0.42,
          left: innerWidth * 0.49 - from.width * 0.6 + "px",
          top: innerHeight * 0.28 + "px",
          width: Math.max(from.width, to.width * 0.63) + "px",
          height: Math.max(from.height, to.height * 0.63) + "px",
          transform: "perspective(1200px) rotateZ(6deg) rotateX(32deg)",
        },
        {
          left: to.left + "px",
          top: to.top + "px",
          width: to.width + "px",
          height: to.height + "px",
          transform: "rotateZ(0deg) rotateX(0deg)",
        },
      ],
      {
        duration: 1550,
        easing: "cubic-bezier(.25,.45,.18,1)",
        fill: "forwards",
      },
    ).finished;
  } catch (_) {
  } finally {
    f.remove();
  }
}
async function openIssue(item, cover) {
  if (opening || !reader.hidden) return;
  unlockAudio();
  opening = true;
  cardOrigin = cover;
  try {
    const m = await openPdf(item);
    issue = item;
    manifest = m;
    imgCache.clear();
    single = innerWidth < 700;
    zoom = 1;
    current = 1;
    $("reader-title").textContent = m.title || item.title;
    reader.hidden = false;
    reader.classList.add("camera-moving", "show");
    book.classList.add("landing");
    renderPages();
    sizeBook();
    const from = cover.getBoundingClientRect(),
      to = $("left").getBoundingClientRect();
    cover.dataset.homeX = from.left;
    cover.dataset.homeY = from.top;
    await preload(1);
    $("room").classList.add("focus");
    document.body.classList.add("reading");
    const duration = reduced ? 0 : 1550;
    await Promise.all([
      window.MagazineScene?.move(1, duration),
      flyCover(from, to, asset(item.id, "cover.webp", item.version)),
    ]);
    book.classList.remove("landing");
    reader.classList.remove("camera-moving");
    const saved = remembered(item.id);
    opening = false;
    if (saved > 1) goto(saved);
    else if (manifest.pageCount > 1 && !single)
      setTimeout(() => {
        if (!reader.hidden && current === 1) flip(1);
      }, 260);
    $("close-reader").focus();
  } catch (e) {
    reader.hidden = true;
    reader.classList.remove("show", "camera-moving");
    book.classList.remove("landing");
    $("room").classList.remove("focus");
    document.body.classList.remove("reading");
    window.MagazineScene?.move(0, 0);
    message("تعذر فتح العدد، حاول مرة أخرى");
  } finally {
    opening = false;
  }
}
async function closeReader() {
  if (reader.hidden || opening) return;
  opening = true;
  if (turn) {
    cancelAnimationFrame(turn.raf);
    turn.leaf.remove();
    turn.shadow.remove();
    turn = null;
  }
  remember();
  paperSound(true);
  if (document.fullscreenElement)
    try {
      await document.exitFullscreen();
    } catch (_) {}
  const from = $("left").getBoundingClientRect(),
    src = issue ? asset(issue.id, "cover.webp", issue.version) : "";
  // Shelf bounds are stored before the camera transition, so the magazine
  // returns to the same shelf position rather than an off-screen transform.
  reader.classList.add("camera-moving");
  book.classList.add("landing");
  $("room").classList.remove("focus");
  const duration = reduced ? 0 : 1550;
  const to = cardOrigin
    ? {
        left: cardOrigin.dataset.homeX
          ? +cardOrigin.dataset.homeX
          : innerWidth * 0.65,
        top: cardOrigin.dataset.homeY
          ? +cardOrigin.dataset.homeY
          : innerHeight * 0.3,
        width: cardOrigin.offsetWidth,
        height: cardOrigin.offsetHeight,
      }
    : null;
  await Promise.all([
    window.MagazineScene?.move(0, duration),
    flyCover(from, to, src),
  ]);
  reader.classList.remove("show", "camera-moving");
  reader.hidden = true;
  book.classList.remove("landing");
  document.body.classList.remove("reading");
  releasePages();
  issue = null;
  manifest = null;
  opening = false;
  cardOrigin?.parentElement?.focus();
}
$("close-reader").onclick = closeReader;
$("next").onclick = () => flip(1);
$("prev").onclick = () => flip(-1);
$("jump-go").onclick = () => goto(Number($("jump").value));
$("jump").onkeydown = (e) => {
  if (e.key === "Enter") goto(Number(e.target.value));
};
$("schedule").onclick = () => goto(manifest.schedulePage);
$("single").onclick = () => {
  if (turn) return;
  single = !single;
  current = normalized(current);
  zoom = 1;
  renderPages();
  sizeBook();
};
$("zoom-in").onclick = () => {
  zoom = Math.min(2.6, zoom + 0.25);
  sizeBook();
};
$("zoom-out").onclick = () => {
  zoom = Math.max(1, zoom - 0.25);
  sizeBook();
};
$("zoom-fit").onclick = () => {
  zoom = 1;
  sizeBook();
};
$("fullscreen").onclick = () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else if (document.documentElement.requestFullscreen)
    document.documentElement
      .requestFullscreen()
      .catch(() => message("ملء الشاشة غير متاح"));
  else message("ملء الشاشة غير متاح");
};
$("search").oninput = renderCatalog;
$("refresh").onclick = loadCatalog;
window.addEventListener("resize", () => {
  if (reader.hidden) renderCatalog();
  else if (!turn) sizeBook();
});
document.addEventListener("fullscreenchange", sizeBook);
document.addEventListener("keydown", (e) => {
  if (reader.hidden || ["INPUT", "TEXTAREA"].includes(e.target.tagName)) return;
  if (e.key === "ArrowLeft") {
    e.preventDefault();
    flip(1);
  }
  if (e.key === "ArrowRight") {
    e.preventDefault();
    flip(-1);
  }
  if (e.key === "Escape") closeReader();
});
loadCatalog();
