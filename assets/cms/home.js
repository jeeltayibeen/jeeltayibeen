const $ = (selector) => document.querySelector(selector);
const { login } = document.body.dataset;
document.querySelectorAll(".expand").forEach((button) => {
  const text = button.textContent;
  button.onclick = () => {
    const expanded = button.getAttribute("aria-expanded") === "true";
    button.parentNode.nextElementSibling
      .querySelectorAll("[data-extra]")
      .forEach((tile) => (tile.hidden = expanded));
    button.setAttribute("aria-expanded", String(!expanded));
    button.textContent = expanded ? text : "عرض أقل";
  };
});
const dialog = $("#viewer");
const stage = $("#stage");
const controls = $("#controls");

dialog.onclose = () => {
  stage.replaceChildren();
  controls.replaceChildren();
};
$("#close").onclick = () => dialog.close();
for (const tile of document.querySelectorAll(".tile")) {
  tile.onclick = async () => {
    const { file } = tile.dataset;
    $("#viewer strong").textContent = tile.textContent.trim();
    dialog.showModal();

    const pane = document.createElement("div");
    stage.replaceChildren(pane);
    const bar = document.createElement("div");
    controls.replaceChildren(bar);
    try {
      if (file) {
        const res = await fetch("./api/play?file=" + encodeURIComponent(file));
        if (res.status === 401) return location.assign(login);
        if (!res.ok) throw Error();
        const video = document.createElement("video");
        video.controls = true;
        video.playsInline = true;
        video.src = (await res.json()).url;
        pane.append(video);
        if (pane.isConnected) video.play().catch(() => {});
      }
    } catch {
      pane.textContent = "تعذّر فتح المحتوى";
    }
  };
}
if ($("#logout"))
  $("#logout").onclick = async () => {
    await fetch("./api/logout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    location.reload();
  };
