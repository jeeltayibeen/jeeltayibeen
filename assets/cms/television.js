let playbackAllowed = false;
// The PHP controller creates a playback session before rendering this page.
// Signed video and preview URLs are issued by the local schedule API.
function authorizedMediaUrl(raw) {
  return raw;
}
function startOriginalTV() {
  (function () {
    "use strict";

    const MEDIA_BASE_URL = JT_MEDIA + "";
    // Video playback uses the session-bound local API.
    const LOCAL_MEDIA_MODE = false;

    function resolveMediaUrl(relativePath) {
      const cleanPath = String(relativePath || "").replace(/^\.\//, "");
      if (LOCAL_MEDIA_MODE) return `./${cleanPath}`;
      if (!MEDIA_BASE_URL) return `./${cleanPath}`;
      return `${MEDIA_BASE_URL.replace(/\/+$/, "")}/${cleanPath}`;
    }

    const CHANNELS = {
      spacetoon: { key: "spacetoon", label: "SPACETOON", folder: "spacetoon" },
      ajial: { key: "ajial", label: "أجيال", folder: "ajial" },
      jatfal: { key: "jatfal", label: "الجزيرة للأطفال", folder: "jatfal" },
      mbc3: { key: "mbc3", label: "MBC3", folder: "mbc3" },
      arteenz: { key: "arteenz", label: "ARTeeNZ", folder: "Arteenz" },
      spacepower: {
        key: "spacepower",
        label: "SPACEPOWER",
        folder: "spacepower/2011",
      },
      spacepower2011: {
        key: "spacepower2011",
        label: "سبيس باور — بث 2011",
        folder: "spacepower/2011",
      },
      spacepower2008: {
        key: "spacepower2008",
        label: "سبيس باور — بث 2010",
        folder: "Spacepower/2010",
      },
      spacepowertest: {
        key: "spacepowertest",
        label: "سبيس باور — البث التجريبي",
        folder: "spacepower/test",
      },
    };

    for (const [key, value] of Object.entries(localChannels)) {
      CHANNELS[key].label = value.label;
    }
    const KSA_OFFSET_MS = 3 * 60 * 60 * 1000;
    const BROADCAST_RESET_HOUR_KSA = 6 + 40 / 60;
    const STORAGE_KEY = "telfaz_tayebeen_ksa_broadcast_v1";

    function createChannelRuntime(channelKey) {
      return {
        key: channelKey,
        currentIndex: 1,
        isPlaying: false,
        isVideoHidden: false,
        activeDeck: "a",
        preloadedNextIndex: null,
        heldPreviewPhoto: null,
        lastPlayedMatchedIndex: 0,
        pendingResumeTime: null,
        clipDurations: null,
        clipSources: null,
        clipCount: 0,
        schedulePromise: null,
        playlistVideos: null,
        playlistPromise: null,
        playlistSignature: null,
        lastPlaylistFetchAt: 0,
        durationPromise: null,
        lastDurationAttemptAt: 0,
        subFolderTxtCache: {},
        deckA: document.getElementById(`ch-${channelKey}-a`),
        deckB: document.getElementById(`ch-${channelKey}-b`),
      };
    }

    const channelRuntimes = {
      spacetoon: createChannelRuntime("spacetoon"),
      ajial: createChannelRuntime("ajial"),
      jatfal: createChannelRuntime("jatfal"),
      mbc3: createChannelRuntime("mbc3"),
      arteenz: createChannelRuntime("arteenz"),
      spacepower: createChannelRuntime("spacepower"),
      spacepower2011: createChannelRuntime("spacepower2011"),
      spacepower2008: createChannelRuntime("spacepower2008"),
      spacepowertest: createChannelRuntime("spacepowertest"),
    };

    const state = {
      powerOn: false,
      activeChannel: null,
      selectedChannel: null,
      volume: 0.75,
      currentBroadcastDayKey: null,
    };

    const videoHiddenMask = document.getElementById("video-hidden-mask");

    // ---- Static (static.mp4) shown whenever no channel video is on screen ----
    const staticVideo = document.getElementById("ch-static");
    const staticCanvas = document.getElementById("ch-static-canvas");
    let userHasInteracted = false;
    let staticWanted = false;
    const staticMuteStorageKey = "jeel-taybeen-static-muted";
    let staticMuted = false;
    try {
      staticMuted =
        window.localStorage.getItem(staticMuteStorageKey) === "true";
    } catch (error) {}

    // Built-in TV snow, used only when static.mp4 cannot be loaded anywhere.
    const staticCtx = staticCanvas ? staticCanvas.getContext("2d") : null;
    let staticCanvasTimer = null;
    function drawStaticSnow() {
      if (!staticCtx) return;
      const w = staticCanvas.width,
        h = staticCanvas.height;
      const img = staticCtx.createImageData(w, h);
      const d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        const v = Math.random() * 255;
        d[i] = v;
        d[i + 1] = v;
        d[i + 2] = v;
        d[i + 3] = 255;
      }
      staticCtx.putImageData(img, 0, 0);
      // Occasional bright horizontal tear, like a weak analog signal.
      if (Math.random() < 0.35) {
        staticCtx.fillStyle = "rgba(255, 255, 255, 0.16)";
        staticCtx.fillRect(0, Math.random() * h, w, 2 + Math.random() * 10);
      }
    }

    // Synthesized CRT static hiss (white noise), only used with the built-in snow.
    let staticNoiseSource = null;
    let staticNoiseGain = null;
    function staticNoiseLevel() {
      return state.powerOn && !staticMuted
        ? Math.max(0, Math.min(1, state.volume)) * 0.22
        : 0;
    }
    function startStaticNoise() {
      try {
        const AudioContextClass =
          window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return;
        if (!audioCtx) audioCtx = new AudioContextClass();
        if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
        if (staticNoiseSource) return;
        const length = audioCtx.sampleRate * 2;
        const buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
        const source = audioCtx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        const highpass = audioCtx.createBiquadFilter();
        highpass.type = "highpass";
        highpass.frequency.value = 500;
        const gain = audioCtx.createGain();
        gain.gain.value = staticMuted ? 0 : 0.0001;
        source.connect(highpass);
        highpass.connect(gain);
        gain.connect(audioCtx.destination);
        source.start();
        gain.gain.setTargetAtTime(
          staticNoiseLevel(),
          audioCtx.currentTime,
          0.02,
        );
        staticNoiseSource = source;
        staticNoiseGain = gain;
      } catch (err) {}
    }
    function stopStaticNoise() {
      if (!staticNoiseSource) return;
      const source = staticNoiseSource;
      const gain = staticNoiseGain;
      staticNoiseSource = null;
      staticNoiseGain = null;
      try {
        gain.gain.setTargetAtTime(0.0001, audioCtx.currentTime, 0.015);
        source.stop(audioCtx.currentTime + 0.12);
      } catch (err) {}
    }
    function startStaticCanvas() {
      if (!staticCanvas || staticCanvasTimer) return;
      staticCanvas.classList.remove("hidden");
      drawStaticSnow();
      staticCanvasTimer = setInterval(drawStaticSnow, 70);
      startStaticNoise();
    }
    function stopStaticCanvas() {
      if (staticCanvasTimer) {
        clearInterval(staticCanvasTimer);
        staticCanvasTimer = null;
      }
      if (staticCanvas) staticCanvas.classList.add("hidden");
      stopStaticNoise();
    }

    // Try the website folder first, then the media worker (root, then inside
    // each channel folder). The first one that loads wins.
    const STATIC_SOURCES = Array.from(
      new Set([
        "./static.mp4",
        resolveMediaUrl("static.mp4"),
        ...Object.keys(CHANNELS).map((k) =>
          resolveMediaUrl(`${CHANNELS[k].folder}/static.mp4`),
        ),
      ]),
    );
    let staticSourceIndex = 0;

    function loadStaticSource() {
      if (!staticVideo) return;
      staticVideo.src = authorizedMediaUrl(STATIC_SOURCES[staticSourceIndex]);
      staticVideo.load();
    }

    function syncStaticAudio() {
      if (staticVideo) {
        staticVideo.volume = Math.max(0, Math.min(1, state.volume)) * 0.6;
        // Browsers block sound until the visitor has clicked/pressed something.
        staticVideo.muted = staticMuted || !userHasInteracted || !state.powerOn;
      }
      if (staticNoiseGain && audioCtx) {
        staticNoiseGain.gain.setTargetAtTime(
          staticNoiseLevel(),
          audioCtx.currentTime,
          0.02,
        );
      }
    }

    function showStatic() {
      staticWanted = true;
      if (staticVideo && staticVideo.dataset.failed !== "true") {
        stopStaticCanvas();
        staticVideo.classList.remove("hidden");
        syncStaticAudio();
        const p = staticVideo.play();
        if (p && typeof p.catch === "function") p.catch(() => {});
        return;
      }
      startStaticCanvas();
    }

    function hideStatic() {
      staticWanted = false;
      stopStaticCanvas();
      if (!staticVideo) return;
      staticVideo.classList.add("hidden");
      try {
        staticVideo.pause();
      } catch (err) {}
    }

    if (staticVideo) {
      staticVideo.addEventListener("error", () => {
        console.warn(
          "static.mp4 failed to load from:",
          staticVideo.currentSrc || staticVideo.src,
        );
        if (staticSourceIndex < STATIC_SOURCES.length - 1) {
          staticSourceIndex += 1;
          loadStaticSource();
          if (staticWanted) staticVideo.play().catch(() => {});
          return;
        }
        staticVideo.dataset.failed = "true";
        staticVideo.classList.add("hidden");
        console.warn(
          "static.mp4 was not found anywhere, using built-in snow. Tried:",
          STATIC_SOURCES.join(", "),
        );
        if (staticWanted) startStaticCanvas();
      });
      staticVideo.addEventListener("loadeddata", () => {
        console.info("static.mp4 loaded from:", staticVideo.currentSrc);
      });
      loadStaticSource();
    }

    ["pointerdown", "keydown"].forEach((evt) => {
      window.addEventListener(
        evt,
        () => {
          if (userHasInteracted) return;
          userHasInteracted = true;
          syncStaticAudio();
        },
        { passive: true },
      );
    });
    const tvTuningOverlay = document.getElementById("tv-tuning-overlay");
    const osdOverlay = document.getElementById("osd-overlay");
    const osdLabel = document.getElementById("osd-label");
    const osdMeter = document.getElementById("osd-meter");
    const screenMessage = document.getElementById("screen-message");
    const screenMessageText = document.getElementById("screen-message-text");
    const statusReadout = document.getElementById("status-readout");
    const nextSection = document.getElementById("next-section");
    const nextPreviewImg = document.getElementById("next-preview-img");

    let osdTimeoutId = null;
    let messageTimeoutId = null;
    let audioCtx = null;
    // Programme audio: downmix programme audio to mono and duplicate to both speakers.
    // Keep the original media element volume/mute and all playback logic.
    const monoDeckSources = new WeakMap();
    function enableDualMonoAudio() {
      const AudioContextClass =
        window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      try {
        if (!audioCtx) audioCtx = new AudioContextClass();
        if (audioCtx.state !== "running") audioCtx.resume().catch(() => {});
        for (const rt of Object.values(channelRuntimes)) {
          for (const deck of [rt.deckA, rt.deckB]) {
            if (!deck || monoDeckSources.has(deck)) continue;
            try {
              const mono = audioCtx.createGain();
              mono.channelCount = 1;
              mono.channelCountMode = "explicit";
              mono.channelInterpretation = "speakers";
              // Let the audio destination perform its standard mono-to-speaker upmix.
              mono.connect(audioCtx.destination);
              const source = audioCtx.createMediaElementSource(deck);
              source.connect(mono);
              monoDeckSources.set(deck, { source, mono });
              setDeckVolume(deck, deck.muted ? 0 : state.volume);
            } catch (err) {
              console.warn("Dual-mono setup failed for", deck.id, err);
            }
          }
        }
      } catch (err) {
        console.warn("Dual-mono audio unavailable", err);
      }
    }
    for (const event of ["pointerdown", "click", "keydown"]) {
      window.addEventListener(event, enableDualMonoAudio, {
        capture: true,
        passive: true,
      });
    }
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && audioCtx && audioCtx.state !== "running") {
        audioCtx.resume().catch(() => {});
      }
    });

    function getRuntime(channelKey = state.activeChannel) {
      return channelKey ? channelRuntimes[channelKey] || null : null;
    }

    function getActiveVideo(rt = getRuntime()) {
      if (!rt) return null;
      return rt.activeDeck === "a" ? rt.deckA : rt.deckB;
    }

    function getStandbyVideo(rt = getRuntime()) {
      if (!rt) return null;
      return rt.activeDeck === "a" ? rt.deckB : rt.deckA;
    }

    function getKsaTimeInfo(nowMs = Date.now()) {
      const ksaDate = new Date(nowMs + KSA_OFFSET_MS);
      const hours = ksaDate.getUTCHours();
      const minutes = ksaDate.getUTCMinutes();
      const seconds = ksaDate.getUTCSeconds();

      const shiftedBroadcastDate = new Date(
        nowMs + KSA_OFFSET_MS - BROADCAST_RESET_HOUR_KSA * 3600 * 1000,
      );
      const bYear = shiftedBroadcastDate.getUTCFullYear();
      const bMonth = String(shiftedBroadcastDate.getUTCMonth() + 1).padStart(
        2,
        "0",
      );
      const bDay = String(shiftedBroadcastDate.getUTCDate()).padStart(2, "0");

      const clockStr = `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
      return {
        clockStr,
        broadcastDayKey: `${bYear}-${bMonth}-${bDay}`,
      };
    }

    function saveBroadcastState() {
      try {
        const { broadcastDayKey } = getKsaTimeInfo();
        const channelsPayload = {};

        Object.keys(channelRuntimes).forEach((key) => {
          const rt = channelRuntimes[key];
          const activeVid = getActiveVideo(rt);
          const currentTime =
            activeVid && Number.isFinite(activeVid.currentTime)
              ? activeVid.currentTime
              : rt.pendingResumeTime || 0;

          channelsPayload[key] = {
            currentIndex: rt.currentIndex || 1,
            currentTime: Math.max(0, Number(currentTime.toFixed(2))),
            lastPlayedMatchedIndex: rt.lastPlayedMatchedIndex || 0,
          };
        });

        const payload = {
          broadcastDayKey,
          activeChannel: state.activeChannel,
          savedAt: Date.now(),
          channels: channelsPayload,
        };

        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      } catch (err) {}
    }

    function restoreBroadcastState() {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object") return null;

        const { broadcastDayKey } = getKsaTimeInfo();
        if (parsed.broadcastDayKey !== broadcastDayKey) {
          window.localStorage.removeItem(STORAGE_KEY);
          return null;
        }

        if (parsed.channels && typeof parsed.channels === "object") {
          Object.keys(channelRuntimes).forEach((key) => {
            const savedCh = parsed.channels[key];
            const rt = channelRuntimes[key];
            if (savedCh && rt) {
              const savedIndex = Number(savedCh.currentIndex);
              rt.currentIndex =
                Number.isFinite(savedIndex) && savedIndex >= 1
                  ? Math.floor(savedIndex)
                  : 1;

              const savedTime = Number(savedCh.currentTime);
              rt.pendingResumeTime =
                Number.isFinite(savedTime) && savedTime > 0 ? savedTime : null;

              const savedMatched = Number(savedCh.lastPlayedMatchedIndex);
              rt.lastPlayedMatchedIndex =
                Number.isFinite(savedMatched) && savedMatched >= 0
                  ? Math.floor(savedMatched)
                  : 0;
            }
          });
        }

        return parsed;
      } catch (err) {
        return null;
      }
    }

    function applyPendingResumeSeek(deckEl, rt) {
      if (
        !deckEl ||
        !rt ||
        rt.pendingResumeTime === null ||
        rt.pendingResumeTime === undefined
      ) {
        return;
      }
      const target = Number(rt.pendingResumeTime);
      if (!Number.isFinite(target) || target <= 0) {
        rt.pendingResumeTime = null;
        return;
      }

      if (Number.isFinite(deckEl.duration) && deckEl.duration > 0) {
        rt.pendingResumeTime = null;
        deckEl.currentTime = Math.min(
          target,
          Math.max(0, deckEl.duration - 0.5),
        );
      }
    }

    function playTactileClick(freq = 520, duration = 0.035) {
      try {
        if (!state.powerOn) return;
        const AudioContextClass =
          window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return;
        if (!audioCtx) {
          audioCtx = new AudioContextClass();
        }
        if (audioCtx.state === "suspended") {
          audioCtx.resume().catch(() => {});
        }
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
        gain.gain.setValueAtTime(0.03, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(
          0.0001,
          audioCtx.currentTime + duration,
        );
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + duration);
      } catch (err) {}
    }

    // ---- CRT power on / off sounds (synthesized with Web Audio) ----
    let crtNoiseBuffer = null;
    function getCrtNoiseBuffer() {
      if (crtNoiseBuffer && crtNoiseBuffer.sampleRate === audioCtx.sampleRate)
        return crtNoiseBuffer;
      const length = Math.floor(audioCtx.sampleRate * 2);
      const buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
      crtNoiseBuffer = buffer;
      return buffer;
    }

    function playPowerSound(turningOn) {
      try {
        const AudioContextClass =
          window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return;
        if (!audioCtx) audioCtx = new AudioContextClass();
        if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});

        const t = audioCtx.currentTime + 0.02;
        const comp = audioCtx.createDynamicsCompressor();
        const master = audioCtx.createGain();
        master.gain.value =
          0.55 + Math.max(0, Math.min(1, state.volume)) * 0.45;
        master.connect(comp);
        comp.connect(audioCtx.destination);

        // Gain envelope: ramp up, hold, ramp down (stays audible, unlike a fast decay).
        const env = (param, start, attack, hold, release, peak) => {
          param.setValueAtTime(0.0001, t + start);
          param.linearRampToValueAtTime(peak, t + start + attack);
          param.setValueAtTime(peak, t + start + attack + hold);
          param.linearRampToValueAtTime(
            0.0001,
            t + start + attack + hold + release,
          );
          return start + attack + hold + release;
        };

        // Pitched tone sweeping f0 -> f1 across its life. Optional lowpass keeps harsh buzz in check.
        const tone = (
          type,
          f0,
          f1,
          start,
          attack,
          hold,
          release,
          peak,
          lowpass,
        ) => {
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.type = type;
          const total = attack + hold + release;
          osc.frequency.setValueAtTime(f0, t + start);
          osc.frequency.exponentialRampToValueAtTime(f1, t + start + total);
          const endAt = env(gain.gain, start, attack, hold, release, peak);
          if (lowpass) {
            const f = audioCtx.createBiquadFilter();
            f.type = "lowpass";
            f.frequency.value = lowpass;
            osc.connect(f);
            f.connect(gain);
          } else {
            osc.connect(gain);
          }
          gain.connect(master);
          osc.start(t + start);
          osc.stop(t + endAt + 0.05);
        };

        // Filtered noise burst (hiss, whoosh, or a single crackle).
        const noise = (
          filterType,
          freq,
          q,
          start,
          attack,
          hold,
          release,
          peak,
        ) => {
          const src = audioCtx.createBufferSource();
          src.buffer = getCrtNoiseBuffer();
          const filter = audioCtx.createBiquadFilter();
          filter.type = filterType;
          filter.frequency.value = freq;
          filter.Q.value = q;
          const gain = audioCtx.createGain();
          const endAt = env(gain.gain, start, attack, hold, release, peak);
          src.connect(filter);
          filter.connect(gain);
          gain.connect(master);
          src.start(t + start, Math.random() * 1.5);
          src.stop(t + endAt + 0.05);
        };

        const pop = (start, peak) =>
          noise("highpass", 1500, 0.7, start, 0.002, 0.008, 0.02, peak);

        if (turningOn) {
          // Degauss "thunk": a punchy triangle thud with audible harmonics.
          tone("triangle", 190, 60, 0, 0.004, 0.05, 0.22, 0.9, 900);
          // Degauss hum that wobbles and rings out (sawtooth so small speakers can hear it).
          const hum = audioCtx.createOscillator();
          const humLowpass = audioCtx.createBiquadFilter();
          const wobble = audioCtx.createGain();
          const humEnv = audioCtx.createGain();
          const lfo = audioCtx.createOscillator();
          const lfoDepth = audioCtx.createGain();
          hum.type = "sawtooth";
          hum.frequency.value = 60;
          humLowpass.type = "lowpass";
          humLowpass.frequency.value = 700;
          wobble.gain.value = 0.5;
          lfoDepth.gain.value = 0.5;
          lfo.frequency.setValueAtTime(11, t);
          lfo.frequency.linearRampToValueAtTime(3, t + 1.1);
          lfo.connect(lfoDepth);
          lfoDepth.connect(wobble.gain);
          hum.connect(humLowpass);
          humLowpass.connect(wobble);
          wobble.connect(humEnv);
          humEnv.connect(master);
          const humEnd = env(humEnv.gain, 0.02, 0.03, 0.35, 0.8, 0.5);
          hum.start(t + 0.02);
          lfo.start(t + 0.02);
          hum.stop(t + humEnd + 0.05);
          lfo.stop(t + humEnd + 0.05);
          // High-voltage whine climbing as the tube charges (plus an octave for presence).
          tone("sine", 900, 6500, 0.05, 0.6, 0.6, 0.35, 0.16);
          tone("sine", 1800, 13000, 0.05, 0.6, 0.6, 0.35, 0.04);
          // Static swelling in, with crackles on top.
          noise("bandpass", 3000, 0.5, 0.0, 0.12, 0.9, 0.5, 0.4);
          for (let i = 0; i < 10; i++) {
            pop(0.05 + Math.random() * 1.1, 0.35 + Math.random() * 0.35);
          }
        } else {
          // Whine collapsing and the heavy "thwump" of the beam dying.
          tone("sine", 7000, 200, 0, 0.005, 0.1, 0.3, 0.2);
          tone("triangle", 150, 40, 0, 0.004, 0.08, 0.3, 0.95, 900);
          // Quick "pfft" of static, a fading hiss, and the final discharge pops.
          noise("highpass", 2000, 0.7, 0.0, 0.004, 0.08, 0.14, 0.55);
          noise("bandpass", 4200, 0.5, 0.05, 0.03, 0.2, 0.4, 0.22);
          pop(0.36, 0.7);
          pop(0.43, 0.35);
        }
      } catch (error) {}
    }

    function pulseButton(el) {
      if (!el) return;
      el.classList.remove("is-pressed");
      void el.offsetWidth;
      el.classList.add("is-pressed");
      setTimeout(() => el.classList.remove("is-pressed"), 140);
    }

    function setDeckVolume(deck, level) {
      if (!deck) return;
      const v = Math.max(0, Math.min(2, Number(level) || 0));
      const graph = monoDeckSources.get(deck);
      if (graph) {
        deck.volume = 1;
        graph.mono.gain.setTargetAtTime(v, audioCtx.currentTime, 0.025);
      } else deck.volume = Math.min(1, v);
    }
    function applyVolumeToDecks() {
      const clamped = Math.max(0, Math.min(2, state.volume));
      state.volume = clamped;

      Object.keys(channelRuntimes).forEach((key) => {
        const rt = channelRuntimes[key];
        const isCurrent = state.powerOn && state.activeChannel === key;
        const isAudioSilenced = isCurrent && rt.isVideoHidden;
        const targetVol = isCurrent && !isAudioSilenced ? clamped : 0;
        const shouldMute = !isCurrent || isAudioSilenced;

        if (rt.deckA) {
          setDeckVolume(rt.deckA, targetVol);
          rt.deckA.muted = shouldMute;
        }
        if (rt.deckB) {
          setDeckVolume(rt.deckB, targetVol);
          rt.deckB.muted = shouldMute;
        }
      });
      syncStaticAudio();
    }

    function syncVisibleChannelDecks() {
      Object.keys(channelRuntimes).forEach((key) => {
        const rt = channelRuntimes[key];
        const isCurrent = state.powerOn && state.activeChannel === key;
        const activeDeck = getActiveVideo(rt);
        const standbyDeck = getStandbyVideo(rt);

        if (standbyDeck) {
          standbyDeck.classList.add("hidden");
          standbyDeck.style.opacity = "0";
          standbyDeck.style.zIndex = "1";
        }

        if (activeDeck) {
          if (isCurrent) {
            activeDeck.classList.remove("hidden");
            activeDeck.style.opacity = "1";
            activeDeck.style.zIndex = "5";
          } else {
            activeDeck.classList.add("hidden");
            activeDeck.style.opacity = "0";
            activeDeck.style.zIndex = "1";
          }
        }
      });

      applyVolumeToDecks();
    }

    function syncSpacepowerYearButton() {
      const b = document.getElementById("btn-spacepower-year");
      if (!b) return;
      const selected = state.selectedChannel || state.activeChannel || "";
      b.hidden = true;
      if (b.hidden) {
        document.getElementById("sp-era-options")?.remove();
        return;
      }
      const label =
        {
          spacepower2008: "2010",
          spacepower2011: "2011",
          spacepowertest: "التجريبية",
        }[selected] || "2011";
      b.textContent = "سنة البث: " + label + " ▾";
    }
    function updateStatusReadout() {
      syncSpacepowerYearButton();

      const powerLed = document.getElementById("tv-power-led");
      if (powerLed) powerLed.classList.toggle("is-on", state.powerOn);
      if (!statusReadout) return;
      const { clockStr } = getKsaTimeInfo();
      if (!state.powerOn) {
        statusReadout.textContent = `التلفاز مغلق • ${clockStr}`;
        return;
      }
      const rt = getRuntime();
      if (!rt || !state.activeChannel) {
        statusReadout.textContent = `اختر القناة • ${clockStr}`;
        return;
      }
      const ch = CHANNELS[state.activeChannel];
      const volPct = Math.round(state.volume * 100);
      const modeText = !rt.isPlaying
        ? "PAUSED"
        : rt.isVideoHidden
          ? "PLAYING (HIDDEN VISUAL)"
          : "PLAYING";
      statusReadout.textContent = `${ch.label} • ${clockStr} • VOL ${volPct}%`;
    }

    function showOsd(labelText, ratio01) {
      if (!state.powerOn || !osdOverlay || !osdLabel || !osdMeter) return;
      osdLabel.textContent = labelText;
      osdMeter.innerHTML = "";

      const totalBars = 16;
      const activeBars = Math.round(
        Math.max(
          0,
          Math.min(1, labelText.startsWith("VOL ") ? ratio01 / 2 : ratio01),
        ) * totalBars,
      );

      for (let i = 0; i < totalBars; i++) {
        const seg = document.createElement("span");
        seg.className =
          "inline-block w-2 h-3.5 rounded-[1px] " +
          (i < activeBars
            ? "bg-lime-400 shadow-[0_0_5px_rgba(163,230,53,0.8)]"
            : "bg-neutral-700/80");
        osdMeter.appendChild(seg);
      }

      osdOverlay.classList.remove("hidden");
      if (osdTimeoutId) clearTimeout(osdTimeoutId);
      osdTimeoutId = setTimeout(() => {
        osdOverlay.classList.add("hidden");
      }, 1400);
    }

    function showScreenNotice(text, durationMs = 2600) {
      if (!screenMessage || !screenMessageText) return;
      screenMessageText.textContent = text;
      screenMessage.classList.remove("hidden");
      if (messageTimeoutId) clearTimeout(messageTimeoutId);
      messageTimeoutId = setTimeout(() => {
        screenMessage.classList.add("hidden");
      }, durationMs);
    }

    let tvTransitionTimer = null;
    function playTvTransition(kind = "channel") {
      if (!tvTuningOverlay) return;
      if (tvTransitionTimer) clearTimeout(tvTransitionTimer);
      tvTuningOverlay.classList.remove("is-tuning", "is-powering-on");
      // Restart the CSS animation reliably without delaying video playback.
      void tvTuningOverlay.offsetWidth;
      tvTuningOverlay.classList.add(
        kind === "power" ? "is-powering-on" : "is-tuning",
      );
      tvTransitionTimer = setTimeout(
        () => {
          tvTuningOverlay.classList.remove("is-tuning", "is-powering-on");
          tvTransitionTimer = null;
        },
        kind === "power" ? 1550 : 850,
      );
    }

    function applyVisualVisibility() {
      const rt = getRuntime();
      if (!state.powerOn || !rt || !state.activeChannel) {
        if (videoHiddenMask) videoHiddenMask.classList.add("hidden");
        return;
      }
      if (rt.isVideoHidden) {
        if (videoHiddenMask) videoHiddenMask.classList.remove("hidden");
      } else {
        if (videoHiddenMask) videoHiddenMask.classList.add("hidden");
      }
    }

    function resolveVideoSource(channelKey, index, extAttempt = 0) {
      const rt = getRuntime(channelKey);
      if (!rt || !rt.clipSources || !Number.isInteger(Number(index)))
        return null;
      const source = rt.clipSources[Number(index)];
      return source ? authorizedMediaUrl(source) : null;
    }

    const PLAYLIST_REFRESH_MS = 600000;
    // Probe more clips concurrently so a cold channel does not take many
    // sequential rounds to calculate its synchronized broadcast position.
    const DURATION_PROBE_BATCH_SIZE = 18;
    const PLAYLIST_LOCAL_CACHE_PREFIX = LOCAL_MEDIA_MODE
      ? "telfaz_local_playlist_cache_v1_"
      : "telfaz_playlist_cache_v2_";

    function saveLocalPlaylistCache(channelKey, videos) {
      try {
        window.localStorage.setItem(
          PLAYLIST_LOCAL_CACHE_PREFIX + channelKey,
          JSON.stringify({ savedAt: Date.now(), videos }),
        );
      } catch (error) {}
    }

    function hydratePlaylistFromLocalCache(channelKey) {
      const rt = getRuntime(channelKey);
      if (!rt || rt.playlistVideos) return Boolean(rt && rt.playlistVideos);

      try {
        const raw = window.localStorage.getItem(
          PLAYLIST_LOCAL_CACHE_PREFIX + channelKey,
        );
        if (!raw) return false;
        const cached = JSON.parse(raw);
        if (!cached || !Array.isArray(cached.videos) || !cached.videos.length)
          return false;

        const videos = cached.videos.filter(
          (item) =>
            item &&
            typeof item.key === "string" &&
            /^\d+\.(mp4|webm|mov|m4v)$/i.test(item.key.split("/").pop()),
        );
        if (!videos.length) return false;

        rt.playlistVideos = videos;
        rt.playlistSignature = videos
          .map((item) => `${item.key}|${item.etag || ""}`)
          .join("\n");
        rt.clipSources = [
          null,
          ...videos.map((item) => resolveMediaUrl(item.key)),
        ];
        rt.clipDurations = [
          0,
          ...videos.map((item) => {
            const duration = Number(item.durationSeconds);
            return Number.isFinite(duration) && duration > 0 ? duration : null;
          }),
        ];
        rt.clipCount = videos.length;
        // A zero timestamp makes the server playlist refresh immediately,
        // while this cached copy can be used to start schedule calculation.
        rt.lastPlaylistFetchAt = 0;
        return true;
      } catch (error) {
        return false;
      }
    }

    function playlistApiUrl(channelKey) {
      return `${MEDIA_BASE_URL.replace(/\/+$/, "")}/__playlist?channel=${encodeURIComponent(channelKey)}`;
    }

    async function buildLocalChannelPlaylist(channelKey) {
      const channel = CHANNELS[channelKey];
      const rt = getRuntime(channelKey);
      if (!channel || !rt) return false;
      if (window.location.protocol === "file:") {
        console.error(
          "Local media mode needs a local web server; opening the HTML by double-clicking it cannot read sibling folders.",
        );
        showScreenNotice("شغّل الموقع عبر خادم محلي أولاً", 3500);
        return false;
      }

      const allowed = /^(\d+)\.(mp4|webm|mov|m4v)$/i;
      let videos = [];
      try {
        // Python's built-in server exposes a directory index. Reading it lets
        // us discover all numbered files without relying on a gap-free list.
        const folderUrl = `./${encodeURIComponent(channel.folder)}/`;
        const response = await fetch(folderUrl, { cache: "no-store" });
        if (response.ok) {
          const html = await response.text();
          const doc = new DOMParser().parseFromString(html, "text/html");
          const names = Array.from(doc.querySelectorAll("a[href]"))
            .map((a) => {
              try {
                return decodeURIComponent(
                  new URL(a.getAttribute("href"), window.location.href).pathname
                    .split("/")
                    .pop(),
                );
              } catch (error) {
                return "";
              }
            })
            .filter((name) => allowed.test(name));
          names.sort(
            (a, b) => Number(a.match(allowed)[1]) - Number(b.match(allowed)[1]),
          );
          videos = names.map((name) => ({
            key: `${channel.folder}/${name}`,
            etag: "local",
            durationSeconds: null,
          }));
        }
      } catch (error) {
        console.warn(
          "Could not read local folder listing; trying numbered file checks:",
          error,
        );
      }

      // Fallback for local servers that do not expose directory listings.
      if (!videos.length) {
        const extensions = ["mp4", "webm", "mov", "m4v"];
        for (let number = 1; number <= 500; number++) {
          let found = null;
          for (const extension of extensions) {
            const key = `${channel.folder}/${number}.${extension}`;
            try {
              const response = await fetch(`./${key}`, {
                method: "HEAD",
                cache: "no-store",
              });
              if (response.ok) {
                found = { key, etag: "local", durationSeconds: null };
                break;
              }
            } catch (error) {
              console.warn("Local media check failed:", key, error);
              return false;
            }
          }
          if (!found) break;
          videos.push(found);
        }
      }

      if (!videos.length) {
        console.error(
          `No numbered videos found in ./${channel.folder}/. The HTML file and channel folders must be served from the same local web root.`,
        );
        showScreenNotice("البث غير متاح حالياً", 3500);
        return false;
      }

      const signature = videos.map((item) => item.key).join("\n");
      const changed = signature !== rt.playlistSignature;
      rt.playlistVideos = videos;
      rt.playlistSignature = signature;
      rt.clipSources = [
        null,
        ...videos.map((item) => resolveMediaUrl(item.key)),
      ];
      // Local testing does not need a full broadcast-duration scan. Clips
      // advance naturally on their media "ended" event.
      rt.clipDurations = [0, ...videos.map(() => null)];
      rt.clipCount = videos.length;
      rt.lastPlaylistFetchAt = Date.now();
      rt.durationPromise = null;
      rt.lastDurationAttemptAt = 0;
      if (changed) rt.preloadedNextIndex = null;
      if (rt.currentIndex > rt.clipCount) rt.currentIndex = 1;
      saveLocalPlaylistCache(channelKey, videos);
      console.info(
        `[LOCAL TEST MODE] ${channelKey}: found ${videos.length} video(s).`,
        videos.map((v) => v.key),
      );
      return changed;
    }

    async function fetchChannelPlaylist(channelKey, force = false) {
      const rt = getRuntime(channelKey);
      if (!rt) return false;
      if (LOCAL_MEDIA_MODE) {
        if (!force && rt.playlistVideos && rt.clipCount) return false;
        return buildLocalChannelPlaylist(channelKey);
      }
      if (!rt.playlistVideos) hydratePlaylistFromLocalCache(channelKey);

      const fresh =
        rt.playlistVideos &&
        Date.now() - rt.lastPlaylistFetchAt < PLAYLIST_REFRESH_MS;
      if (rt.playlistPromise) return rt.playlistPromise;
      if (!force && fresh) return false;

      rt.playlistPromise = (async () => {
        // Keep the playlist and its index-aligned durations together while
        // an existing scan is still writing results.
        if (rt.durationPromise) await rt.durationPromise;
        const response = await fetch(
          authorizedMediaUrl(playlistApiUrl(channelKey)),
          {
            method: "GET",
            mode: "cors",
            credentials: "include",
            cache: "no-store",
          },
        );
        if (!response.ok)
          throw new Error(`Playlist request failed (${response.status})`);
        const payload = await response.json();
        if (!payload || !Array.isArray(payload.videos))
          throw new Error("Invalid playlist response");

        const extensionRank = { mp4: 0, webm: 1, mov: 2, m4v: 3 };
        const candidates = payload.videos
          .filter(
            (item) =>
              item &&
              typeof item.key === "string" &&
              /^\d+\.(mp4|webm|mov|m4v)$/i.test(item.key.split("/").pop()),
          )
          .sort((a, b) => {
            const an = Number(
              a.key
                .split("/")
                .pop()
                .match(/^(\d+)/)[1],
            );
            const bn = Number(
              b.key
                .split("/")
                .pop()
                .match(/^(\d+)/)[1],
            );
            if (an !== bn) return an - bn;
            const ae = a.key.split(".").pop().toLowerCase();
            const be = b.key.split(".").pop().toLowerCase();
            return (
              (extensionRank[ae] ?? 9) - (extensionRank[be] ?? 9) ||
              a.key.localeCompare(b.key)
            );
          });

        // If multiple extensions exist for the same numbered clip, use one file only.
        const seenNumbers = new Set();
        const videos = candidates.filter((item) => {
          const number = Number(
            item.key
              .split("/")
              .pop()
              .match(/^(\d+)/)[1],
          );
          if (seenNumbers.has(number)) return false;
          seenNumbers.add(number);
          return true;
        });

        // Reuse this browser's previously detected durations when the exact
        // R2 object (key + ETag) is unchanged, even before KV responds.
        const localDurationMap = new Map();
        try {
          const rawCache = window.localStorage.getItem(
            PLAYLIST_LOCAL_CACHE_PREFIX + channelKey,
          );
          const cached = rawCache ? JSON.parse(rawCache) : null;
          (cached && Array.isArray(cached.videos) ? cached.videos : []).forEach(
            (item) => {
              if (
                item &&
                item.key &&
                item.etag &&
                Number.isFinite(Number(item.durationSeconds)) &&
                Number(item.durationSeconds) > 0
              ) {
                localDurationMap.set(
                  `${item.key}|${item.etag}`,
                  Number(item.durationSeconds),
                );
              }
            },
          );
        } catch (error) {}
        videos.forEach((item) => {
          const localDuration = localDurationMap.get(
            `${item.key}|${item.etag}`,
          );
          if (!(Number(item.durationSeconds) > 0) && localDuration)
            item.durationSeconds = localDuration;
        });

        const signature = videos
          .map((item) => `${item.key}|${item.etag || ""}`)
          .join("\n");
        const changed = signature !== rt.playlistSignature;
        rt.lastPlaylistFetchAt = Date.now();

        if (changed) {
          rt.playlistSignature = signature;
          rt.playlistVideos = videos;
          rt.clipSources = [
            null,
            ...videos.map((item) => resolveMediaUrl(item.key)),
          ];
          rt.clipDurations = [
            0,
            ...videos.map((item) => {
              const duration = Number(item.durationSeconds);
              return Number.isFinite(duration) && duration > 0
                ? duration
                : null;
            }),
          ];
          rt.clipCount = videos.length;
          rt.durationPromise = null;
          rt.lastDurationAttemptAt = 0;
          rt.preloadedNextIndex = null;
        } else {
          // Another visitor may have saved durations since our previous fetch.
          rt.playlistVideos = videos;
          videos.forEach((item, offset) => {
            const duration = Number(item.durationSeconds);
            if (
              Number.isFinite(duration) &&
              duration > 0 &&
              (!Number.isFinite(rt.clipDurations[offset + 1]) ||
                rt.clipDurations[offset + 1] <= 0)
            ) {
              rt.clipDurations[offset + 1] = duration;
            }
          });
        }

        saveLocalPlaylistCache(channelKey, rt.playlistVideos);
        return changed;
      })()
        .catch((error) => {
          console.error(`Could not load ${channelKey} playlist:`, error);
          return false;
        })
        .finally(() => {
          rt.playlistPromise = null;
        });

      return rt.playlistPromise;
    }

    async function probeVideoMetadata(url, timeoutMs = 8000) {
      return new Promise((resolve) => {
        const probe = document.createElement("video");
        if (!LOCAL_MEDIA_MODE) probe.crossOrigin = "use-credentials";
        let settled = false;
        const finish = (result) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          probe.removeAttribute("src");
          probe.load();
          resolve(result);
        };
        const timer = setTimeout(() => finish(null), timeoutMs);
        probe.preload = "metadata";
        probe.onloadedmetadata = () => {
          const duration = Number(probe.duration);
          finish(Number.isFinite(duration) && duration > 0 ? duration : null);
        };
        probe.onerror = () => finish(null);
        probe.src = url;
        probe.load();
      });
    }

    async function saveDetectedDuration(video, durationSeconds) {
      try {
        const response = await fetch(
          `${MEDIA_BASE_URL.replace(/\/+$/, "")}/__durations`,
          {
            method: "POST",
            mode: "cors",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              key: video.key,
              etag: video.etag,
              durationSeconds,
            }),
          },
        );
        if (!response.ok) {
          const detail = await response.text().catch(() => "");
          console.warn(
            "Cloudflare rejected detected duration:",
            video.key,
            response.status,
            detail,
          );
          return false;
        }
        return true;
      } catch (error) {
        console.warn(
          "Could not save detected video duration:",
          video.key,
          error,
        );
        return false;
      }
    }

    async function ensureChannelDurations(channelKey) {
      const rt = getRuntime(channelKey);
      if (!rt || !rt.playlistVideos || !rt.clipCount) return false;
      if (
        rt.clipDurations &&
        rt.clipDurations
          .slice(1)
          .every((value) => Number.isFinite(value) && value > 0)
      )
        return true;
      if (rt.durationPromise) return rt.durationPromise;

      // Avoid repeatedly probing a broken/missing media file on every channel switch.
      if (Date.now() - rt.lastDurationAttemptAt < 15000) return false;
      rt.lastDurationAttemptAt = Date.now();

      rt.durationPromise = (async () => {
        for (
          let first = 0;
          first < rt.playlistVideos.length;
          first += DURATION_PROBE_BATCH_SIZE
        ) {
          const batch = rt.playlistVideos.slice(
            first,
            first + DURATION_PROBE_BATCH_SIZE,
          );
          await Promise.all(
            batch.map(async (video, offset) => {
              const clipIndex = first + offset + 1;
              if (
                Number.isFinite(rt.clipDurations[clipIndex]) &&
                rt.clipDurations[clipIndex] > 0
              )
                return;

              const duration = await probeVideoMetadata(
                authorizedMediaUrl(resolveMediaUrl(video.key)),
              );
              if (!duration) return;

              rt.clipDurations[clipIndex] = duration;
              video.durationSeconds = duration;
              saveLocalPlaylistCache(channelKey, rt.playlistVideos);
              // Wait for KV persistence: /__position cannot calculate a
              // broadcast position until every duration is stored in Cloudflare.
              if (!LOCAL_MEDIA_MODE)
                await saveDetectedDuration(video, duration);
            }),
          );
        }

        return (
          rt.clipDurations.slice(1).length === rt.clipCount &&
          rt.clipDurations
            .slice(1)
            .every((value) => Number.isFinite(value) && value > 0)
        );
      })().finally(() => {
        rt.durationPromise = null;
      });

      return rt.durationPromise;
    }

    async function discoverChannelSchedule(channelKey, forceRefresh = false) {
      // Check for playlist changes before using cached durations to tune in.
      await fetchChannelPlaylist(channelKey, forceRefresh);
      return ensureChannelDurations(channelKey);
    }

    // Calculate the synchronized broadcast position locally from cached
    // durations. The Worker is used only to list R2 files; it is not asked
    // to rebuild the schedule every time a visitor changes channels.
    async function getServerClipPosition(channelKey) {
      if (!LOCAL_MEDIA_MODE) {
        try {
          const response = await fetch(
            MEDIA_BASE_URL + "/live/" + channelKey + "/position",
            { credentials: "include", cache: "no-store" },
          );
          const p = await response.json();
          if (p.maintenance === true && !p.videoUrl)
            return { maintenance: true };
          if (!response.ok) throw Error("Broadcast unavailable");
          if (
            !p.videoUrl ||
            !Number.isFinite(p.offsetSeconds) ||
            !Number.isFinite(p.endsAt)
          )
            throw Error("Invalid broadcast");
          p.localEndsAt = Date.now() + Math.max(0, p.endsAt - p.serverTime);
          p.localAvailableAt =
            Date.now() +
            Math.max(0, (p.nextAvailableAt || p.endsAt) - p.serverTime);
          return { index: 1, offset: p.offsetSeconds, live: p };
        } catch (e) {
          return null;
        }
      }

      const rt = getRuntime(channelKey);
      if (!rt) return null;

      // Local preview mode starts immediately at the current numbered file.
      // It deliberately skips probing every video's duration, which could
      // otherwise delay local playback for minutes on large folders.
      if (LOCAL_MEDIA_MODE) {
        if (!rt.playlistVideos || !rt.clipCount) {
          await fetchChannelPlaylist(channelKey, true);
        }
        if (!rt.clipCount) {
          showScreenNotice("البث غير متاح حالياً", 3500);
          return null;
        }
        const index = Math.min(
          Math.max(1, Math.floor(Number(rt.currentIndex) || 1)),
          rt.clipCount,
        );
        return { index, offset: 0 };
      }

      const position = await getScheduledClipPosition(channelKey);
      if (position) return position;

      if (!rt.playlistVideos || !rt.playlistVideos.length) {
        console.error(
          `No numbered videos were returned for channel ${channelKey}. Check GET ${playlistApiUrl(channelKey)}.`,
        );
        showScreenNotice("البث غير متاح حالياً", 4000);
        return null;
      }

      console.error(
        `Could not calculate the cached broadcast schedule for ${channelKey}. Some video durations may be unavailable.`,
      );
      showScreenNotice("البث غير متاح حالياً، يرجى المحاولة مجدداً", 3000);
      return null;
    }

    function getSecondsSinceKsaBroadcastStart(nowMs = Date.now()) {
      const ksaNow = new Date(nowMs + KSA_OFFSET_MS);
      const start = Date.UTC(
        ksaNow.getUTCFullYear(),
        ksaNow.getUTCMonth(),
        ksaNow.getUTCDate(),
        6,
        40,
        0,
      );
      let elapsed = ksaNow.getTime() - start;
      if (elapsed < 0) elapsed += 24 * 60 * 60 * 1000;
      return elapsed / 1000;
    }

    async function getScheduledClipPosition(channelKey) {
      const rt = getRuntime(channelKey);
      if (!rt || !(await discoverChannelSchedule(channelKey)) || !rt.clipCount)
        return null;
      const totalDuration = rt.clipDurations
        .slice(1)
        .reduce((sum, duration) => sum + duration, 0);
      if (!(totalDuration > 0)) return null;
      let position = getSecondsSinceKsaBroadcastStart() % totalDuration;
      for (let index = 1; index <= rt.clipCount; index++) {
        const duration = rt.clipDurations[index];
        if (position < duration || index === rt.clipCount) {
          return {
            index,
            offset: Math.min(position, Math.max(0, duration - 0.5)),
          };
        }
        position -= duration;
      }
      return { index: 1, offset: 0 };
    }

    function preloadNextVideo(channelKey, currentIdx) {
      if (!LOCAL_MEDIA_MODE) {
        const rt = getRuntime(channelKey),
          p = rt?.live,
          v = getStandbyVideo(rt);
        if (
          !p?.nextVideoUrl ||
          !v ||
          rt.personal ||
          state.activeChannel !== channelKey ||
          Date.now() < p.localAvailableAt
        )
          return;
        const active = getActiveVideo(rt);
        if (
          !active ||
          !Number.isFinite(active.duration) ||
          p.localEndsAt - Date.now() > 30000
        )
          return;
        const src = MEDIA_BASE_URL + p.nextVideoUrl;
        if (v.src !== src) {
          v.dataset.failed = "false";
          v.src = src;
          v.preload = "auto";
          v.load();
          rt.preparedUrl = src;
          rt.preparedEnd = p.endsAt;
          rt.preparedId = p.nextClipId;
        }
        return;
      }
      const rt = getRuntime(channelKey);
      if (!rt) return;
      const nextIdx =
        rt.clipCount > 0 && currentIdx >= rt.clipCount ? 1 : currentIdx + 1;
      const standby = getStandbyVideo(rt);
      if (!standby) return;

      if (
        rt.preloadedNextIndex === nextIdx &&
        standby.dataset.channel === channelKey &&
        standby.dataset.index === String(nextIdx) &&
        standby.dataset.failed !== "true"
      ) {
        return;
      }

      const nextSrc = resolveVideoSource(channelKey, nextIdx, 0);
      if (!nextSrc) return;

      rt.preloadedNextIndex = nextIdx;
      standby.dataset.channel = channelKey;
      standby.dataset.index = String(nextIdx);
      standby.dataset.extAttempt = "0";
      standby.dataset.failed = "false";
      standby.preload = "auto";
      standby.src = nextSrc;
      standby.load();
    }

    function stopSequenceCleanly(channelKey, reasonText) {
      const rt = getRuntime(channelKey);
      if (!rt) return;
      rt.isPlaying = false;
      rt.isVideoHidden = false;
      rt.preloadedNextIndex = null;

      try {
        if (rt.deckA) rt.deckA.pause();
        if (rt.deckB) rt.deckB.pause();
      } catch (err) {}

      if (state.activeChannel === channelKey) {
        if (videoHiddenMask) videoHiddenMask.classList.add("hidden");
        syncNextPreview();
        updateStatusReadout();
        if (reasonText) {
          showScreenNotice(reasonText, 2800);
        }
      }
    }

    function readTextFileWithFallback(url) {
      return new Promise((resolve) => {
        let settled = false;
        const finish = (val) => {
          if (!settled) {
            settled = true;
            resolve(val);
          }
        };

        try {
          const xhr = new XMLHttpRequest();
          xhr.open("GET", url, true);
          xhr.onreadystatechange = function () {
            if (xhr.readyState === 4) {
              if (
                (xhr.status === 200 || xhr.status === 0) &&
                typeof xhr.responseText === "string"
              ) {
                finish(xhr.responseText);
              } else {
                tryFetch();
              }
            }
          };
          xhr.onerror = () => tryFetch();
          xhr.send();
        } catch (err) {
          tryFetch();
        }

        function tryFetch() {
          if (settled) return;
          if (typeof fetch !== "function") {
            finish(null);
            return;
          }
          fetch(url, { cache: "no-store" })
            .then((res) => (res.ok ? res.text() : null))
            .then((txt) => finish(txt))
            .catch(() => finish(null));
        }
      });
    }

    function parseTxtFilenameFromResponseText(rawText) {
      if (!rawText || typeof rawText !== "string") return null;
      const cleaned = rawText.replace(/^\uFEFF/, "").trim();
      if (!cleaned) return null;

      if (cleaned.includes("<") && cleaned.includes(">")) {
        const hrefMatches = [
          ...cleaned.matchAll(
            /href=["']?([^"'>\s]+\.txt)(?:\?[^"'>\s]*)?["']?/gi,
          ),
        ];
        for (let i = 0; i < hrefMatches.length; i++) {
          const rawHref = hrefMatches[i][1] || "";
          const decoded = decodeURIComponent(
            rawHref.split("/").pop() || "",
          ).trim();
          if (decoded.toLowerCase().endsWith(".txt")) {
            const stem = decoded.slice(0, -4).trim();
            if (stem) {
              return stem;
            }
          }
        }
        return null;
      }

      const firstLine = cleaned.split(/\r?\n/)[0].trim();
      if (!firstLine) return null;
      const baseName = decodeURIComponent(
        firstLine.split("/").pop() || "",
      ).trim();
      if (!baseName) return null;
      return baseName.toLowerCase().endsWith(".txt")
        ? baseName.slice(0, -4).trim() || null
        : baseName;
    }

    function probeFileExists(url) {
      return new Promise((resolve) => {
        let done = false;
        const finish = (ok) => {
          if (!done) {
            done = true;
            resolve(ok);
          }
        };

        try {
          const xhr = new XMLHttpRequest();
          xhr.open("HEAD", url, true);
          xhr.onreadystatechange = function () {
            if (xhr.readyState === 4) {
              if (xhr.status === 200 || xhr.status === 0) {
                finish(true);
              } else {
                tryGet();
              }
            }
          };
          xhr.onerror = () => tryGet();
          xhr.send();
        } catch (e) {
          tryGet();
        }

        function tryGet() {
          if (done) return;
          try {
            const xhr2 = new XMLHttpRequest();
            xhr2.open("GET", url, true);
            xhr2.onreadystatechange = function () {
              if (xhr2.readyState === 4) {
                finish(xhr2.status === 200 || xhr2.status === 0);
              }
            };
            xhr2.onerror = () => finish(false);
            xhr2.send();
          } catch (e2) {
            finish(false);
          }
        }
      });
    }

    async function resolveSubFolderTxtName(channelKey, photoIndex) {
      const rt = getRuntime(channelKey);
      const ch = CHANNELS[channelKey];
      if (!rt || !ch || !photoIndex) return null;

      if (!rt.subFolderTxtCache) {
        rt.subFolderTxtCache = {};
      }

      if (
        Object.prototype.hasOwnProperty.call(rt.subFolderTxtCache, photoIndex)
      ) {
        return rt.subFolderTxtCache[photoIndex];
      }

      const folderVariants =
        ch.folder.toLowerCase() === ch.folder
          ? [ch.folder]
          : [ch.folder, ch.folder.toLowerCase()];

      for (let f = 0; f < folderVariants.length; f++) {
        const baseDir = resolveMediaUrl(`${folderVariants[f]}/${photoIndex}`);

        const dirListingText = await readTextFileWithFallback(`${baseDir}/`);
        const fromListing = parseTxtFilenameFromResponseText(dirListingText);
        if (fromListing) {
          rt.subFolderTxtCache[photoIndex] = fromListing;
          return fromListing;
        }

        const numberedTxtUrl = `${baseDir}/${photoIndex}.txt`;
        const numberedExists = await probeFileExists(numberedTxtUrl);
        if (numberedExists) {
          const label = String(photoIndex);
          rt.subFolderTxtCache[photoIndex] = label;
          return label;
        }

        const manifestText = await readTextFileWithFallback(
          `${baseDir}/txt.txt`,
        );
        const fromManifest = parseTxtFilenameFromResponseText(manifestText);
        if (fromManifest) {
          rt.subFolderTxtCache[photoIndex] = fromManifest;
          return fromManifest;
        }
      }

      rt.subFolderTxtCache[photoIndex] = null;
      return null;
    }

    function syncNextPreview() {
      if (nextSection)
        nextSection.dataset.previewTheme =
          state.activeChannel === "arteenz"
            ? "arteenz"
            : state.activeChannel === "mbc3"
              ? "mbc3"
              : state.activeChannel === "spacepower2008"
                ? "spacepower2010"
                : ["spacepower2011", "spacepower"].includes(state.activeChannel)
                  ? "spacepower2011"
                  : "default";
      if (!LOCAL_MEDIA_MODE) {
        const rt = getRuntime();
        if (!nextPreviewImg) return;
        const live = state.powerOn && rt && rt.live;
        const title = document.getElementById("next-show-title");
        if (title) {
          title.textContent = live?.nextShow || "";
          title.hidden = !title.textContent;
        }
        const url = live?.nextImageUrl
          ? MEDIA_BASE_URL + live.nextImageUrl
          : "";
        if (!url) {
          nextPreviewImg.removeAttribute("src");
          nextPreviewImg.classList.add("opacity-0");
          return;
        }
        if (nextPreviewImg.getAttribute("src") !== url) {
          nextPreviewImg.classList.add("opacity-0");
          nextPreviewImg.onload = () =>
            nextPreviewImg.classList.remove("opacity-0");
          nextPreviewImg.onerror = () =>
            nextPreviewImg.classList.add("opacity-0");
          nextPreviewImg.src = url;
        }
        return;
      }

      if (!nextSection || !nextPreviewImg) return;

      const rt = getRuntime();
      if (!state.powerOn || !state.activeChannel || !rt) {
        nextPreviewImg.classList.add("opacity-0");
        nextPreviewImg.removeAttribute("src");
        return;
      }

      const ch = CHANNELS[state.activeChannel];

      if (
        rt.heldPreviewPhoto &&
        rt.heldPreviewPhoto.channelKey === ch.key &&
        rt.lastPlayedMatchedIndex < rt.heldPreviewPhoto.photoIndex
      ) {
        if (nextPreviewImg.src !== rt.heldPreviewPhoto.url) {
          nextPreviewImg.src = rt.heldPreviewPhoto.url;
        }
        nextPreviewImg.classList.remove("opacity-0");
        resolveSubFolderTxtName(ch.key, rt.heldPreviewPhoto.photoIndex);
        return;
      }

      const scanToken = Symbol(`${ch.key}-preview-scan`);
      rt.previewScanToken = scanToken;

      const maxScanIndex = Math.max(
        200,
        rt.currentIndex + 50,
        rt.lastPlayedMatchedIndex + 50,
      );

      function tryNumber(num) {
        if (
          !state.powerOn ||
          state.activeChannel !== ch.key ||
          rt.previewScanToken !== scanToken ||
          num > maxScanIndex
        ) {
          return;
        }

        if (
          rt.heldPreviewPhoto &&
          rt.heldPreviewPhoto.channelKey === ch.key &&
          rt.lastPlayedMatchedIndex < rt.heldPreviewPhoto.photoIndex
        ) {
          if (nextPreviewImg.src !== rt.heldPreviewPhoto.url) {
            nextPreviewImg.src = rt.heldPreviewPhoto.url;
          }
          nextPreviewImg.classList.remove("opacity-0");
          return;
        }

        const folderVariants =
          ch.folder.toLowerCase() === ch.folder
            ? [ch.folder]
            : [ch.folder, ch.folder.toLowerCase()];

        const candidates = [];
        for (let f = 0; f < folderVariants.length; f++) {
          const folderName = folderVariants[f];
          candidates.push(resolveMediaUrl(`${folderName}/${num}.jpg`));
          candidates.push(resolveMediaUrl(`${folderName}/${num}.JPG`));
          candidates.push(resolveMediaUrl(`${folderName}/${num}.jpeg`));
          candidates.push(resolveMediaUrl(`${folderName}/${num}.png`));
        }

        let candIdx = 0;
        const probe = new Image();

        probe.onload = () => {
          if (
            !state.powerOn ||
            state.activeChannel !== ch.key ||
            rt.previewScanToken !== scanToken
          ) {
            return;
          }

          if (num <= rt.lastPlayedMatchedIndex) {
            tryNumber(num + 1);
            return;
          }

          rt.heldPreviewPhoto = {
            channelKey: ch.key,
            photoIndex: num,
            url: probe.src,
          };
          nextPreviewImg.src = probe.src;
          nextPreviewImg.classList.remove("opacity-0");
          resolveSubFolderTxtName(ch.key, num);
        };

        probe.onerror = () => {
          if (
            !state.powerOn ||
            state.activeChannel !== ch.key ||
            rt.previewScanToken !== scanToken
          ) {
            return;
          }

          candIdx += 1;
          if (candIdx < candidates.length) {
            probe.src = authorizedMediaUrl(candidates[candIdx]);
          } else {
            tryNumber(num + 1);
          }
        };

        probe.src = authorizedMediaUrl(candidates[0]);
      }

      const startNum = Math.max(1, rt.lastPlayedMatchedIndex + 1);
      tryNumber(startNum);
    }

    function markVideoIndexPlayed(channelKey, playedIndex) {
      const rt = getRuntime(channelKey);
      if (!rt) return;

      const numericIdx = Number(playedIndex);
      if (!Number.isFinite(numericIdx) || numericIdx < 1) return;

      if (numericIdx > rt.lastPlayedMatchedIndex) {
        rt.lastPlayedMatchedIndex = numericIdx;
      }

      if (
        rt.heldPreviewPhoto &&
        rt.heldPreviewPhoto.photoIndex <= rt.lastPlayedMatchedIndex
      ) {
        rt.heldPreviewPhoto = null;
        if (state.powerOn && state.activeChannel === channelKey) {
          nextPreviewImg.classList.add("opacity-0");
          nextPreviewImg.removeAttribute("src");
          syncNextPreview();
        }
      }
    }

    function swapToPreloadedNext(channelKey) {
      if (!LOCAL_MEDIA_MODE) {
        const rt = getRuntime(channelKey);
        if (!state.powerOn || state.activeChannel !== channelKey || livePending)
          return;
        if (rt.personal) {
          personalStep(1);
          return;
        }
        if (Date.now() < rt.live?.localEndsAt) return;
        selectChannel(channelKey, null, null, true);
        return;
      }
      const rt = getRuntime(channelKey);
      if (!rt || !state.powerOn) return;

      const currentIdx = rt.currentIndex;
      const nextIdx =
        rt.clipCount > 0 && currentIdx >= rt.clipCount ? 1 : currentIdx + 1;
      const ch = CHANNELS[channelKey];

      const prevActive = getActiveVideo(rt);
      const nextActive = getStandbyVideo(rt);

      if (
        !nextActive ||
        nextActive.dataset.failed === "true" ||
        !nextActive.src
      ) {
        stopSequenceCleanly(channelKey, "انتهى البث مؤقتاً");
        return;
      }

      const isCurrentChannel = state.activeChannel === channelKey;
      nextActive.currentTime = 0;
      nextActive.muted = !isCurrentChannel;
      setDeckVolume(nextActive, isCurrentChannel ? state.volume : 0);

      const playPromise = nextActive.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => {});
      }

      if (isCurrentChannel) {
        nextActive.classList.remove("hidden");
        nextActive.style.opacity = "1";
        nextActive.style.zIndex = "5";
      } else {
        nextActive.classList.add("hidden");
        nextActive.style.opacity = "0";
        nextActive.style.zIndex = "1";
      }

      if (prevActive) {
        prevActive.classList.add("hidden");
        prevActive.style.opacity = "0";
        prevActive.style.zIndex = "1";
      }

      rt.activeDeck = rt.activeDeck === "a" ? "b" : "a";
      rt.currentIndex = nextIdx;
      rt.isPlaying = true;
      rt.preloadedNextIndex = null;
      rt.pendingResumeTime = null;

      try {
        if (prevActive) prevActive.pause();
      } catch (err) {}

      if (isCurrentChannel) {
        applyVisualVisibility();
        syncNextPreview();
        updateStatusReadout();
      }

      saveBroadcastState();
      preloadNextVideo(channelKey, nextIdx);
    }

    // Turns the TV on (screen, light, sound). Only user actions should call this.
    function turnTvOn() {
      if (state.powerOn) return;
      state.powerOn = true;
      const stage = document.querySelector(".tv-stage");
      if (stage) stage.classList.remove("is-powered-off");
      const powerBtn = document.getElementById("tv-btn-power");
      if (powerBtn) powerBtn.setAttribute("aria-label", "Turn TV off");
      playPowerSound(true);
      playTvTransition("power");
      applyVolumeToDecks();
      updateStatusReadout();
    }

    let episodeSeconds = 0,
      episodeClip = "",
      episodeVideo = null,
      episodeTime = 0;
    setInterval(() => {
      const rt = getRuntime(),
        v = rt && getActiveVideo(rt),
        live = rt?.live,
        ch = live?.channel || state.activeChannel,
        id = live?.clipId;
      const t = v?.currentTime || 0;
      if (
        !id ||
        rt.personal ||
        !state.powerOn ||
        !v ||
        v.paused ||
        v.seeking ||
        v.readyState < 2 ||
        document.hidden ||
        LOCAL_MEDIA_MODE ||
        id !== episodeClip ||
        v !== episodeVideo
      ) {
        episodeSeconds = 0;
      } else if (t > episodeTime && t - episodeTime < 3) {
        episodeSeconds += t - episodeTime;
      } else {
        episodeSeconds = 0;
      }
      episodeClip = id;
      episodeVideo = v;
      episodeTime = t;
      if (
        episodeSeconds >= 15 &&
        [
          "spacetoon",
          "arteenz",
          "mbc3",
          "spacepower2011",
          "spacepower2008",
          "spacepowertest",
        ].includes(ch)
      ) {
        episodeSeconds = 0;
        fetch(JT_MEDIA + "/live/" + ch + "/watch", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ clipId: id }),
        }).catch(() => {});
      }
    }, 1000);
    let watchSeconds = 0,
      watchVideo = null,
      watchTime = 0,
      watchChannel = "";
    setInterval(() => {
      const rt = getRuntime(),
        v = rt && getActiveVideo(rt),
        ch = state.activeChannel;
      if (
        v &&
        v === watchVideo &&
        ch === watchChannel &&
        state.powerOn &&
        !v.paused &&
        !v.seeking &&
        v.readyState >= 2 &&
        v.currentTime > watchTime &&
        v.currentTime - watchTime < 3
      )
        watchSeconds += v.currentTime - watchTime;
      watchVideo = v;
      watchTime = v ? v.currentTime : 0;
      watchChannel = ch;
      if (watchSeconds >= 60 && ch && !LOCAL_MEDIA_MODE) {
        watchSeconds -= 60;
        fetch(JT_API + "watch", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ channel: ch }),
        }).catch(() => {});
      }
    }, 1000);
    const holdFrame = document.createElement("canvas");
    holdFrame.style.cssText =
      "position:absolute;inset:0;width:100%;height:100%;object-fit:fill;background:black;z-index:7;pointer-events:none;display:none";
    document.querySelector(".crt-screen-shell").appendChild(holdFrame);
    let livePending = false;
    const seekPanel = document.createElement("div");
    seekPanel.hidden = true;
    seekPanel.dir = "rtl";
    seekPanel.id = "private-playback";
    seekPanel.style.cssText =
      "margin:12px auto;padding:12px;text-align:center;font:bold 14px Cairo,sans-serif;max-width:760px;background:#14243b;border-radius:12px";
    seekPanel.innerHTML =
      '<button data-step="-1">السابق</button>　<button data-step="1">التالي</button>　<button data-live>العودة إلى البث المباشر</button>';
    seekPanel.insertAdjacentHTML(
      "beforeend",
      '<p id="break-info" aria-live="polite"></p><button data-break>الانتقال إلى الفاصل القادم</button>',
    );
    seekPanel.insertAdjacentHTML(
      "beforeend",
      '<div dir="ltr" style="margin:12px 0"><input id="private-range" type="range" min="0" max="1" step="1" value="0" disabled style="width:100%;accent-color:#fbbf24;touch-action:pan-y"><div id="private-time"></div></div>',
    );
    const range = seekPanel.querySelector("#private-range"),
      rangeTime = seekPanel.querySelector("#private-time");
    let dragging = false;
    const fmt = (t) =>
      Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0");
    let breakData = null,
      breakChannel = "",
      breakFetched = 0,
      breakBusy = false;
    function episodeBreak(list, idx) {
      const c = list?.[idx];
      if (c?.kind !== "episode") return -1;
      for (let j = idx + 1; j < list.length; j++) {
        const n = list[j];
        if (n.programId !== c.programId) return -1;
        if (n.adBreak && n.kind === "break") return j;
        if (n.kind !== "episode") return -1;
      }
      return -1;
    }
    function renderPrivate(list, idx, time, updateRange = true) {
      const c = list?.[idx],
        out = seekPanel.querySelector("#break-info"),
        button = seekPanel.querySelector("[data-break]");
      if (!c) {
        range.disabled = true;
        out.hidden = true;
        button.hidden = true;
        return;
      }
      const start = c.sourceStart || 0,
        end = start + c.durationSeconds;
      const t = Math.max(start, Math.min(end, time));
      range.disabled = false;
      if (updateRange) {
        range.min = start;
        range.max = Math.max(start, end - 0.1);
        range.step = 0.1;
        range.value = Math.min(t, end - 0.1);
        rangeTime.textContent = fmt(t) + " / " + fmt(end);
      }
      const j = episodeBreak(list, idx);
      button.hidden = j < 0;
      out.hidden = j < 0 && c.kind !== "break";
      if (c.kind === "break") out.textContent = "الفاصل الإعلاني الآن";
      else if (j >= 0) {
        const remaining =
          Math.max(0, end - t) +
          list.slice(idx + 1, j).reduce((n, x) => n + x.durationSeconds, 0);
        out.textContent = "الفاصل القادم بعد " + fmt(remaining);
      } else out.textContent = "";
    }
    setInterval(async () => {
      if (!playbackAllowed || !privateMenu.open || !state.powerOn) return;
      const key = state.activeChannel,
        rt = getRuntime(key),
        v = rt && getActiveVideo(rt);
      if (!v) return;
      try {
        if (
          !rt.personal &&
          !breakBusy &&
          (key !== breakChannel || Date.now() - breakFetched > 1000)
        ) {
          breakBusy = true;
          try {
            const r = await fetch(
              MEDIA_BASE_URL + "/live/" + key + "/personal",
              { credentials: "include", cache: "no-store" },
            );
            if (!r.ok) throw Error();
            breakData = await r.json();
            breakChannel = key;
            breakFetched = Date.now();
          } finally {
            breakBusy = false;
          }
        }
        if (state.activeChannel !== key || livePending || dragging) return;
        renderPrivate(
          rt.personal?.list ||
            (breakChannel === key ? breakData?.videos : null),
          rt.personal?.index ?? breakData?.currentIndex,
          v.currentTime,
        );
      } catch (e) {
        range.disabled = true;
        seekPanel.querySelector("#break-info").hidden = true;
      }
    }, 500);
    const privateMenu = document.createElement("details");
    privateMenu.id = "private-menu";
    privateMenu.hidden = true;
    const privateTitle = document.createElement("summary");
    privateTitle.textContent = "لوحة التحكم الخاصة";
    privateMenu.append(privateTitle, seekPanel);
    document.querySelector(".scene-row").after(privateMenu);
    seekPanel.hidden = false;
    async function personalStep(step, seconds = 0) {
      if (!playbackAllowed || !state.powerOn || livePending) return;
      const key = state.activeChannel,
        rt = getRuntime(key),
        v = getActiveVideo(rt);
      if (!rt || !v) return;
      try {
        if (!rt.personal) {
          const r = await fetch(MEDIA_BASE_URL + "/live/" + key + "/personal", {
            credentials: "include",
            cache: "no-store",
          });
          if (!r.ok) throw Error();
          const data = await r.json();
          if (state.activeChannel !== key || !playbackAllowed) return;
          // Match the current scheduled clip by its schedule offset and duration where possible.
          const list = data.videos;
          const matches = list.filter((x) => x.index === data.currentIndex);
          if (matches.length !== 1) {
            showScreenNotice("تعذر تحديد المقطع الحالي", 2500);
            return;
          }
          rt.personal = { list, index: matches[0].index };
        }
        const p = rt.personal,
          n = p.list.length;
        if (step === "video") {
          const c = p.list[p.index],
            start = c.sourceStart || 0;
          rt.clipSources = [null, MEDIA_BASE_URL + c.videoUrl];
          rt.clipCount = 1;
          selectChannel(
            key,
            1,
            Math.max(start, Math.min(seconds, start + c.durationSeconds - 0.1)),
            true,
          );
          return;
        }
        if (step === "break") {
          const j = episodeBreak(p.list, p.index);
          if (j < 0) return;
          step = j - p.index;
        }
        let idx = (p.index + step + n) % n,
          offset = step
            ? 0
            : Math.max(
                0,
                v.currentTime - (p.list[p.index].sourceStart || 0) + seconds,
              );
        if (!step && offset >= p.list[idx].durationSeconds) {
          idx = (idx + 1) % n;
          offset = 0;
        }
        p.index = idx;
        rt.clipSources = [null, MEDIA_BASE_URL + p.list[idx].videoUrl];
        rt.clipCount = 1;
        selectChannel(key, 1, offset + (p.list[idx].sourceStart || 0), true);
      } catch (e) {
        showScreenNotice("تعذر التحكم في التشغيل", 2500);
      }
    }
    function immersive() {
      return !!(
        document.fullscreenElement ||
        document.webkitFullscreenElement ||
        document.body.matches(
          ".tv-mode-active,.tv-fullscreen-mode,.tv-viewport-mode",
        )
      );
    }
    range.addEventListener("pointerdown", () => {
      dragging = true;
    });
    range.addEventListener("input", () => {
      dragging = true;
      const rt = getRuntime();
      renderPrivate(
        rt?.personal?.list || breakData?.videos,
        rt?.personal?.index ?? breakData?.currentIndex,
        Number(range.value),
        false,
      );
      rangeTime.textContent =
        fmt(Number(range.value)) + " / " + fmt(Number(range.max) + 0.1);
    });
    range.addEventListener("change", async () => {
      if (playbackAllowed && !immersive())
        await personalStep("video", Number(range.value));
      dragging = false;
    });
    range.addEventListener("pointercancel", () => {
      dragging = false;
    });
    seekPanel.onclick = (e) => {
      const b = e.target.closest("button");
      if (!b || !playbackAllowed || immersive()) return;
      if (b.hasAttribute("data-live")) selectChannel(state.activeChannel);
      else if (b.hasAttribute("data-break")) personalStep("break");
      else
        personalStep(Number(b.dataset.step || 0), Number(b.dataset.seek || 0));
    };
    setInterval(() => {
      privateMenu.hidden =
        !(playbackAllowed && state.powerOn && state.activeChannel) ||
        immersive();
      if (privateMenu.hidden) privateMenu.open = false;
      if (!playbackAllowed && getRuntime()?.personal)
        selectChannel(state.activeChannel);
    }, 500);

    function clearHoldFrame() {
      holdFrame.style.display = "none";
    }
    function freezeFrame(v) {
      if (
        holdFrame.style.display !== "none" ||
        !v ||
        v.readyState < 2 ||
        !v.videoWidth
      )
        return;
      try {
        holdFrame.width = v.videoWidth;
        holdFrame.height = v.videoHeight;
        holdFrame.getContext("2d").drawImage(v, 0, 0);
        holdFrame.style.display = "block";
      } catch (e) {}
    }
    let channelSelectionToken = 0;
    function selectChannel(
      channelKey,
      explicitIndex = null,
      synchronizedOffset = null,
      natural = false,
    ) {
      if (!localChannels[baseChannel(channelKey)])
        channelKey = Object.keys(localChannels)[0];
      if (channelKey === "spacepower") channelKey = spEra();
      if (channelKey === "spacetoon" && !LOCAL_MEDIA_MODE) channelKey = stEra();
      if (!ensureReceiverRuntime(channelKey)) return;
      if (/^spacetoon(2003|2005|2008)$/.test(channelKey)) {
        try {
          localStorage.setItem("st-era", channelKey);
        } catch (e) {}
      }
      if (!natural && channelKey.startsWith("spacepower")) {
        try {
          localStorage.setItem("sp-era", channelKey);
        } catch (e) {}
      }
      if (!natural && explicitIndex === null) {
        state.selectedChannel = channelKey;
        document.getElementById("sp-era-options")?.remove();
        syncSpacepowerYearButton();
      }
      if (explicitIndex === null) {
        if (natural && livePending) return;
        const target = getRuntime(channelKey);
        if (target) target.personal = null;
        const token = ++channelSelectionToken;
        if (
          !natural &&
          state.activeChannel &&
          state.activeChannel !== channelKey
        ) {
          const old = getStandbyVideo(getRuntime());
          if (old) {
            old.pause();
            old.removeAttribute("src");
            old.load();
          }
        }
        livePending = true;
        if (natural) {
          freezeFrame(getActiveVideo(getRuntime(channelKey)));
          hideStatic();
        } else clearHoldFrame();
        const wasOff = !state.powerOn;
        if (wasOff) turnTvOn();
        if (wasOff || !state.activeChannel) showStatic();
        getServerClipPosition(channelKey).then((position) => {
          if (token !== channelSelectionToken) return;
          livePending = false;
          if (position?.maintenance) {
            for (const rt of Object.values(channelRuntimes)) {
              rt.isPlaying = false;
              rt.live = null;
              rt.personal = null;
              for (const d of [rt.deckA, rt.deckB]) {
                d.pause();
                d.removeAttribute("src");
                d.load();
              }
            }
            state.activeChannel = channelKey;
            const rt = getRuntime(channelKey);
            rt.live = { maintenance: true, localEndsAt: Date.now() + 15000 };
            clearHoldFrame();
            hideStatic();
            syncVisibleChannelDecks();
            applyVisualVisibility();
            syncNextPreview();
            updateStatusReadout();
            showScreenNotice(
              "القناة تحت الصيانة — سنعود إليكم قريباً",
              2147483647,
            );
            return;
          }
          if (!position) {
            if (natural) {
              const rt = getRuntime(channelKey);
              rt.liveRetryAt = Date.now() + 1500;
            } else
              showScreenNotice("تعذر استقبال البث، يرجى المحاولة مجدداً", 3200);
            return;
          }
          if (screenMessage) screenMessage.classList.add("hidden");
          if (position.live) {
            const rt = getRuntime(channelKey);
            rt.previousLiveId = rt.live?.clipId;
            rt.live = position.live;
            rt.clipCount = 1;
            rt.clipSources = [null, MEDIA_BASE_URL + position.live.videoUrl];
          }
          const rt = getRuntime(channelKey),
            standby = getStandbyVideo(rt),
            previous = getActiveVideo(rt);
          if (
            natural &&
            position.live &&
            standby?.src &&
            standby.src === rt.preparedUrl &&
            standby.readyState >= 2 &&
            rt.preparedId &&
            position.live.clipId === rt.preparedId
          ) {
            previous.pause();
            previous.muted = true;
            rt.activeDeck = rt.activeDeck === "a" ? "b" : "a";
            rt.pendingResumeTime = null;
            rt.isPlaying = true;
            standby.dataset.channel = channelKey;
            standby.dataset.index = "1";
            standby.currentTime = position.offset;
            syncVisibleChannelDecks();
            applyVisualVisibility();
            applyVolumeToDecks();
            standby.play().catch(() => {});
            syncNextPreview();
            rt.preparedUrl = null;
            previous.removeAttribute("src");
            previous.load();
            return;
          }
          selectChannel(channelKey, position.index, position.offset, natural);
        });
        return;
      }
      // Background refreshes must never switch a turned-off TV back on.
      if (!state.powerOn) return;

      const ch = CHANNELS[channelKey];
      const rt = getRuntime(channelKey);
      if (!ch || !rt) return;
      if (rt.clipCount > 0 && Number.isFinite(Number(explicitIndex))) {
        explicitIndex =
          ((((Math.floor(Number(explicitIndex)) - 1) % rt.clipCount) +
            rt.clipCount) %
            rt.clipCount) +
          1;
      }

      const previousChannel = state.activeChannel;
      if (!LOCAL_MEDIA_MODE) {
        for (const key of Object.keys(channelRuntimes)) {
          if (key === channelKey) continue;
          const other = getRuntime(key);
          other.isPlaying = false;
          for (const deck of [other.deckA, other.deckB]) {
            deck.pause();
            deck.removeAttribute("src");
            deck.load();
          }
        }
      }

      const channelActuallyChanged = previousChannel !== channelKey;
      state.activeChannel = channelKey;
      if (!natural) showStatic();
      else hideStatic();
      if (channelActuallyChanged) {
        playTvTransition(previousChannel ? "channel" : "power");
      }

      if (previousChannel && previousChannel !== channelKey) {
        const prevRt = getRuntime(previousChannel);
        const prevActive = getActiveVideo(prevRt);
        if (prevRt && prevActive && prevRt.isPlaying && prevActive.paused) {
          prevActive.play().catch(() => {});
        }
      }

      const activeVid = getActiveVideo(rt);
      const standbyVid = getStandbyVideo(rt);
      const alreadyInitialized = Boolean(
        activeVid && activeVid.dataset.channel === channelKey && activeVid.src,
      );

      if (explicitIndex !== null) {
        rt.currentIndex = explicitIndex;
        rt.isPlaying = true;
        rt.isVideoHidden = false;
        rt.preloadedNextIndex = null;
        rt.pendingResumeTime = Number.isFinite(synchronizedOffset)
          ? synchronizedOffset
          : null;

        if (standbyVid) {
          standbyVid.pause();
          standbyVid.dataset.failed = "false";
          standbyVid.removeAttribute("src");
          standbyVid.load();
        }

        const src = resolveVideoSource(channelKey, explicitIndex, 0);
        activeVid.dataset.channel = channelKey;
        activeVid.dataset.index = String(explicitIndex);
        activeVid.dataset.extAttempt = "0";
        activeVid.dataset.failed = "false";
        if (natural) freezeFrame(activeVid);
        activeVid.src = src;
        activeVid.load();
        activeVid.play().catch(() => {});
        preloadNextVideo(channelKey, explicitIndex);
      } else if (!alreadyInitialized) {
        const startIdx =
          Number.isFinite(rt.currentIndex) && rt.currentIndex >= 1
            ? Math.floor(rt.currentIndex)
            : 1;
        rt.currentIndex = startIdx;
        rt.isPlaying = true;
        rt.isVideoHidden = false;
        rt.preloadedNextIndex = null;

        if (standbyVid) {
          standbyVid.pause();
          standbyVid.dataset.failed = "false";
          standbyVid.removeAttribute("src");
          standbyVid.load();
        }

        const src = resolveVideoSource(channelKey, startIdx, 0);
        activeVid.dataset.channel = channelKey;
        activeVid.dataset.index = String(startIdx);
        activeVid.dataset.extAttempt = "0";
        activeVid.dataset.failed = "false";
        activeVid.src = src;
        activeVid.load();
        activeVid.play().catch(() => {});
        preloadNextVideo(channelKey, startIdx);
      } else {
        rt.isVideoHidden = false;
        if (rt.isPlaying && activeVid.paused) {
          activeVid.play().catch(() => {});
        }
        if (!rt.preloadedNextIndex) {
          preloadNextVideo(channelKey, rt.currentIndex);
        }
      }

      syncVisibleChannelDecks();
      applyVisualVisibility();
      syncNextPreview();
      updateStatusReadout();
      saveBroadcastState();
      if (!natural) showOsd(ch.label, 1);
    }

    function resetAllChannelsFor8AmKsa() {
      const activeKey = state.activeChannel;

      Object.keys(channelRuntimes).forEach((key) => {
        const rt = channelRuntimes[key];
        rt.currentIndex = 1;
        rt.isPlaying = false;
        rt.isVideoHidden = false;
        rt.activeDeck = "a";
        rt.preloadedNextIndex = null;
        rt.heldPreviewPhoto = null;
        rt.lastPlayedMatchedIndex = 0;
        rt.pendingResumeTime = null;

        [rt.deckA, rt.deckB].forEach((deck) => {
          if (!deck) return;
          try {
            deck.pause();
          } catch (err) {}
          deck.dataset.channel = key;
          deck.dataset.index = "1";
          deck.dataset.extAttempt = "0";
          deck.dataset.failed = "false";
          deck.removeAttribute("src");
          deck.load();
          deck.classList.add("hidden");
          deck.style.opacity = "0";
          deck.style.zIndex = "1";
        });
      });

      if (nextPreviewImg) {
        nextPreviewImg.classList.add("opacity-0");
        nextPreviewImg.removeAttribute("src");
      }

      if (videoHiddenMask) {
        videoHiddenMask.classList.add("hidden");
      }

      saveBroadcastState();

      if (activeKey && CHANNELS[activeKey] && state.powerOn) {
        selectChannel(activeKey);
        openReceiver();
      } else {
        updateStatusReadout();
        if (state.powerOn) showScreenNotice("بدأ بث يوم جديد", 3200);
      }
    }

    function handlePlayButton() {
      if (!state.powerOn) return;

      if (!state.activeChannel) {
        selectChannel("spacetoon");
        return;
      }

      const rt = getRuntime();
      const activeVid = getActiveVideo(rt);
      if (!rt || !activeVid) return;

      if (!rt.isPlaying) {
        rt.isPlaying = true;
        rt.isVideoHidden = false;
        activeVid.muted = false;
        setDeckVolume(activeVid, state.volume);
        const p = activeVid.play();
        if (p && typeof p.catch === "function") {
          p.catch(() => {});
        }
        applyVisualVisibility();
        syncNextPreview();
        updateStatusReadout();
        showOsd("PLAY", state.volume);
        preloadNextVideo(state.activeChannel, rt.currentIndex);
        return;
      }

      if (!rt.isVideoHidden) {
        rt.isVideoHidden = true;
        if (activeVid.paused) {
          activeVid.play().catch(() => {});
        }
        applyVolumeToDecks();
        applyVisualVisibility();
        if (osdOverlay) osdOverlay.classList.add("hidden");
        if (screenMessage) screenMessage.classList.add("hidden");
        updateStatusReadout();
      } else {
        rt.isVideoHidden = false;
        if (activeVid.paused) {
          activeVid.play().catch(() => {});
        }
        applyVolumeToDecks();
        applyVisualVisibility();
        syncNextPreview();
        updateStatusReadout();
        showOsd("SHOW VIDEO", state.volume);
      }
    }

    function increaseVolume() {
      if (!state.powerOn) return;
      enableDualMonoAudio();
      const current = getRuntime();
      const supported = current && monoDeckSources.has(getActiveVideo(current));
      state.volume = Math.min(
        supported ? 2 : 1,
        Number((state.volume + 0.08).toFixed(2)),
      );
      applyVolumeToDecks();
      updateStatusReadout();
      showOsd(`VOL ${Math.round(state.volume * 100)}%`, state.volume);
    }

    function decreaseVolume() {
      if (!state.powerOn) return;
      state.volume = Math.max(0, Number((state.volume - 0.08).toFixed(2)));
      applyVolumeToDecks();
      updateStatusReadout();
      showOsd(`VOL ${Math.round(state.volume * 100)}%`, state.volume);
    }

    window.addEventListener("tv-media-renewed", () => {
      if (LOCAL_MEDIA_MODE) return;
      for (const key of Object.keys(channelRuntimes)) {
        const rt = getRuntime(key);
        for (const deck of [rt.deckA, rt.deckB]) {
          if (!deck || !deck.getAttribute("src")) continue;
          const old = deck.src,
            fresh = authorizedMediaUrl(old);
          if (old === fresh) continue;
          const active = deck === getActiveVideo(rt);
          const resume = !deck.paused;
          if (active)
            rt.pendingResumeTime = Number.isFinite(deck.currentTime)
              ? deck.currentTime
              : 0;
          deck.dataset.failed = "false";
          deck.src = fresh;
          deck.load();
          if (resume) deck.play().catch(() => {});
        }
        if (rt.heldPreviewPhoto)
          rt.heldPreviewPhoto.url = authorizedMediaUrl(rt.heldPreviewPhoto.url);
      }
      if (nextPreviewImg && nextPreviewImg.getAttribute("src"))
        nextPreviewImg.src = authorizedMediaUrl(nextPreviewImg.src);
      if (staticVideo && staticVideo.getAttribute("src")) {
        const fresh = authorizedMediaUrl(staticVideo.src);
        if (fresh !== staticVideo.src) {
          const resume = !staticVideo.paused;
          staticVideo.src = fresh;
          staticVideo.load();
          if (resume) staticVideo.play().catch(() => {});
        }
      }
    });
    function attachChannelDeckEvents(channelKey, deckEl, deckName) {
      if (!deckEl) return;

      deckEl.addEventListener("loadedmetadata", () => {
        const rt = getRuntime(channelKey);
        if (!state.powerOn || !rt) return;
        if (rt.activeDeck !== deckName) return;
        applyPendingResumeSeek(deckEl, rt);
      });

      deckEl.addEventListener("ended", () => {
        const rt = getRuntime(channelKey);
        if (!state.powerOn || !rt) return;
        if (rt.activeDeck !== deckName) return;
        swapToPreloadedNext(channelKey);
      });

      deckEl.addEventListener("playing", () => {
        const rt = getRuntime(channelKey);
        if (!state.powerOn || !rt) return;
        if (rt.activeDeck !== deckName) return;
        applyPendingResumeSeek(deckEl, rt);
        if (state.activeChannel === channelKey) {
          hideStatic();
          if (!deckEl.seeking && deckEl.readyState >= 2) clearHoldFrame();
        }
        const deckIdx = parseInt(
          deckEl.dataset.index || String(rt.currentIndex),
          10,
        );
        markVideoIndexPlayed(channelKey, deckIdx);
        saveBroadcastState();
        preloadNextVideo(channelKey, rt.currentIndex);
      });

      deckEl.addEventListener("seeked", () => {
        const rt = getRuntime(channelKey);
        if (
          state.powerOn &&
          state.activeChannel === channelKey &&
          rt.activeDeck === deckName &&
          !deckEl.paused &&
          deckEl.readyState >= 2
        )
          clearHoldFrame();
      });
      deckEl.addEventListener("timeupdate", () => {
        const rt = getRuntime(channelKey);
        if (!state.powerOn || !rt) return;
        if (rt.activeDeck !== deckName) return;
        if (!Number.isFinite(deckEl.duration) || deckEl.duration <= 0) return;

        const remaining = deckEl.duration - deckEl.currentTime;
        if (remaining <= 3.0) {
          preloadNextVideo(channelKey, rt.currentIndex);
        }
      });

      deckEl.addEventListener("error", () => {
        if (!LOCAL_MEDIA_MODE) {
          const rt = getRuntime(channelKey);
          if (
            state.powerOn &&
            state.activeChannel === channelKey &&
            rt.activeDeck === deckName &&
            deckEl.getAttribute("src")
          ) {
            rt.liveRetryAt = Date.now() + 1500;
          }
          return;
        }

        const rt = getRuntime(channelKey);
        if (!state.powerOn || !rt) return;

        const chKey = deckEl.dataset.channel || channelKey;
        const idx = parseInt(
          deckEl.dataset.index || String(rt.currentIndex),
          10,
        );
        const attempt = parseInt(deckEl.dataset.extAttempt || "0", 10);
        const ch = CHANNELS[chKey];

        deckEl.dataset.failed = "true";

        if (rt.activeDeck === deckName) {
          if (idx > 1) {
            rt.maxClipIndex = Math.min(rt.maxClipIndex || 999, idx - 1);
          }
          if (idx === 1) {
            stopSequenceCleanly(chKey, "البث غير متاح حالياً");
          } else {
            rt.currentIndex = 1;
            rt.pendingResumeTime = null;
            deckEl.dataset.index = "1";
            deckEl.dataset.extAttempt = "0";
            deckEl.dataset.failed = "false";
            deckEl.src = resolveVideoSource(chKey, 1, 0);
            deckEl.load();
            if (rt.isPlaying) {
              deckEl.play().catch(() => {});
            }
          }
        }
      });
    }

    Object.keys(channelRuntimes).forEach((key) => {
      const rt = channelRuntimes[key];
      attachChannelDeckEvents(key, rt.deckA, "a");
      attachChannelDeckEvents(key, rt.deckB, "b");
    });

    function bindClick(id, handler) {
      const el = document.getElementById(id);
      if (!el) return null;
      el.addEventListener("click", () => handler(el));
      return el;
    }

    const staticMuteButton = document.getElementById("tv-btn-static-mute");

    function updateStaticMuteButton() {
      staticMuteButton.textContent = staticMuted
        ? "تشغيل صوت التشويش"
        : "كتم صوت التشويش";
    }

    updateStaticMuteButton();
    bindClick("tv-btn-static-mute", () => {
      staticMuted = !staticMuted;
      syncStaticAudio();
      updateStaticMuteButton();
      try {
        window.localStorage.setItem(staticMuteStorageKey, String(staticMuted));
      } catch (error) {}
    });

    bindClick("btn-vol-plus", (el) => {
      pulseButton(el);
      playTactileClick(680);
      increaseVolume();
    });

    bindClick("btn-vol-minus", (el) => {
      pulseButton(el);
      playTactileClick(420);
      decreaseVolume();
    });

    bindClick("btn-play-toggle", (el) => {
      pulseButton(el);
      toggleTvPower();
    });

    bindClick("btn-spacetoon", (el) => {
      pulseButton(el);
      playTactileClick(620);
      selectChannel("spacetoon");
    });

    bindClick("btn-mbc3", (el) => {
      pulseButton(el);
      playTactileClick(650);
      selectChannel("mbc3");
    });

    bindClick("btn-arteenz", (el) => {
      pulseButton(el);
      playTactileClick(600);
      selectChannel("arteenz");
    });

    bindClick("btn-ajial", (el) => {
      pulseButton(el);
      playTactileClick(640);
      selectChannel("ajial");
    });
    bindClick("btn-jatfal", (el) => {
      pulseButton(el);
      playTactileClick(640);
      selectChannel("jatfal");
    });
    function spEraMenu(anchor, choose) {
      var old = document.getElementById("sp-era-options");
      if (old) {
        old.remove();
        return;
      }
      var menu = document.createElement("div");
      menu.id = "sp-era-options";
      menu.dir = "rtl";
      menu.style.cssText =
        "position:fixed;z-index:2147483646;background:#14243b;border:1px solid #e9cc59;border-radius:8px;padding:6px;min-width:145px;color:white";
      var r = anchor.getBoundingClientRect();
      menu.style.left = Math.max(4, Math.min(r.left, innerWidth - 165)) + "px";
      menu.style.top =
        Math.max(4, Math.min(r.bottom + 5, innerHeight - 150)) + "px";
      [
        ["spacepower2008", "2010"],
        ["spacepower2011", "2011"],
        ["spacepowertest", "التجريبية"],
      ].forEach(function (item) {
        var b = document.createElement("button");
        b.textContent = item[1];
        b.style.cssText =
          "display:block;width:100%;padding:8px;background:#253650;color:white;border:0;margin:2px 0;border-radius:4px";
        b.onclick = function () {
          try {
            localStorage.setItem("sp-era", item[0]);
          } catch (e) {}
          menu.remove();
          choose(item[0]);
        };
        menu.appendChild(b);
      });
      document.body.appendChild(menu);
    }
    function spEra() {
      try {
        var e = localStorage.getItem("sp-era");
        if (
          ["spacepower2011", "spacepower2008", "spacepowertest"].indexOf(e) >= 0
        )
          return e;
      } catch (e) {}
      return "spacepower2011";
    }
    bindClick("btn-spacepower", (el) => {
      pulseButton(el);
      playTactileClick(640);
      selectChannel(spEra());
    });

    bindClick("btn-spacepower-year", (el) => {
      selectChannel(spEra());
    });
    bindClick("tv-btn-vol-up", () => {
      playTactileClick(660);
      increaseVolume();
    });

    bindClick("tv-btn-vol-down", () => {
      playTactileClick(430);
      decreaseVolume();
    });

    function stEra() {
      try {
        const e = localStorage.getItem("st-era");
        if (/^spacetoon(2003|2005|2008)$/.test(e)) return e;
      } catch (e) {}
      return "spacetoon2003";
    }
    function baseChannel(c) {
      return /^spacetoon/.test(c || "")
        ? "spacetoon"
        : /^spacepower/.test(c || "")
          ? "spacepower"
          : c;
    }
    let registry = Object.entries(localChannels).map(([id, c]) => ({
      id,
      name: c.label,
    }));
    function ensureReceiverRuntime(key) {
      if (channelRuntimes[key]) return true;
      const base = baseChannel(key);
      const entry = registry.find((r) => r.id === key);
      if (
        !/^spacetoon(2003|2005|2008)$/.test(key) &&
        !(entry && /^fn(?:[a-f0-9]{2}){1,500}$/.test(key))
      )
        return false;
      CHANNELS[key] = { key, label: entry?.name || "SPACETOON", folder: key };
      const template = document.getElementById("ch-spacetoon-a");
      for (const d of ["a", "b"]) {
        const v = template.cloneNode(false);
        v.id = "ch-" + key + "-" + d;
        v.removeAttribute("src");
        v.classList.add("hidden", "opacity-0");
        template.parentNode.appendChild(v);
      }
      const rt = (channelRuntimes[key] = createChannelRuntime(key));
      attachChannelDeckEvents(key, rt.deckA, "a");
      attachChannelDeckEvents(key, rt.deckB, "b");
      return true;
    }
    const receiver = document.createElement("div");
    receiver.dir = "rtl";
    receiver.style.cssText =
      "display:none;position:absolute;z-index:2147483646;left:12%;top:10%;width:76%;max-height:80%;overflow:hidden;background:#071c75;color:white;border:3px ridge #b8c4e2;font:bold clamp(11px,2vw,24px) Tahoma,Arial,sans-serif;box-shadow:3px 4px 0 #000";
    document.getElementById("ch-spacetoon-a").parentNode.appendChild(receiver);
    let selected = 0,
      menuGeneration = 0;
    function closeReceiver() {
      menuGeneration++;
      receiver.style.display = "none";
    }
    function renderReceiver() {
      receiver.replaceChildren();
      const h = document.createElement("div");
      h.textContent = "قائمة القنوات";
      h.style.cssText =
        "background:#c5c8d3;color:#101c50;text-align:center;padding:.35em";
      receiver.append(h);
      const list = document.createElement("div");
      list.style.cssText = "max-height:45vh;overflow:auto";
      receiver.append(list);
      registry.forEach((r, i) => {
        const row = document.createElement("div");
        row.style.cssText =
          "padding:.25em .7em;" +
          (i === selected ? "background:#e9d44b;color:#101b51" : "");
        row.textContent = String(i + 1).padStart(3, "0") + "   " + r.name;
        row.onclick = () => {
          closeReceiver();
          selectChannel(r.id);
        };
        list.append(row);
      });
      const f = document.createElement("div");
      f.textContent = "▲ ▼   OK تأكيد   EXIT خروج";
      f.style.cssText =
        "background:#153da0;text-align:center;font-size:.7em;padding:.3em";
      receiver.append(f);
    }
    async function openReceiver() {
      if (!state.powerOn) return;
      selected = Math.max(
        0,
        registry.findIndex((r) => r.id === baseChannel(state.activeChannel)),
      );
      receiver.style.display = "block";
      renderReceiver();
      const g = ++menuGeneration;
      try {
        const res = await fetch(MEDIA_BASE_URL + "/channels", {
          credentials: "include",
          cache: "no-store",
        });
        const data = await res.json();
        if (g !== menuGeneration || !res.ok || !Array.isArray(data)) return;
        const valid = data.filter(
          (r) =>
            r &&
            typeof r.name === "string" &&
            (/^(spacetoon|spacepower|arteenz|mbc3|ajial|jatfal)$/.test(r.id) ||
              /^fn(?:[a-f0-9]{2}){1,500}$/.test(r.id)),
        );
        if (valid.length) {
          const old = registry[selected]?.id;
          registry = valid;
          selected = Math.max(
            0,
            registry.findIndex((r) => r.id === old),
          );
          renderReceiver();
        }
      } catch (e) {}
    }
    function receiverCommand(msg) {
      if (msg.type === "menu") {
        openReceiver();
        return true;
      }
      if (msg.type === "exit") {
        closeReceiver();
        return true;
      }
      if (msg.type === "navigate" || msg.type === "ok") {
        if (receiver.style.display === "none") return true;
        if (msg.type === "ok") {
          const key = registry[selected].id;
          closeReceiver();
          selectChannel(key);
        } else if (["up", "down", "left", "right"].includes(msg.direction)) {
          selected =
            (selected +
              (["up", "left"].includes(msg.direction) ? -1 : 1) +
              registry.length) %
            registry.length;
          renderReceiver();
        }
        return true;
      }
      return false;
    }
    const CHANNEL_ORDER = Object.keys(localChannels);

    function changeTelevisionChannel(direction) {
      const currentPosition = CHANNEL_ORDER.indexOf(
        baseChannel(state.activeChannel),
      );
      let nextPosition;
      if (currentPosition === -1) {
        nextPosition = direction > 0 ? 0 : CHANNEL_ORDER.length - 1;
      } else {
        nextPosition =
          (currentPosition + direction + CHANNEL_ORDER.length) %
          CHANNEL_ORDER.length;
      }
      // Channel buttons change the station only. They never change the
      // current video number within a station.
      if (CHANNEL_ORDER[nextPosition] === "spacepower") {
        selectChannel(spEra());
      } else selectChannel(CHANNEL_ORDER[nextPosition]);
    }

    bindClick("tv-btn-ch-up", () => {
      playTactileClick(590);
      changeTelevisionChannel(1);
    });

    bindClick("tv-btn-ch-down", () => {
      playTactileClick(490);
      changeTelevisionChannel(-1);
    });

    bindClick("tv-btn-menu", () => {
      playTactileClick(520);
      if (state.powerOn) {
        showOsd("بدأ بث يوم جديد", state.volume);
      }
    });

    function toggleTvPower() {
      if (state.powerOn) {
        playPowerSound(false);
        state.powerOn = false;
        clearHoldFrame();
        livePending = false;
        channelSelectionToken++; // cancel any channel load still waiting on the server
        Object.keys(channelRuntimes).forEach((key) => {
          const rt = channelRuntimes[key];
          [rt.deckA, rt.deckB].forEach((deck) => {
            if (!deck) return;
            try {
              deck.pause();
            } catch (error) {}
          });
        });
        if (tvTuningOverlay)
          tvTuningOverlay.classList.remove("is-tuning", "is-powering-on");
        const tvStage = document.querySelector(".tv-stage");
        if (tvStage) tvStage.classList.add("is-powered-off");
        if (videoHiddenMask) videoHiddenMask.classList.add("hidden");
        hideStatic();
        const powerBtn = document.getElementById("tv-btn-power");
        if (powerBtn) powerBtn.setAttribute("aria-label", "Turn TV on");
        updateStatusReadout();
        showScreenNotice("TV POWER OFF", 1800);
        saveBroadcastState();
        return;
      }

      turnTvOn();
      showStatic();
      if (state.activeChannel && CHANNELS[state.activeChannel]) {
        selectChannel(state.activeChannel);
      } else {
        selectChannel("spacetoon");
      }
    }

    bindClick("tv-btn-power", (el) => {
      pulseButton(el);
      toggleTvPower();
    });

    bindClick("tv-btn-fullscreen", (el) => {
      playTactileClick(540);
      const isFullscreen = document.body.classList.toggle("tv-fullscreen-mode");
      el.textContent = isFullscreen ? "خروج" : "ملء الشاشة";
    });

    const tvStage = document.querySelector(".tv-stage");

    function setViewportTvMode(isActive) {
      tvStage.classList.toggle("is-viewport-tv-mode", isActive);
      document.body.classList.toggle("tv-viewport-mode", isActive);
      updateTvModeButton();
      if (isActive) {
        revealExit();
        document
          .getElementById("tv-viewport-exit")
          .focus({ preventScroll: true });
      } else {
        document
          .getElementById("tv-btn-tv-mode")
          .focus({ preventScroll: true });
      }
    }

    let exitTimer;
    const exitBtn = document.getElementById("tv-viewport-exit");
    function revealExit() {
      if (!tvStage.classList.contains("is-viewport-tv-mode")) return;
      exitBtn.classList.remove("quiet-exit");
      clearTimeout(exitTimer);
      exitTimer = setTimeout(() => exitBtn.classList.add("quiet-exit"), 5000);
    }
    ["pointermove", "touchstart", "keydown"].forEach((e) =>
      document.addEventListener(e, revealExit, { passive: true }),
    );
    document.addEventListener("tv-mode-change", revealExit);
    document
      .getElementById("tv-viewport-exit")
      .addEventListener("click", () => {
        setViewportTvMode(false);
      });
    document.addEventListener("keydown", (event) => {
      if (
        event.key === "Escape" &&
        tvStage.classList.contains("is-viewport-tv-mode")
      ) {
        setViewportTvMode(false);
      }
    });

    bindClick("tv-btn-tv-mode", async () => {
      playTactileClick(620);
      if (tvStage.classList.contains("is-viewport-tv-mode")) {
        setViewportTvMode(false);
        return;
      }
      const fullscreenElement =
        document.fullscreenElement || document.webkitFullscreenElement;

      if (fullscreenElement) {
        try {
          if (document.exitFullscreen) await document.exitFullscreen();
          else if (document.webkitExitFullscreen)
            document.webkitExitFullscreen();
        } catch (error) {
          console.warn("Could not exit TV Mode:", error);
        }
        return;
      }

      const activeVideo = getActiveVideo();
      if (
        !activeVideo ||
        activeVideo.classList.contains("hidden") ||
        !tvStage
      ) {
        showScreenNotice("البث غير متاح حالياً", 2200);
        return;
      }

      try {
        document.body.classList.add("tv-mode-active");
        document.dispatchEvent(new Event("tv-mode-change"));

        // Fullscreen the TV cabinet, not the video element. The video stays
        // inline, so Chrome does not switch to its native video fullscreen UI.
        if (tvStage.requestFullscreen) {
          await tvStage.requestFullscreen({ navigationUI: "hide" });
        } else if (tvStage.webkitRequestFullscreen) {
          tvStage.webkitRequestFullscreen();
        } else {
          setViewportTvMode(true);
        }
      } catch (error) {
        console.warn("Could not enter TV Mode:", error);
        setViewportTvMode(true);
      }
    });

    function updateTvModeButton() {
      const button = document.getElementById("tv-btn-tv-mode");
      const fullscreenElement =
        document.fullscreenElement || document.webkitFullscreenElement;
      const isActive =
        fullscreenElement === tvStage ||
        tvStage.classList.contains("is-viewport-tv-mode");
      if (button)
        button.textContent = isActive ? "خروج من التلفاز" : "وضع التلفاز";
      document.body.classList.toggle("tv-mode-active", isActive);
      document.dispatchEvent(new Event("tv-mode-change"));
    }
    document.addEventListener("fullscreenchange", updateTvModeButton);
    document.addEventListener("webkitfullscreenchange", updateTvModeButton);

    // Prevent the ordinary right-click video menu from appearing in TV Mode.
    document.addEventListener("contextmenu", (event) => {
      if (event.target instanceof HTMLVideoElement) event.preventDefault();
    });

    state.currentBroadcastDayKey = getKsaTimeInfo().broadcastDayKey;
    // Every visitor joins the same wall-clock schedule; localStorage is not
    // allowed to restore a private clip number or playback timestamp.
    Object.keys(channelRuntimes).forEach((key) => {
      const rt = channelRuntimes[key];
      rt.currentIndex = 1;
      rt.pendingResumeTime = null;
    });

    setInterval(() => {
      if (LOCAL_MEDIA_MODE || !state.powerOn || !state.activeChannel) return;
      const rt = getRuntime();
      if (!rt || livePending) return;
      if (rt.personal) {
        const c = rt.personal.list[rt.personal.index],
          v = getActiveVideo(rt);
        if (
          c &&
          v &&
          !v.seeking &&
          v.currentTime >= (c.sourceStart || 0) + c.durationSeconds - 0.15
        )
          personalStep(1);
        return;
      }
      if (!rt.live) return;
      if (rt.live.maintenance) {
        if (Date.now() >= rt.live.localEndsAt)
          selectChannel(state.activeChannel);
        return;
      }
      preloadNextVideo(state.activeChannel, rt.currentIndex);
      const active = getActiveVideo(rt);
      if (
        (rt.liveRetryAt && Date.now() >= rt.liveRetryAt) ||
        Date.now() >= rt.live.localEndsAt
      ) {
        rt.liveRetryAt = 0;
        rt.live.localEndsAt = Date.now() + 5000;
        selectChannel(state.activeChannel, null, null, true);
      }
    }, 500);

    setInterval(() => {
      const { broadcastDayKey } = getKsaTimeInfo();
      if (
        state.currentBroadcastDayKey &&
        broadcastDayKey !== state.currentBroadcastDayKey
      ) {
        state.currentBroadcastDayKey = broadcastDayKey;
        if (LOCAL_MEDIA_MODE) resetAllChannelsFor8AmKsa();
        // Continuous broadcast: do not interrupt a playing clip at midnight reset.
        return;
      }
      state.currentBroadcastDayKey = broadcastDayKey;
      updateStatusReadout();
    }, 1000);

    // Rejoin live after leaving the page, not on ordinary fullscreen changes.
    let away = false;
    function rejoinOnReturn() {
      if (!away || document.hidden) return;
      away = false;
      if (
        !LOCAL_MEDIA_MODE &&
        state.powerOn &&
        state.activeChannel &&
        !getRuntime()?.personal
      )
        selectChannel(state.activeChannel);
    }
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) away = true;
      else rejoinOnReturn();
    });
    window.addEventListener("pagehide", () => {
      away = true;
    });
    window.addEventListener("pageshow", (e) => {
      if (e.persisted) {
        away = true;
        rejoinOnReturn();
      }
    });

    applyVolumeToDecks();
    updateStatusReadout();
  })();

  (function () {
    "use strict";

    const canvas = document.getElementById("space-warp-bg");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const cloudCanvas = document.createElement("canvas");
    const cloudCtx = cloudCanvas.getContext("2d");

    const grainCanvas = document.createElement("canvas");
    grainCanvas.width = 128;
    grainCanvas.height = 128;
    const grainCtx = grainCanvas.getContext("2d");
    let grainPattern = null;

    function buildGrainPattern() {
      if (!grainCtx) return;
      const imgData = grainCtx.createImageData(
        grainCanvas.width,
        grainCanvas.height,
      );
      const data = imgData.data;
      for (let i = 0; i < data.length; i += 4) {
        const v = Math.random() > 0.5 ? 235 : 20;
        data[i] = v;
        data[i + 1] = v;
        data[i + 2] = Math.min(255, v + 25);
        data[i + 3] = Math.floor(Math.random() * 14);
      }
      grainCtx.putImageData(imgData, 0, 0);
      grainPattern = ctx.createPattern(grainCanvas, "repeat");
    }

    buildGrainPattern();

    let width = 0;
    let height = 0;
    let dpr = 1;
    let cx = 0;
    let cy = 0;
    let maxRadius = 1;

    const STREAK_COUNT = 115;
    const HALO_STAR_COUNT = 16;
    const DUST_STAR_COUNT = 45;

    const streaks = [];
    const haloStars = [];
    const dustStars = [];

    function resetStreak(s, randomProgress = false) {
      const angle = Math.random() * Math.PI * 2;
      s.angle = angle;
      s.cos = Math.cos(angle);
      s.sin = Math.sin(angle);
      s.t = randomProgress ? Math.random() : Math.pow(Math.random(), 2.2);
      s.speed = 0.0022 + Math.random() * 0.0036;
      s.thickness = 0.75 + Math.random() * 1.45;
      s.streakLenRatio = 0.03 + Math.random() * 0.085;
      s.alphaPeak = 0.25 + Math.random() * 0.55;
      s.tint = Math.random() > 0.22 ? "238, 242, 255" : "196, 181, 253";
    }

    function initStars() {
      streaks.length = 0;
      for (let i = 0; i < STREAK_COUNT; i++) {
        const s = {};
        resetStreak(s, true);
        streaks.push(s);
      }

      haloStars.length = 0;
      for (let i = 0; i < HALO_STAR_COUNT; i++) {
        const angle =
          (i / HALO_STAR_COUNT) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
        const distRatio = 0.14 + Math.random() * 0.42;
        haloStars.push({
          angle,
          distRatio,
          radius: 1.6 + Math.random() * 2.2,
          haloScale: 14 + Math.random() * 18,
          phase: Math.random() * Math.PI * 2,
          pulseSpeed: 0.0014 + Math.random() * 0.0018,
          driftAngleSpeed: (Math.random() - 0.5) * 0.000045,
        });
      }

      dustStars.length = 0;
      for (let i = 0; i < DUST_STAR_COUNT; i++) {
        dustStars.push({
          xRatio: Math.random(),
          yRatio: Math.random(),
          r: 0.7 + Math.random() * 1.2,
          phase: Math.random() * Math.PI * 2,
          twinkleSpeed: 0.002 + Math.random() * 0.0025,
        });
      }
    }

    const nebulaPuffs = [
      {
        ox: 0.0,
        oy: 0.0,
        rx: 0.34,
        ry: 0.26,
        color: "112, 102, 214",
        alpha: 0.26,
        pSpeed: 0.0007,
        phase: 0.2,
      },
      {
        ox: -0.11,
        oy: -0.06,
        rx: 0.24,
        ry: 0.19,
        color: "129, 118, 228",
        alpha: 0.22,
        pSpeed: 0.0009,
        phase: 1.4,
      },
      {
        ox: 0.12,
        oy: 0.05,
        rx: 0.25,
        ry: 0.2,
        color: "98, 92, 198",
        alpha: 0.22,
        pSpeed: 0.0008,
        phase: 2.7,
      },
      {
        ox: 0.03,
        oy: -0.11,
        rx: 0.21,
        ry: 0.16,
        color: "145, 134, 238",
        alpha: 0.18,
        pSpeed: 0.0011,
        phase: 4.1,
      },
      {
        ox: -0.04,
        oy: 0.11,
        rx: 0.22,
        ry: 0.17,
        color: "78, 76, 178",
        alpha: 0.24,
        pSpeed: 0.0006,
        phase: 5.2,
      },
      {
        ox: 0.0,
        oy: 0.01,
        rx: 0.14,
        ry: 0.12,
        color: "165, 156, 248",
        alpha: 0.16,
        pSpeed: 0.0012,
        phase: 0.9,
      },
    ];

    const darkVoids = [
      { ox: -0.04, oy: 0.01, r: 0.065, alpha: 0.26, phase: 1.1 },
      { ox: 0.06, oy: -0.02, r: 0.055, alpha: 0.24, phase: 2.6 },
      { ox: -0.01, oy: 0.07, r: 0.06, alpha: 0.22, phase: 4.0 },
    ];

    function renderNebulaBuffer(timeMs) {
      if (!cloudCtx || cloudCanvas.width === 0 || cloudCanvas.height === 0)
        return;

      const w = cloudCanvas.width;
      const h = cloudCanvas.height;
      cloudCtx.clearRect(0, 0, w, h);

      const baseCx = w * 0.5;
      const baseCy = h * 0.5;
      const minDim = Math.min(w, h);

      cloudCtx.save();
      cloudCtx.globalCompositeOperation = "lighter";

      for (let i = 0; i < nebulaPuffs.length; i++) {
        const p = nebulaPuffs[i];
        const breath = 1 + Math.sin(timeMs * p.pSpeed + p.phase) * 0.07;
        const driftX = Math.cos(timeMs * 0.00022 + p.phase) * w * 0.025;
        const driftY = Math.sin(timeMs * 0.00028 + p.phase * 1.3) * h * 0.025;

        const px = baseCx + p.ox * w + driftX;
        const py = baseCy + p.oy * h + driftY;
        const radX = Math.max(10, p.rx * minDim * breath);
        const radY = Math.max(10, p.ry * minDim * breath);

        cloudCtx.save();
        cloudCtx.translate(px, py);
        cloudCtx.scale(radX / radY, 1);

        const grad = cloudCtx.createRadialGradient(
          0,
          0,
          radY * 0.05,
          0,
          0,
          radY,
        );
        const pulseAlpha =
          p.alpha * (0.9 + Math.sin(timeMs * p.pSpeed * 1.4 + p.phase) * 0.1);
        grad.addColorStop(0, `rgba(${p.color}, ${pulseAlpha.toFixed(3)})`);
        grad.addColorStop(
          0.55,
          `rgba(${p.color}, ${(pulseAlpha * 0.45).toFixed(3)})`,
        );
        grad.addColorStop(1, `rgba(${p.color}, 0)`);

        cloudCtx.fillStyle = grad;
        cloudCtx.beginPath();
        cloudCtx.arc(0, 0, radY, 0, Math.PI * 2);
        cloudCtx.fill();
        cloudCtx.restore();
      }

      cloudCtx.restore();

      cloudCtx.save();
      cloudCtx.globalCompositeOperation = "source-atop";
      for (let i = 0; i < darkVoids.length; i++) {
        const dv = darkVoids[i];
        const vx =
          baseCx +
          dv.ox * w +
          Math.sin(timeMs * 0.00025 + dv.phase) * w * 0.015;
        const vy =
          baseCy + dv.oy * h + Math.cos(timeMs * 0.0002 + dv.phase) * h * 0.015;
        const vr = Math.max(
          8,
          dv.r * minDim * (1 + Math.cos(timeMs * 0.0008 + dv.phase) * 0.08),
        );

        const vGrad = cloudCtx.createRadialGradient(
          vx,
          vy,
          vr * 0.1,
          vx,
          vy,
          vr,
        );
        vGrad.addColorStop(0, `rgba(10, 18, 72, ${dv.alpha})`);
        vGrad.addColorStop(1, "rgba(10, 18, 72, 0)");

        cloudCtx.fillStyle = vGrad;
        cloudCtx.beginPath();
        cloudCtx.arc(vx, vy, vr, 0, Math.PI * 2);
        cloudCtx.fill();
      }
      cloudCtx.restore();
    }

    function resizeSpaceCanvas() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;

      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      cloudCanvas.width = Math.max(1, Math.floor(width * 0.5));
      cloudCanvas.height = Math.max(1, Math.floor(height * 0.5));

      cx = width * 0.5;
      cy = height * 0.5;
      maxRadius = Math.hypot(cx, cy) * 1.12;
    }

    let lastTime = performance.now();
    let lastNebulaRender = 0;
    let animationFrameId = null;

    function drawFrame(now) {
      animationFrameId = null;
      if (document.body.classList.contains("tv-mode-active")) return;
      const dt = Math.min(50, now - lastTime);
      lastTime = now;

      const bgGrad = ctx.createRadialGradient(
        cx,
        cy,
        maxRadius * 0.04,
        cx,
        cy,
        maxRadius,
      );
      bgGrad.addColorStop(0, "#122470");
      bgGrad.addColorStop(0.45, "#0a1b5e");
      bgGrad.addColorStop(0.82, "#061040");
      bgGrad.addColorStop(1, "#040a2c");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      if (now - lastNebulaRender >= 32) {
        renderNebulaBuffer(now);
        lastNebulaRender = now;
      }
      ctx.save();
      ctx.filter = "blur(18px)";
      ctx.drawImage(cloudCanvas, 0, 0, width, height);
      ctx.restore();

      for (let i = 0; i < dustStars.length; i++) {
        const ds = dustStars[i];
        const twinkle =
          0.25 +
          0.45 * (0.5 + 0.5 * Math.sin(now * ds.twinkleSpeed + ds.phase));
        ctx.fillStyle = `rgba(218, 224, 255, ${twinkle.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(ds.xRatio * width, ds.yRatio * height, ds.r, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.save();
      ctx.lineCap = "round";
      for (let i = 0; i < streaks.length; i++) {
        const s = streaks[i];
        s.t += s.speed * (dt / 16.67);
        if (s.t >= 1) {
          resetStreak(s, false);
        }

        const easedHead = Math.pow(s.t, 1.85);
        const tailProgress = Math.max(
          0,
          s.t - s.streakLenRatio * (0.35 + s.t * 1.35),
        );
        const easedTail = Math.pow(tailProgress, 1.85);

        const rHead = easedHead * maxRadius;
        const rTail = easedTail * maxRadius;

        if (rHead < 4) continue;

        const x1 = cx + s.cos * rTail;
        const y1 = cy + s.sin * rTail;
        const x2 = cx + s.cos * rHead;
        const y2 = cy + s.sin * rHead;

        const fadeIn = Math.min(1, s.t / 0.14);
        const fadeOut = s.t > 0.8 ? Math.max(0, (1 - s.t) / 0.2) : 1;
        const alpha = s.alphaPeak * fadeIn * fadeOut;

        ctx.strokeStyle = `rgba(${s.tint}, ${alpha.toFixed(3)})`;
        ctx.lineWidth = Math.max(0.5, s.thickness * (0.45 + s.t * 0.95));
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
      ctx.restore();

      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < haloStars.length; i++) {
        const hs = haloStars[i];
        hs.angle += hs.driftAngleSpeed * dt;
        const pulse = 0.78 + 0.22 * Math.sin(now * hs.pulseSpeed + hs.phase);
        const dist = hs.distRatio * Math.min(width, height) * 0.72;
        const sx = cx + Math.cos(hs.angle) * dist;
        const sy = cy + Math.sin(hs.angle) * dist;
        const haloR = hs.haloScale * pulse;

        const hGrad = ctx.createRadialGradient(sx, sy, 0.5, sx, sy, haloR);
        hGrad.addColorStop(
          0,
          `rgba(245, 243, 255, ${(0.82 * pulse).toFixed(3)})`,
        );
        hGrad.addColorStop(
          0.22,
          `rgba(196, 181, 253, ${(0.36 * pulse).toFixed(3)})`,
        );
        hGrad.addColorStop(
          0.6,
          `rgba(129, 140, 248, ${(0.12 * pulse).toFixed(3)})`,
        );
        hGrad.addColorStop(1, "rgba(129, 140, 248, 0)");

        ctx.fillStyle = hGrad;
        ctx.beginPath();
        ctx.arc(sx, sy, haloR, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(255, 255, 255, ${(0.92 * pulse).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, hs.radius * pulse, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      if (grainPattern) {
        ctx.save();
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = grainPattern;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
      }

      const vigGrad = ctx.createRadialGradient(
        cx,
        cy,
        Math.min(width, height) * 0.28,
        cx,
        cy,
        maxRadius,
      );
      vigGrad.addColorStop(0, "rgba(2, 6, 28, 0)");
      vigGrad.addColorStop(1, "rgba(2, 5, 24, 0.52)");
      ctx.fillStyle = vigGrad;
      ctx.fillRect(0, 0, width, height);

      animationFrameId = requestAnimationFrame(drawFrame);
    }

    document.addEventListener("tv-mode-change", () => {
      if (document.body.classList.contains("tv-mode-active")) {
        if (animationFrameId !== null) cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
      } else if (animationFrameId === null) {
        lastTime = performance.now();
        animationFrameId = requestAnimationFrame(drawFrame);
      }
    });

    resizeSpaceCanvas();
    initStars();
    renderNebulaBuffer(performance.now());
    window.addEventListener("resize", resizeSpaceCanvas);
    animationFrameId = requestAnimationFrame(drawFrame);
  })();
}

startOriginalTV();
