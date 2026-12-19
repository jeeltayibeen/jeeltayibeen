"use strict";
const $ = (id) => document.getElementById(id),
  v = $("video"),
  music = new Audio();
const catalog = JSON.parse($("catalog").textContent);
const songs = catalog.map((item) => item.id);
const title = (k) => catalog.find((item) => item.id === k).title;
const status = (msg) => ($("status").textContent = msg);
const url = (k, ext) => "./collection/karaoke/" + k + "." + ext;
let selected = "",
  lyrics = [],
  version = 0,
  lyricLoading = false,
  drawnLine = null,
  coverObserver,
  backing = false;
function displayCover(el, k) {
  if (!catalog.find((item) => item.id === k).cover) return;
  const img = new Image();
  img.alt = "";
  img.src = "./library.php?kind=karaoke&id=" + k + "&asset=cover";
  img.onload = () => el.replaceChildren(img);
}
function render() {
  const root = $("songs");
  if (coverObserver) coverObserver.disconnect();
  root.replaceChildren();
  coverObserver =
    typeof IntersectionObserver === "function"
      ? new IntersectionObserver(
          (entries, observer) => {
            for (const entry of entries) {
              if (entry.isIntersecting && entry.target.isConnected) {
                observer.unobserve(entry.target);
                displayCover(entry.target, entry.target.dataset.key);
              }
            }
          },
          { rootMargin: "120px 0px" },
        )
      : null;
  for (const k of songs.filter((k) =>
    title(k).includes($("search").value.trim()),
  )) {
    const b = document.createElement("button");
    b.className = "song" + (k === selected ? " active" : "");
    const c = document.createElement("div");
    c.className = "cover";
    c.textContent = "♫";
    c.dataset.key = k;
    const t = document.createElement("strong");
    t.textContent = title(k);
    b.append(c, t);
    b.onclick = () => choose(k);
    root.append(b);
    if (coverObserver) coverObserver.observe(c);
    else displayCover(c, k);
  }
}
function setBacking(enabled) {
  backing = enabled;
  $("backing").setAttribute("aria-pressed", String(enabled));
  $("backing").textContent = enabled ? "الصوت الأصلي" : "موسيقى فقط";
  v.muted = enabled;
  syncMusic();
}
function syncMusic() {
  if (!backing || v.paused || v.seeking || v.readyState < 3) {
    music.pause();
    return;
  }
  if (Math.abs(music.currentTime - v.currentTime) > 0.15)
    music.currentTime = v.currentTime;
  if (music.paused)
    music.play().catch((e) => {
      if (backing && e.name !== "AbortError") {
        setBacking(false);
        status("تعذّر تشغيل الموسيقى");
      }
    });
}
for (const event of [
  "playing",
  "pause",
  "waiting",
  "seeked",
  "seeking",
  "timeupdate",
])
  v.addEventListener(event, syncMusic);
v.addEventListener("volumechange", () => (music.volume = v.volume));
$("backing").onclick = () => setBacking(!backing);
async function choose(k) {
  const token = ++version;
  selected = k;
  lyrics = [];
  lyricLoading = true;
  drawnLine = null;
  v.pause();
  setBacking(false);
  $("backing").hidden = true;
  $("idle").hidden = true;
  render();
  status("");
  v.src = url(k, "mp4");
  v.play().catch(() => {
    if (token === version) status("اضغط تشغيل لبدء الأغنية");
  });
  try {
    const data = await (await fetch(url(k, "json"))).json();
    if (token !== version) return;
    if (data.backing) {
      music.src = url(k, "mp3");
      $("backing").hidden = false;
    }
    // A line may give the time of every word and when singing stops: [start, text, [word times], end].
    lyrics = data.lines.map(([start, text, times, sung], i, lines) => {
      const end = lines[i + 1]?.[0] ?? start + 5,
        parts = text.trim().split(/\s+/),
        timed = Array.isArray(times) && times.length === parts.length;
      const words = parts.map((text, j) => ({
        text,
        start: timed ? times[j] : start + (j * (end - start)) / parts.length,
      }));
      if (timed && Number.isFinite(sung)) words[words.length - 1].end = sung;
      return { start, end, words };
    });
  } catch (e) {
    if (token === version) status("تعذر تحميل الكلمات");
  } finally {
    if (token === version) lyricLoading = false;
  }
}
function draw() {
  const t = v.currentTime || 0,
    i = lyrics.findIndex((l) => t < l.end),
    l = i >= 0 ? lyrics[i] : null,
    next = l ? lyrics[i + 1] : null;
  const line = $("line"),
    state = $("lyric-state"),
    nextWrap = $("next-wrap");
  const mode = l
    ? "line"
    : !selected
      ? "idle"
      : lyricLoading
        ? "loading"
        : lyrics.length
          ? "finished"
          : "missing";
  if (mode === "line") {
    const remaining = l.start - t;
    state.textContent =
      remaining > 0 ? "استعد · " + Math.ceil(remaining) + " ث" : "غنّ الآن";
    if (drawnLine !== l) {
      line.classList.remove("placeholder");
      line.replaceChildren();
      l.words.forEach((w, index) => {
        const word = document.createElement("span");
        word.className = "word";
        word.dir = "auto";
        word.textContent = w.text;
        line.append(word);
        if (index < l.words.length - 1)
          line.append(document.createTextNode(" "));
      });
      $("next").textContent = next
        ? next.words.map((w) => w.text).join(" ")
        : "";
      nextWrap.hidden = !next;
      drawnLine = l;
    }
    [...line.querySelectorAll(".word")].forEach((node, index) => {
      const w = l.words[index],
        end = Number.isFinite(w.end)
          ? w.end
          : (l.words[index + 1]?.start ?? l.end),
        started = t >= l.start && t >= w.start;
      node.classList.toggle("on", started);
      node.classList.toggle("active", started && t < end);
      node.style.setProperty(
        "--p",
        (started
          ? Math.min(100, ((t - w.start) / Math.max(0.05, end - w.start)) * 100)
          : 0
        ).toFixed(1) + "%",
      );
    });
  } else if (drawnLine !== mode) {
    const messages = {
      idle: "اختر أغنية من المكتبة",
      loading: "جارٍ تحميل الكلمات…",
      finished: "انتهت كلمات الأغنية",
      missing: "الكلمات غير متوفرة لهذه الأغنية",
    };
    state.textContent = "كلمات الأغنية";
    line.className = "placeholder";
    line.textContent = messages[mode];
    $("next").textContent = "";
    nextWrap.hidden = true;
    drawnLine = mode;
  }
  $("seek").value =
    Number.isFinite(v.duration) && v.duration > 0 ? (t / v.duration) * 1000 : 0;
  $("time").textContent =
    Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0");
  requestAnimationFrame(draw);
}
$("play").onclick = () => {
  if (!selected) return status("اختر أغنية أولاً");
  v.paused ? v.play().catch(() => status("تعذر التشغيل")) : v.pause();
};
v.onplay = () => ($("play").textContent = "إيقاف مؤقت");
v.onpause = () => ($("play").textContent = "تشغيل");
v.onerror = () => status("تعذر تشغيل الفيديو");
v.onended = () => status("انتهت الأغنية — اختر أغنية أخرى");
$("next-song").onclick = () => {
  if (!songs.length) return status("لا تتوفر أغانٍ");
  const i = songs.indexOf(selected);
  choose(songs[(i + 1) % songs.length]);
};
$("restart").onclick = () => {
  if (selected) {
    v.currentTime = 0;
    v.play().catch(() => {});
  }
};
$("seek").oninput = () => {
  if (Number.isFinite(v.duration))
    v.currentTime = (v.duration * $("seek").value) / 1000;
};
$("volume").oninput = () => (v.volume = +$("volume").value);
$("full").onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : $("performance")
        .requestFullscreen?.()
        .catch(() => status("ملء الشاشة غير متاح"));
$("search").oninput = render;
$("refresh").onclick = () => location.reload();
$("library-status").textContent = songs.length
  ? "شارات الأنمي · " + songs.length
  : "لا توجد أغانٍ حالياً";
render();
draw();
