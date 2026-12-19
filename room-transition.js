/* Jeel Tayibeen: cross-page door transition. The MP4s carry RGB on the left
   and a precomputed alpha mask on the right, preserving transparency on
   browsers without native transparent-video support. */
(() => {
  "use strict";
  const script = document.currentScript;
  const assetBase = new URL("room-transition/", script.src);
  const storageKey = "jt.roomDoor.destination.v1";
  const reducedMotion = window.matchMedia?.(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  const place = (url) => {
    const dest = new URL(url, location.href);
    if (dest.searchParams.has("room")) return dest.searchParams.get("room");
    if (/\/(v1|v2|index.php)?$/.test(dest.pathname)) return "rooms";
    return (
      dest.pathname
        .split("/")
        .filter(Boolean)
        .pop()
        ?.replace(/\.html$/i, "")
        .toLowerCase() || ""
    );
  };
  const normalized = (url) => {
    const u = new URL(url, location.href);
    return (
      u.origin +
      u.pathname.replace(/\/$/, "").replace(/\.html$/i, "") +
      u.search +
      u.hash
    );
  };
  const rooms = new Set(["tv", "karaoke", "magazine", "magazines", "games"]);
  const files = {
    close: new URL("door-close.mp4", assetBase).href,
    open: new URL("door-open.mp4", assetBase).href,
  };
  let busy = false,
    active = null,
    arriving = false;
  try {
    const p = JSON.parse(sessionStorage.getItem(storageKey) || "null");
    if (
      p &&
      normalized(p.target) === normalized(location.href) &&
      Date.now() - p.time < 45000
    ) {
      arriving = !reducedMotion;
      sessionStorage.removeItem(storageKey);
    }
  } catch (_) {}
  const style = document.createElement("style");
  style.textContent = `
    html.jt-door-arrival::before{content:"";position:fixed;inset:0;background:#000;z-index:2147483646;pointer-events:none}
    #jt-room-door{position:fixed!important;inset:0!important;z-index:2147483647!important;visibility:visible!important;display:block!important;overflow:hidden!important;isolation:isolate;pointer-events:auto;margin:0!important}
    #jt-room-door canvas{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;object-fit:cover!important;display:block!important;visibility:visible!important;pointer-events:none}
    #jt-room-door video{position:absolute!important;width:1px!important;height:1px!important;bottom:0!important;left:0!important;opacity:0!important;pointer-events:none!important}
  `;
  document.head.appendChild(style);
  if (arriving) document.documentElement.classList.add("jt-door-arrival");

  function makeRenderer(canvas) {
    let gl, tex;
    try {
      gl = canvas.getContext("webgl", {
        alpha: true,
        premultipliedAlpha: false,
        antialias: false,
        preserveDrawingBuffer: false,
      });
      if (gl) {
        const shader = (type, source) => {
          const sh = gl.createShader(type);
          gl.shaderSource(sh, source);
          gl.compileShader(sh);
          if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS))
            throw Error(gl.getShaderInfoLog(sh));
          return sh;
        };
        const vs = shader(
          gl.VERTEX_SHADER,
          `
          attribute vec2 pos;varying vec2 uv;
          void main(){uv=(pos+1.0)/2.0;gl_Position=vec4(pos,0.0,1.0);}
        `,
        );
        const fs = shader(
          gl.FRAGMENT_SHADER,
          `
          precision mediump float;varying vec2 uv;
          uniform sampler2D uVideo;uniform float texel;
          void main(){
            vec2 p=vec2(uv.x*(0.5-texel)+texel*0.5,uv.y);
            vec3 c=texture2D(uVideo,p).rgb;
            float a=texture2D(uVideo,p+vec2(0.5,0.0)).r;
            a=clamp((a-0.025)/0.95,0.0,1.0);
            gl_FragColor=vec4(c,a);
          }
        `,
        );
        const program = gl.createProgram();
        gl.attachShader(program, vs);
        gl.attachShader(program, fs);
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS))
          throw Error(gl.getProgramInfoLog(program));
        gl.useProgram(program);
        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(
          gl.ARRAY_BUFFER,
          new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
          gl.STATIC_DRAW,
        );
        const attr = gl.getAttribLocation(program, "pos");
        gl.enableVertexAttribArray(attr);
        gl.vertexAttribPointer(attr, 2, gl.FLOAT, false, 0, 0);
        tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.uniform1i(gl.getUniformLocation(program, "uVideo"), 0);
        const texel = gl.getUniformLocation(program, "texel");
        return {
          canvas,
          draw(video) {
            if (gl.isContextLost()) throw Error("WebGL context lost");
            gl.viewport(0, 0, canvas.width, canvas.height);
            gl.clearColor(0, 0, 0, 0);
            gl.clear(gl.COLOR_BUFFER_BIT);
            gl.uniform1f(texel, 1 / video.videoWidth);
            gl.texImage2D(
              gl.TEXTURE_2D,
              0,
              gl.RGBA,
              gl.RGBA,
              gl.UNSIGNED_BYTE,
              video,
            );
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
          },
          dispose() {
            try {
              gl.getExtension("WEBGL_lose_context")?.loseContext();
            } catch (_) {}
          },
        };
      }
    } catch (_) {
      // A canvas that already has a WebGL context cannot acquire a 2D context.
      const fresh = document.createElement("canvas");
      fresh.width = 640;
      fresh.height = 360;
      canvas.replaceWith(fresh);
      canvas = fresh;
    }
    canvas.width = 640;
    canvas.height = 360;
    const out = canvas.getContext("2d");
    const scratch = document.createElement("canvas");
    scratch.width = 1280;
    scratch.height = 360;
    const input = scratch.getContext("2d", { willReadFrequently: true });
    if (!out || !input) throw Error("Canvas renderer unavailable");
    const frame = out.createImageData(640, 360);
    return {
      canvas,
      draw(video) {
        input.drawImage(video, 0, 0, 1280, 360);
        const pixels = input.getImageData(0, 0, 1280, 360).data,
          d = frame.data;
        for (let y = 0; y < 360; y++)
          for (let x = 0; x < 640; x++) {
            const k = (y * 1280 + x) * 4,
              j = (y * 640 + x) * 4,
              m = k + 640 * 4;
            d[j] = pixels[k];
            d[j + 1] = pixels[k + 1];
            d[j + 2] = pixels[k + 2];
            d[j + 3] = Math.max(
              0,
              Math.min(255, ((pixels[m] - 6) * 255) / 243),
            );
          }
        out.putImageData(frame, 0, 0);
      },
      dispose() {},
    };
  }

  function playDoor(kind, { onReveal, onComplete } = {}) {
    const root = document.createElement("div");
    root.id = "jt-room-door";
    root.setAttribute("aria-hidden", "true");
    root.style.setProperty("visibility", "visible", "important");
    const canvas = document.createElement("canvas");
    canvas.width = 960;
    canvas.height = 540;
    const v = document.createElement("video");
    v.playsInline = true;
    v.setAttribute("playsinline", "");
    v.preload = "auto";
    v.src = files[kind];
    root.append(canvas, v);
    document.body.append(root);
    let renderer,
      ended = false,
      revealed = false,
      firstFrame = false,
      frameId = 0,
      timeout = 0;
    const opening = kind === "open";
    if (opening) root.style.background = "#000";
    function cleanup() {
      cancelAnimationFrame(frameId);
      clearTimeout(timeout);
      try {
        renderer?.dispose();
      } catch (_) {}
      try {
        v.pause();
        v.removeAttribute("src");
        v.load();
      } catch (_) {}
      root.remove();
    }
    function reveal() {
      if (revealed) return;
      revealed = true;
      root.style.background = "transparent";
      root.style.pointerEvents = "none";
      if (renderer?.canvas)
        renderer.canvas.style.setProperty("display", "none", "important");
      document.documentElement.classList.remove("jt-door-arrival");
      onReveal?.();
    }
    function complete() {
      if (ended) return;
      ended = true;
      cancelAnimationFrame(frameId);
      clearTimeout(timeout);
      if (opening) {
        reveal();
        cleanup();
      } else {
        // Keep an opaque black screen over the old page until navigation.
        root.style.background = "#000";
        if (renderer?.canvas)
          renderer.canvas.style.setProperty("display", "none", "important");
      }
      onComplete?.();
    }
    try {
      renderer = makeRenderer(canvas);
    } catch (_) {
      complete();
      return { stop: cleanup };
    }
    function frame() {
      if (ended) return;
      if (v.readyState >= 2 && v.videoWidth) {
        if (!revealed) {
          try {
            renderer.draw(v);
            if (!firstFrame) {
              firstFrame = true;
              if (opening) {
                root.style.background = "transparent";
                document.documentElement.classList.remove("jt-door-arrival");
              }
            }
          } catch (_) {
            complete();
            return;
          }
        }
        // The source is completely transparent from original t=3.84s.
        // Release the page as soon as the opening is visible, while audio finishes.
        if (opening && v.currentTime >= 1.2) reveal();
      }
      frameId = requestAnimationFrame(frame);
    }
    v.onended = complete;
    v.onerror = complete;
    timeout = setTimeout(complete, 6500);
    frameId = requestAnimationFrame(frame);
    // Call play immediately within the original click to preserve user activation.
    v.play().catch(() => {
      if (ended) return;
      // Some mobile browsers block audio on the incoming document.
      v.muted = true;
      v.play().catch(complete);
    });
    return {
      stop() {
        ended = true;
        cleanup();
      },
    };
  }

  function go(target) {
    if (busy) return;
    if (reducedMotion) {
      location.assign(target);
      return;
    }
    active?.stop();
    busy = true;
    function navigate() {
      try {
        sessionStorage.setItem(
          storageKey,
          JSON.stringify({ target, time: Date.now() }),
        );
      } catch (_) {}
      location.assign(target);
    }
    active = playDoor("close", { onComplete: navigate });
  }
  document.addEventListener(
    "click",
    (event) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.shiftKey
      )
        return;
      const a = event.target.closest?.("a[href]");
      if (
        !a ||
        a.hasAttribute("download") ||
        (a.target && a.target !== "_self")
      )
        return;
      const target = new URL(a.href, location.href);
      if (target.origin !== location.origin) return;
      const from = place(location.href),
        to = place(target.href);
      const roomLink =
        (from === "rooms" &&
          (rooms.has(to) || a.hasAttribute("data-room-transition"))) ||
        (to === "rooms" &&
          (rooms.has(from) || a.hasAttribute("data-room-transition")));
      if (!roomLink) return;
      event.preventDefault();
      go(target.href);
    },
    true,
  );

  function whenReady(callback) {
    const begin = Date.now();
    const poll = () => {
      const gate =
        document.getElementById("tv-auth-gate") ||
        document.getElementById("gate");
      if (
        !gate ||
        gate.hidden ||
        document.documentElement.classList.contains("tv-auth-ok") ||
        Date.now() - begin > 3500
      ) {
        callback();
        return;
      }
      setTimeout(poll, 50);
    };
    poll();
  }
  function boot() {
    if (arriving) {
      busy = true;
      whenReady(() => {
        active = playDoor("open", {
          onReveal: () => {
            busy = false;
          },
          onComplete: () => {
            busy = false;
            active = null;
          },
        });
      });
    }
    // Warm the static files without blocking the room's own loading.
    setTimeout(() => {
      for (const url of Object.values(files))
        fetch(url, { credentials: "same-origin", cache: "force-cache" }).catch(
          () => {},
        );
    }, 1500);
  }
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  else boot();
  // A browser history restoration must never leave the previous page covered.
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) {
      active?.stop();
      active = null;
      busy = false;
      document.documentElement.classList.remove("jt-door-arrival");
      document.getElementById("jt-room-door")?.remove();
    }
  });
})();
