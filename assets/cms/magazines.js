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
// The page is a flexible 3D mesh made of individually rotated paper strips.
const STRIPS = 28;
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
function meshFace(src, index, w, stripW, reverse) {
  const face = document.createElement("div");
  face.className = "mesh-face" + (reverse ? " reverse" : "");
  if (src) {
    const img = new Image();
    img.alt = "";
    img.draggable = false;
    img.src = src;
    img.style.width = w + "px";
    img.style.left = -index * stripW + "px";
    face.append(img);
  }
  return face;
}
function beginTurn(dir) {
  if (turn || !allowed(dir)) return false;
  const target = adjacent(dir),
    from = positions(current),
    to = positions(target);
  let front, back;
  const w = book.clientWidth / (single ? 1 : 2),
    sw = w / STRIPS;
  if (single) {
    front = from.left;
    back = to.left;
    showPage($("left"), to.left);
  } else if (dir === 1) {
    front = from.left;
    back = to.right;
    showPage($("left"), to.left);
  } else {
    front = from.right;
    back = to.left;
    showPage($("right"), to.right);
  }
  if (!front) {
    goto(target);
    return false;
  }
  const leaf = document.createElement("div");
  leaf.className = "mesh-leaf";
  const shadow = document.createElement("div");
  shadow.className = "mesh-shadow";
  book.append(shadow, leaf);
  const pieces = [];
  const frontSrc = pageURL(front),
    backSrc = pageURL(back);
  for (let i = 0; i < STRIPS; i++) {
    const strip = document.createElement("div");
    strip.className = "mesh-strip";
    strip.style.width = sw + 0.8 + "px";
    const fi = dir === 1 ? STRIPS - 1 - i : i,
      bi = STRIPS - 1 - fi;
    strip.append(
      meshFace(frontSrc, fi, w, sw, false),
      meshFace(backSrc, bi, w, sw, true),
    );
    leaf.append(strip);
    pieces.push(strip);
  }
  turn = {
    dir,
    target,
    leaf,
    shadow,
    pieces,
    w,
    sw,
    progress: 0,
    sounded: false,
    raf: 0,
  };
  $("prev").disabled = $("next").disabled = true;
  angle(0);
  return true;
}
function angle(value) {
  if (!turn) return;
  const t = turn,
    p = (t.progress = Math.max(0, Math.min(1, value))),
    d = t.dir,
    sw = t.sw,
    w = t.w;
  const hinge = single ? (d === 1 ? w : 0) : w;
  const bend = Math.sin(Math.PI * p);
  let x = hinge,
    z = 0;
  for (let i = 0; i < STRIPS; i++) {
    // The turn angle varies continuously from the spine to the free edge.
    const f = (i + 0.5) / STRIPS;
    const theta =
      Math.PI * p + bend * (1.23 * (f - 0.35) + 0.13 * Math.sin(f * Math.PI));
    const vx = -d * Math.cos(theta) * sw,
      vz = Math.sin(theta) * sw;
    const cx = x + vx / 2,
      cz = z + vz / 2;
    const strip = t.pieces[i];
    strip.style.left = cx - sw / 2 + "px";
    strip.style.transform =
      "translate3d(0,0," + cz + "px) rotateY(" + d * theta + "rad)";
    strip.style.setProperty(
      "--dark",
      String(
        Math.min(
          0.38,
          bend * (0.04 + 0.24 * Math.abs(Math.sin(theta)) + 0.06 * (1 - f)),
        ),
      ),
    );
    strip.style.setProperty(
      "--back-dark",
      String(Math.min(0.34, bend * (0.06 + 0.2 * Math.abs(Math.sin(theta))))),
    );
    x += vx;
    z += vz;
  }
  const shadeWidth = w * (0.12 + 0.65 * bend);
  t.shadow.style.width = shadeWidth + "px";
  t.shadow.style.left = hinge - d * shadeWidth * (0.45 - p) + "px";
  t.shadow.style.opacity = String(0.29 * bend);
  if (p > 0.08 && !t.sounded) {
    t.sounded = true;
    paperSound();
  }
}
function finishTurn(commit) {
  if (!turn) return;
  const active = turn,
    start = active.progress,
    end = commit ? 1 : 0,
    started = performance.now(),
    duration = reduced ? 0 : Math.max(140, 680 * Math.abs(end - start));
  cancelAnimationFrame(active.raf);
  if (commit && !active.sounded) {
    active.sounded = true;
    paperSound();
  }
  function frame(now) {
    if (turn !== active) return;
    const u = duration ? Math.min(1, (now - started) / duration) : 1;
    const eased = u * u * (3 - 2 * u);
    angle(start + (end - start) * eased);
    if (u < 1) {
      active.raf = requestAnimationFrame(frame);
      return;
    }
    active.leaf.remove();
    active.shadow.remove();
    turn = null;
    if (commit) current = active.target;
    renderPages();
    remember();
  }
  active.raf = requestAnimationFrame(frame);
}
async function flip(dir) {
  if (flipping || turn || opening || !allowed(dir)) return;
  unlockAudio();
  flipping = true;
  const t = adjacent(dir),
    p = positions(t);
  try {
    await Promise.all([preload(p.left), preload(p.right)]);
    if (
      !turn &&
      !reader.hidden &&
      !opening &&
      allowed(dir) &&
      adjacent(dir) === t &&
      beginTurn(dir)
    ) {
      requestAnimationFrame(() => finishTurn(true));
    }
  } finally {
    flipping = false;
  }
}
function dragHandle(el, dir) {
  let x = 0,
    dragging = false;
  el.addEventListener("pointerdown", (e) => {
    unlockAudio();
    if (opening || flipping || !beginTurn(dir)) return;
    dragging = true;
    x = e.clientX;
    el.setPointerCapture?.(e.pointerId);
    e.preventDefault();
  });
  el.addEventListener("pointermove", (e) => {
    if (dragging && turn) {
      angle(
        Math.abs(e.clientX - x) < 3
          ? 0
          : ((e.clientX - x) * dir) /
              (book.clientWidth * (single ? 0.8 : 0.47)),
      );
      e.preventDefault();
    }
  });
  el.addEventListener("pointerup", (e) => {
    if (!dragging) return;
    dragging = false;
    let p = turn?.progress || 0;
    finishTurn(p > 0.27 || Math.abs(e.clientX - x) < 8);
  });
  el.addEventListener("pointercancel", () => {
    if (dragging) {
      dragging = false;
      finishTurn(false);
    }
  });
}
dragHandle($("drag-next"), 1);
dragHandle($("drag-prev"), -1);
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
