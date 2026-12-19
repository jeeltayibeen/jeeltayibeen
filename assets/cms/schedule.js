(function () {
  const open = document.getElementById("today-schedule-open"),
    dialog = document.getElementById("today-schedule-dialog"),
    close = document.getElementById("today-schedule-close"),
    list = document.getElementById("today-schedule-list");
  const original = list.innerHTML;
  let generation = 0;
  function dismiss() {
    generation++;
    dialog.hidden = true;
    open.focus();
  }
  function reset(title) {
    generation++;
    document.getElementById("today-schedule-title").textContent = title;
    list.innerHTML = "";
    dialog.hidden = false;
    close.focus();
  }
  function addName(name, i) {
    const li = document.createElement("li"),
      num = document.createElement("span"),
      label = document.createElement("span");
    num.textContent = (i + 1).toLocaleString("ar");
    label.textContent = name;
    li.append(num, label);
    list.append(li);
  }
  document.getElementById("schedule-mbc3").onclick = () =>
    loadPublishedSchedule("mbc3", "إم بي سي 3");
  document.getElementById("schedule-arteenz").onclick = () =>
    loadPublishedSchedule("arteenz", "آرتينز");
  document.getElementById("schedule-spacepower").onclick = () => {
    let c = "spacepower2011";
    try {
      c = localStorage.getItem("sp-era") || c;
    } catch (e) {}
    loadPublishedSchedule(c, "سبيس باور");
  };
  async function loadPublishedSchedule(channel, label, mode) {
    label = localChannels[channel.replace(/\d+$/, "")]?.label || label;
    reset("جدول " + label);
    const g = generation;
    list.textContent = "جارٍ تحميل الجدول…";
    try {
      const r = await fetch(
        JT_MEDIA +
          "/live/" +
          channel +
          "/schedule" +
          (mode ? "?mode=" + mode : ""),
        { credentials: "include", cache: "no-store" },
      );
      if (!r.ok) throw Error("HTTP " + r.status);
      const data = await r.json();
      if (g !== generation) return;
      list.replaceChildren();
      const toggle = document.createElement("button");
      toggle.type = "button";
      toggle.textContent = data.mode === "weekly" ? "عرض اليوم" : "عرض الأسبوع";
      toggle.className = "font-arabic font-bold";
      toggle.onclick = () =>
        loadPublishedSchedule(
          channel,
          label,
          data.mode === "weekly" ? "daily" : "weekly",
        );
      const toggleRow = document.createElement("li");
      toggleRow.append(toggle);
      list.append(toggleRow);
      document.getElementById("today-schedule-title").textContent =
        "جدول " + label + (data.mode === "weekly" ? " الأسبوعي" : " اليوم");
      const dateFmt = new Intl.DateTimeFormat("ar", {
          weekday: "long",
          day: "numeric",
          month: "long",
          timeZone: "Asia/Riyadh",
        }),
        timeFmt = new Intl.DateTimeFormat("ar", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
          timeZone: "Asia/Riyadh",
        });
      for (const day of data.days || []) {
        const heading = document.createElement("li");
        heading.style.cssText = "display:block;background:#e5c348;padding:8px";
        heading.textContent = dateFmt.format(day.anchor) + " — توقيت مكة";
        list.append(heading);
        for (const v of day.programs) {
          const li = document.createElement("li"),
            time = document.createElement("span"),
            name = document.createElement("span");
          li.style.gridTemplateColumns = "72px 1fr";
          time.textContent = timeFmt.format(v.time);
          name.textContent =
            v.show +
            (v.episode ? " — " + v.episode : "") +
            (v.repeat ? " — إعادة" : "");
          li.append(time, name);
          list.append(li);
        }
      }
      if (!data.programs?.length)
        list.textContent = "لا توجد برامج منشورة حالياً";
    } catch (e) {
      if (g === generation)
        list.textContent = "تعذر تحميل الجدول — " + (e.message || "");
    }
  }
  open.addEventListener("click", () =>
    loadPublishedSchedule("spacetoon", "سبيستون"),
  );
  close.addEventListener("click", dismiss);
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) dismiss();
  });
  document.addEventListener("keydown", (e) => {
    if (!dialog.hidden && e.key === "Escape") {
      e.preventDefault();
      dismiss();
    }
  });
})();
