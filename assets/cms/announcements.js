(function () {
  const shell = document.querySelector(".left-game-stage");
  if (!shell) return;
  const board = document.createElement("aside");
  board.id = "retro-announcement";
  board.hidden = true;
  board.dir = "rtl";
  board.innerHTML =
    '<button type="button" class="ra-tab" aria-expanded="false" aria-controls="ra-panel">رسالة إدارية <span>＋</span></button><div id="ra-panel" inert aria-hidden="true"><div class="ra-window"><div class="ra-copy"></div></div></div>';
  shell.prepend(board);
  const tab = board.querySelector("button"),
    panel = board.querySelector("#ra-panel"),
    win = board.querySelector(".ra-window"),
    copy = board.querySelector(".ra-copy");
  let messages = [],
    signature = "",
    next = 0,
    opened = false,
    closeTimer = 0,
    scrollAnim = null,
    session = 0,
    busy = false;
  const authed = () =>
    document.documentElement.classList.contains("tv-auth-ok");
  function close() {
    opened = false;
    clearTimeout(closeTimer);
    if (scrollAnim) scrollAnim.cancel();
    scrollAnim = null;
    board.classList.remove("ra-open");
    tab.setAttribute("aria-expanded", "false");
    tab.querySelector("span").textContent = "＋";
    panel.setAttribute("aria-hidden", "true");
    panel.inert = true;
  }
  function open() {
    if (!authed()) return;
    clearTimeout(closeTimer);
    if (scrollAnim) scrollAnim.cancel();
    scrollAnim = null;
    opened = true;
    board.classList.add("ra-open");
    tab.setAttribute("aria-expanded", "true");
    tab.querySelector("span").textContent = "−";
    panel.setAttribute("aria-hidden", "false");
    panel.inert = false;
    copy.style.transform = "none";
    win.scrollTop = 0;
    let cancelled = false,
      frame = 0,
      last = 0,
      elapsed = 0,
      position = 0,
      bottomHold = 0;
    scrollAnim = {
      cancel() {
        cancelled = true;
        cancelAnimationFrame(frame);
      },
    };
    function tick(now) {
      if (cancelled || !opened) return;
      const dt = last ? Math.min(100, now - last) : 0;
      last = now;
      if (
        document.hidden ||
        !win.getClientRects().length ||
        !win.clientHeight
      ) {
        frame = requestAnimationFrame(tick);
        return;
      }
      board.style.setProperty(
        "--ra-rise",
        Math.max(0, panel.offsetHeight - 30) + "px",
      );
      elapsed += dt;
      const distance = Math.max(0, win.scrollHeight - win.clientHeight);
      if (elapsed < 4500) {
        frame = requestAnimationFrame(tick);
        return;
      }
      if (distance > 0) {
        position = Math.min(distance, position + dt * 0.01);
        win.scrollTop = position;
        if (position >= distance) {
          win.scrollTop = win.scrollHeight;
        }
        const remaining = win.scrollHeight - win.clientHeight - win.scrollTop;
        if (remaining <= 1 && position >= distance) {
          bottomHold += dt;
        } else {
          bottomHold = 0;
        }
        if (bottomHold >= 10000) {
          close();
          return;
        }
      } else {
        const words = copy.textContent.trim().split(/\s+/).length;
        if (elapsed >= Math.max(15000, words * 500 + 4500)) {
          close();
          return;
        }
      }
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  }

  tab.addEventListener("click", (e) => {
    e.stopPropagation();
    opened ? close() : open();
  });
  board.addEventListener("pointerdown", (e) => e.stopPropagation());
  async function refresh() {
    if (!authed() || busy) return;
    busy = true;
    const stamp = session;
    try {
      const r = await fetch(JT_API + "announcements", {
        credentials: "include",
        cache: "no-store",
      });
      if (!authed() || stamp !== session) return;
      if (!r.ok) throw Error("HTTP " + r.status);
      const d = await r.json();
      const list = Array.isArray(d.messages)
        ? d.messages.map((m) => String(m.message || "").trim()).filter(Boolean)
        : [];
      const sig = JSON.stringify(list);
      if (sig !== signature) {
        const was = opened;
        close();
        messages = list;
        signature = sig;
        copy.replaceChildren();
        for (const message of list) {
          const p = document.createElement("p");
          p.textContent = message;
          copy.append(p);
        }
        board.hidden = false;
        if (!list.length) copy.textContent = "لا توجد رسائل من الإدارة حالياً";
        if (was && list.length) open();
      }
    } catch (e) {
      if (authed() && stamp === session && !messages.length)
        copy.textContent = "تعذر تحميل رسائل الإدارة";
    } finally {
      busy = false;
    }
  }
  function sync() {
    if (authed()) {
      if (!next) {
        board.hidden = false;
        copy.textContent = "جارٍ تحميل رسائل الإدارة…";
        session++;
        next = Date.now() + 60000;
        refresh();
      }
    } else if (next) {
      session++;
      next = 0;
      close();
      board.hidden = true;
      messages = [];
      signature = "";
      copy.replaceChildren();
    }
  }
  new MutationObserver(sync).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });
  sync();
  setInterval(refresh, 60000);
  setInterval(() => {
    sync();
    if (
      !next ||
      Date.now() < next ||
      document.hidden ||
      !shell.getClientRects().length
    )
      return;
    next = Date.now() + 1200000;
    if (!opened) open();
  }, 1000);
})();
