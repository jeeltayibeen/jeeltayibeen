"use strict";
const $ = (id) => document.getElementById(id);
const discs = JSON.parse($("catalog").textContent);
const discAsset = (id, path) => "./game/" + id + "/" + path;
let busy = false;
NESRoom.init();
document.querySelectorAll("[data-mode]").forEach((button) => {
  button.onclick = () =>
    $("room").classList.toggle("windows", button.dataset.mode === "windows");
});
$("eject").onclick = () => {
  if (busy) return;
  NESRoom.stop();
  $("screen").textContent = "الجهاز جاهز";
  $("status").textContent = "تم إخراج القرص";
};
async function insert(d, el) {
  if (busy) return;
  NESRoom.stop();
  busy = true;
  $("screen").replaceChildren();
  const a = el.getBoundingClientRect(),
    b = $("slot").getBoundingClientRect(),
    f = el.cloneNode(true);
  f.classList.add("fly");
  Object.assign(f.style, {
    width: a.width + "px",
    height: a.height + "px",
    left: a.left + "px",
    top: a.top + "px",
  });
  document.body.append(f);
  $("status").textContent = "جارٍ إدخال القرص…";
  requestAnimationFrame(() =>
    requestAnimationFrame(
      () =>
        (f.style.transform = `translate(${b.x + b.width / 2 - a.x - a.width / 2}px,${b.y + b.height / 2 - a.y - a.height / 2}px) rotateX(78deg) rotateZ(140deg) scale(.8)`),
    ),
  );
  await new Promise((r) => setTimeout(r, 1250));
  f.style.opacity = 0;
  setTimeout(() => f.remove(), 300);
  busy = false;
  if (d.id === "nes") return NESRoom.open();
  const frame = document.createElement("iframe");
  frame.src = discAsset(d.id, "index.html");
  frame.title = d.title;
  frame.allowFullscreen = true;
  frame.sandbox = "allow-scripts allow-same-origin allow-pointer-lock";
  $("screen").replaceChildren(frame);
  $("status").textContent = "القرص: " + d.title;
  frame.onload = () => frame.focus();
}
for (const d of discs) {
  const button = document.createElement("button");
  button.className = "disc";
  button.dataset.disc = d.id;
  if (d.cover)
    button.style.backgroundImage =
      'url("./library.php?kind=games&id=' + d.id + '&asset=cover")';
  const label = document.createElement("span");
  label.textContent = d.title;
  button.append(label);
  button.title = d.title;
  button.onclick = () => insert(d, button);
  $("shelf").append(button);
}
if (!discs.length) $("status").textContent = "لا توجد أقراص متاحة حالياً";
