/* NES CD room: plays only the cartridge data recovered from the supplied disc. */
(function () {
  "use strict";
  let serial = 0,
    raf = 0,
    engine = null,
    audio = null,
    proc = null,
    root = null,
    canvas = null,
    keys = new Set(),
    padState = new Set(),
    manifest = null,
    currentRom = null,
    selected = null,
    slotNo = null,
    muted = false,
    hidden = false,
    state = "menu";
  let audioL = new Float32Array(16384),
    audioR = new Float32Array(16384),
    rd = 0,
    wr = 0,
    count = 0,
    last = 0,
    acc = 0;
  const screen = () => document.getElementById("screen"),
    controls = () => document.getElementById("nes-controls"),
    pageControls = () => document.getElementById("nes-page-controls"),
    status = (msg) => (document.getElementById("status").textContent = msg);
  const K = {
    ArrowUp: "UP",
    ArrowDown: "DOWN",
    ArrowLeft: "LEFT",
    ArrowRight: "RIGHT",
    z: "B",
    x: "A",
    a: "B",
    s: "A",
    Enter: "START",
    Shift: "SELECT",
    " ": "START",
  };
  const buttons = () => window.jsnes.Controller;
  function press(k, down) {
    if (!engine) return;
    const c = buttons()["BUTTON_" + k];
    if (c === undefined) return;
    try {
      (down ? engine.buttonDown : engine.buttonUp).call(engine, 1, c);
    } catch (e) {}
  }
  function release() {
    for (const k of keys) press(k, false);
    for (const k of padState) press(k, false);
    keys.clear();
    padState.clear();
  }
  function stopEngine() {
    menuReady = false;
    photoSerial++;
    if (pageControls()) pageControls().hidden = true;
    release();
    engine = null;
    cancelAnimationFrame(raf);
    raf = 0;
    count = rd = wr = 0;
    last = acc = 0;
    if (proc) {
      try {
        proc.disconnect();
      } catch (e) {}
      proc = null;
    }
    if (audio) {
      audio.close().catch(() => {});
      audio = null;
    }
  }
  function stop() {
    serial++;
    stopEngine();
    selected = currentRom = null;
    state = "menu";
    if (controls()) controls().hidden = true;
    root = null;
  }
  function mk(tag, cls, txt) {
    let el = document.createElement(tag);
    if (cls) el.className = cls;
    if (txt !== undefined) el.textContent = txt;
    return el;
  }
  function btn(txt, func, cls = "") {
    let b = mk("button", cls, txt);
    b.type = "button";
    b.onclick = func;
    return b;
  }
  function createRoot() {
    root = mk("div", "nes-panel");
    root.dir = "ltr";
    screen().replaceChildren(root);
    return root;
  }
  let menuPage = 1,
    menuRow = 0,
    menuReady = false,
    menuButtons = [],
    menuShowPage = null,
    menuPreviousPads = null,
    photoSerial = 0;
  function menuCommand(command) {
    if (state !== "menu" || !root?.isConnected || !menuShowPage) return false;
    if (command === "UP" || command === "DOWN") {
      if (!menuReady) return false;
      root.classList.add("nes-key-choice");
      menuRow =
        (menuRow + (command === "UP" ? -1 : 1) + menuButtons.length) %
        menuButtons.length;
      highlightMenu();
      return true;
    }
    if (
      command === "LEFT" ||
      command === "RIGHT" ||
      command === "FIRST" ||
      command === "LAST"
    ) {
      const n = manifest.pages.length;
      menuPage =
        command === "FIRST"
          ? 1
          : command === "LAST"
            ? n
            : ((menuPage - 1 + (command === "LEFT" ? -1 : 1) + n) % n) + 1;
      menuShowPage();
      return true;
    }
    if (command === "ENTER" || command === "START" || command === "A") {
      if (!menuReady) return false;
      menuButtons[menuRow]?.click();
      return true;
    }
    if (/^[0-9]$/.test(command)) {
      if (!menuReady) return false;
      menuRow = command === "0" ? 9 : Number(command) - 1;
      menuButtons[menuRow]?.click();
      return true;
    }
    return false;
  }
  function highlightMenu() {
    for (let i = 0; i < menuButtons.length; i++) {
      const b = menuButtons[i],
        active = i === menuRow;
      b.classList.toggle("active", active);
      b.setAttribute("aria-current", active ? "true" : "false");
    }
  }
  const menuKeyMap = {
    ArrowUp: "UP",
    ArrowDown: "DOWN",
    ArrowLeft: "LEFT",
    ArrowRight: "RIGHT",
    PageUp: "LEFT",
    PageDown: "RIGHT",
    Home: "FIRST",
    End: "LAST",
    Enter: "ENTER",
    " ": "ENTER",
    Escape: "BACK",
    x: "A",
    s: "A",
  };
  function menuKey(k) {
    return (
      menuKeyMap[k] ||
      menuKeyMap[k.toLowerCase()] ||
      (/^[0-9]$/.test(k) ? k : null)
    );
  }
  function menuPadLoop() {
    if (state !== "menu" || !root?.isConnected) return;
    raf = requestAnimationFrame(menuPadLoop);
    const p = Array.from(navigator.getGamepads?.() || []).find(
        (x) => x?.connected,
      ),
      next = new Set();
    if (p) {
      const b = (i) => p.buttons[i]?.pressed,
        ax = p.axes[0] || 0,
        ay = p.axes[1] || 0;
      for (const [k, v] of Object.entries({
        UP: b(12) || ay < -0.5,
        DOWN: b(13) || ay > 0.5,
        LEFT: b(14) || ax < -0.5,
        RIGHT: b(15) || ax > 0.5,
        A: b(0),
        START: b(9),
        BACK: b(1),
      }))
        if (v) next.add(k);
    }
    if (menuPreviousPads !== null) {
      for (const k of next) {
        if (!menuPreviousPads.has(k)) {
          menuCommand(k);
          if (state !== "menu") break;
        }
      }
    }
    menuPreviousPads = next;
  }
  function drawMenu() {
    stopEngine();
    state = "menu";
    if (controls()) controls().hidden = true;
    createRoot();
    root.classList.add("nes-photo-menu");
    root.tabIndex = -1;
    const hitLayer = mk("div", "game-list");
    root.append(hitLayer);
    const nav = pageControls(),
      select = nav.querySelector("select"),
      counter = nav.querySelector(".nes-page-counter");
    nav.hidden = false;
    select.replaceChildren();
    for (const p of manifest.pages) {
      const o = mk(
        "option",
        "",
        String(p.page).padStart(2, "0") + " / " + manifest.pages.length,
      );
      o.value = p.page;
      select.append(o);
    }
    nav.querySelector("[data-page-prev]").onclick = () => {
      menuCommand("LEFT");
      root.focus({ preventScroll: true });
    };
    nav.querySelector("[data-page-next]").onclick = () => {
      menuCommand("RIGHT");
      root.focus({ preventScroll: true });
    };
    select.onchange = () => {
      menuPage = Number(select.value);
      menuShowPage();
      root.focus({ preventScroll: true });
    };
    const games = new Map(manifest.games.map((g) => [g.id, g]));
    menuShowPage = () => {
      const p = manifest.pages[menuPage - 1];
      if (!p) return;
      menuReady = false;
      menuButtons = [];
      hitLayer.replaceChildren();
      root.classList.remove("nes-key-choice");
      select.value = String(menuPage);
      counter.textContent =
        "PAGE " +
        String(menuPage).padStart(2, "0") +
        " / " +
        manifest.pages.length;

      for (const [i, entry] of p.entries.entries()) {
        const game = games.get(entry.game);
        const button = btn(
          entry.slot.slice(1) + "  " + entry.label,
          () => {
            menuRow = i;
            play(game, entry.slot);
          },
          "game-row",
        );
        button.dataset.slot = entry.slot;
        button.addEventListener("pointerenter", () => {
          menuRow = i;
          highlightMenu();
        });
        button.addEventListener("focus", () => {
          menuRow = i;
          highlightMenu();
        });
        menuButtons.push(button);
        hitLayer.append(button);
      }
      menuRow = Math.min(menuRow, menuButtons.length - 1);
      highlightMenu();
      menuReady = true;
      status("NES · " + menuPage + " / " + manifest.pages.length);
    };
    menuShowPage();
    menuPreviousPads = null;
    raf = requestAnimationFrame(menuPadLoop);
  }
  async function open() {
    const n = ++serial;
    stopEngine();
    state = "loading";
    if (controls()) controls().hidden = true;
    createRoot();
    root.append(mk("div", "nes-loading", "Loading NES disc…"));
    try {
      if (!manifest) {
        const response = await fetch(discAsset("nes", "games.json") + "?v=12");
        if (!response.ok) throw Error("Game list: HTTP " + response.status);
        manifest = await response.json();
      }
      if (n !== serial) return;
      drawMenu();
    } catch (e) {
      if (n !== serial) return;
      root.replaceChildren(
        mk("div", "nes-loading", "Unable to load disc: " + e.message),
        btn("Retry", open),
      );
    }
  }
  function makeAudio() {
    try {
      const A = window.AudioContext || window.webkitAudioContext;
      if (!A) return 48000;
      audio = new A({ latencyHint: "interactive" });
      proc = audio.createScriptProcessor(1024, 0, 2);
      proc.onaudioprocess = (e) => {
        const l = e.outputBuffer.getChannelData(0),
          r = e.outputBuffer.getChannelData(1);
        for (let i = 0; i < l.length; i++) {
          if (count) {
            l[i] = muted ? 0 : audioL[rd];
            r[i] = muted ? 0 : audioR[rd];
            rd = (rd + 1) % audioL.length;
            count--;
          } else l[i] = r[i] = 0;
        }
      };
      proc.connect(audio.destination);
      audio.resume().catch(() => {});
      return audio.sampleRate;
    } catch (e) {
      return 48000;
    }
  }
  function sound(l, r) {
    if (!audio) return;
    audioL[wr] = l;
    audioR[wr] = r;
    wr = (wr + 1) % audioL.length;
    if (count === audioL.length) rd = (rd + 1) % audioL.length;
    else count++;
  }
  function gamepad() {
    let pads = navigator.getGamepads?.();
    if (!pads) return;
    let p = Array.from(pads).find((x) => x && x.connected);
    let next = new Set();
    if (p) {
      const b = (i) => p.buttons[i]?.pressed;
      const ax = p.axes[0] || 0,
        ay = p.axes[1] || 0;
      for (const [k, v] of Object.entries({
        UP: b(12) || ay < -0.4,
        DOWN: b(13) || ay > 0.4,
        LEFT: b(14) || ax < -0.4,
        RIGHT: b(15) || ax > 0.4,
        A: b(0) || b(3),
        B: b(1) || b(2),
        START: b(9),
        SELECT: b(8),
      }))
        if (v) next.add(k);
    }
    for (const k of padState) if (!next.has(k) && !keys.has(k)) press(k, false);
    for (const k of next) if (!padState.has(k)) press(k, true);
    padState = next;
  }
  function crash(e) {
    stopEngine();
    state = "error";
    root.replaceChildren(
      mk(
        "div",
        "nes-error",
        "This disc variant could not run in the NES emulator.",
      ),
      mk("small", "", String(e.message || e)),
      btn("Game list", open),
    );
    status("NES — Compatibility error · " + selected?.title);
  }
  function loop(t) {
    if (!engine || state !== "game") return;
    raf = requestAnimationFrame(loop);
    if (document.hidden) {
      last = t;
      acc = 0;
      return;
    }
    if (!last) last = t;
    acc += Math.min(80, t - last);
    last = t;
    gamepad();
    try {
      let frames = 0;
      while (acc >= 1000 / 60.0988 && frames < 4) {
        engine.frame();
        acc -= 1000 / 60.0988;
        frames++;
      }
    } catch (e) {
      crash(e);
    }
  }
  function selectRom(g, slot) {
    selected = g;
    slotNo = slot;
  }
  function runRom(rom, mirror, mapper) {
    stopEngine();
    state = "game";
    createRoot();
    root.classList.add("nes-playing");
    canvas = mk("canvas", "nes-canvas");
    canvas.width = 256;
    canvas.height = 240;
    canvas.tabIndex = 0;
    canvas.setAttribute("aria-label", "NES game display");
    root.append(canvas);
    const ctx = canvas.getContext("2d", { alpha: false }),
      img = ctx.createImageData(256, 240),
      pix = new Uint32Array(img.data.buffer),
      rate = makeAudio();
    try {
      if (!window.jsnes?.NES) throw Error("NES emulator failed to load");
      engine = new jsnes.NES({
        onFrame: (frame) => {
          for (let i = 0; i < pix.length; i++) pix[i] = 0xff000000 | frame[i];
          ctx.putImageData(img, 0, 0);
        },
        onAudioSample: sound,
        sampleRate: rate,
      });
      const b = new Uint8Array(rom.slice(0));
      if (mirror !== undefined) b[6] = (b[6] & 254) | mirror;
      if (mapper !== undefined) {
        b[6] = (b[6] & 15) | ((mapper & 15) << 4);
        b[7] = (b[7] & 15) | (mapper & 240);
      }
      engine.loadROM(b);
      raf = requestAnimationFrame(loop);
      canvas.focus({ preventScroll: true });
      status("NES · " + slotNo + " — " + selected.title);
      controls().hidden = false;
      // Zapper supported for original light-gun games.
      canvas.addEventListener("pointerdown", (e) => {
        if (!engine) return;
        const r = canvas.getBoundingClientRect();
        engine.zapperMove?.(
          Math.floor(((e.clientX - r.left) * 256) / r.width),
          Math.floor(((e.clientY - r.top) * 240) / r.height),
        );
        engine.zapperFireDown?.();
        canvas.setPointerCapture?.(e.pointerId);
      });
      for (const e of ["pointerup", "pointercancel"])
        canvas.addEventListener(e, () => engine?.zapperFireUp?.());
    } catch (e) {
      crash(e);
    }
  }
  let selectedMirror, selectedMapper;
  async function play(g, slot) {
    const n = ++serial;
    stopEngine();
    state = "loading";
    if (controls()) controls().hidden = true;
    selectRom(g, slot);
    if (/^G\d{3}$/.test(slot)) {
      const i = Number(slot.slice(1)) - 1;
      menuPage = Math.floor(i / 10) + 1;
      menuRow = i % 10;
    }
    selectedMirror = g.mirror === "v" ? 1 : 0;
    selectedMapper = g.mapper;
    createRoot();
    root.append(mk("div", "nes-loading", "Loading " + g.title + "…"));
    try {
      const response = await fetch(discAsset("nes", "roms/" + g.id + ".nes"));
      if (!response.ok) throw Error("ROM: HTTP " + response.status);
      const b = await response.arrayBuffer();
      if (n !== serial) return;
      currentRom = b;
      runRom(b, selectedMirror, selectedMapper);
    } catch (e) {
      if (n === serial) crash(e);
    }
  }
  function reset() {
    if (currentRom) runRom(currentRom, selectedMirror, selectedMapper);
  }
  function alt() {
    if (!currentRom) return;
    selectedMirror = 1 - selectedMirror;
    reset();
  }
  function map() {
    if (!currentRom) return;
    const choices = [0, 1, 2, 3, 4, 7, 11, 34, 66, 71, 79, 94, 180];
    const ans = prompt(
      "NES mapper (advanced compatibility test)",
      selectedMapper,
    );
    if (ans === null) return;
    const m = Number(ans);
    if (choices.includes(m)) {
      selectedMapper = m;
      reset();
    }
  }
  function key(e, down) {
    if (state !== "game" || !engine) return;
    const k = K[e.key] || K[e.key.toLowerCase()];
    if (!k) return;
    e.preventDefault();
    if (down) {
      if (!keys.has(k)) {
        keys.add(k);
        press(k, true);
      }
    } else {
      keys.delete(k);
      if (!padState.has(k)) press(k, false);
    }
  }
  document.addEventListener("keydown", (e) => {
    if (
      e.key === "Escape" &&
      state === "game" &&
      root?.isConnected &&
      !document.fullscreenElement
    ) {
      e.preventDefault();
      open();
      return;
    }
    if (
      state === "menu" &&
      root?.isConnected &&
      root.classList.contains("nes-photo-menu")
    ) {
      if (e.target.tagName === "SELECT" || e.target.tagName === "INPUT") return;
      const cmd = menuKey(e.key);
      if (cmd) {
        e.preventDefault();
        if (!e.repeat || ["UP", "DOWN", "LEFT", "RIGHT"].includes(cmd))
          menuCommand(cmd);
        return;
      }
    }
    key(e, true);
  });
  document.addEventListener("keyup", (e) => key(e, false));
  window.addEventListener("blur", release);
  document.addEventListener("visibilitychange", () => {
    release();
    count = rd = wr = 0;
    if (audio) {
      if (document.hidden) audio.suspend().catch(() => {});
      else audio.resume().catch(() => {});
    }
  });
  function init() {
    const c = controls();
    if (!c) return;
    c.hidden = true;
    for (const b of c.querySelectorAll("[data-nes]")) {
      const k = b.dataset.nes;
      const clear = (e) => {
        e.preventDefault();
        keys.delete(k);
        if (!padState.has(k)) press(k, false);
      };
      b.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        b.setPointerCapture?.(e.pointerId);
        keys.add(k);
        press(k, true);
        audio?.resume().catch(() => {});
      });
      b.addEventListener("pointerup", clear);
      b.addEventListener("pointercancel", clear);
      b.addEventListener("lostpointercapture", clear);
      b.addEventListener("contextmenu", (e) => e.preventDefault());
    }
  }
  window.NESRoom = {
    open,
    stop,
    reset,
    alt,
    map,
    menu: open,
    init,
    mute() {
      muted = !muted;
      document.getElementById("nes-mute").textContent = muted
        ? "إلغاء الكتم"
        : "كتم الصوت";
    },
    remote(k) {
      if (typeof k !== "string") return;
      if (
        state === "menu" &&
        root?.isConnected &&
        root.classList.contains("nes-photo-menu")
      ) {
        const cmd = menuKey(k);
        if (cmd) menuCommand(cmd);
        return;
      }
      const b = K[k] || K[k.toLowerCase()];
      if (b) {
        press(b, true);
        setTimeout(() => press(b, false), 120);
      }
    },
  };
})();
