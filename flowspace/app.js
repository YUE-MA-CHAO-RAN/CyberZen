const STORAGE_KEY = "flowspace.v1";
const state = {
  mode: "rain",
  font: "sans",
  rain: 0.60,
  blur: 6,
  noise: 0.0,
  blend: 0.35,
  channel0: 0,
  minutes: 25,
  deck: "",
  timerRunning: false,
  timerEndsAt: 0
};

const clamp01 = (v) => Math.min(1, Math.max(0, v));

const loadState = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const s = JSON.parse(raw);
    if (s && typeof s === "object") Object.assign(state, s);
  } catch (_) {}
};

let saveHandle = 0;
const queueSave = () => {
  window.clearTimeout(saveHandle);
  saveHandle = window.setTimeout(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
  }, 120);
};

let rainGl = null;
let rainTex = null;
let lastChannel0 = null;
const setIChannel0 = (index) => {
  const i = Number(index) || 0;
  state.channel0 = i;
  const src = `static/image/${i}.png`;
  lastChannel0 = i;
  if (!rainGl || !rainTex) return;
  const img = new Image();
  img.decoding = "async";
  img.onload = () => {
    if (lastChannel0 !== i) return;
    rainGl.bindTexture(rainGl.TEXTURE_2D, rainTex);
    rainGl.pixelStorei(rainGl.UNPACK_FLIP_Y_WEBGL, 1);
    rainGl.texImage2D(rainGl.TEXTURE_2D, 0, rainGl.RGBA, rainGl.RGBA, rainGl.UNSIGNED_BYTE, img);
    rainGl.pixelStorei(rainGl.UNPACK_FLIP_Y_WEBGL, 0);
    rainGl.bindTexture(rainGl.TEXTURE_2D, null);
  };
  img.src = src;
};

const qs = (id) => document.getElementById(id);

const ui = {
  rainCanvas: qs("rain-canvas"),
  snowCanvas: qs("snow-canvas"),
  overlay: qs("bg-overlay"),
  modeRain: qs("mode-rain"),
  modeStar: qs("mode-star"),
  rainyAside: qs("rainy-aside"),
  snowyAcc1: qs("snowy-accents"),
  snowyAcc2: qs("snowy-accents-2"),
  mixer: qs("mixer"),
  openMixer: qs("open-mixer"),
  closeMixer: qs("close-mixer"),
  navMixer: qs("nav-mixer"),
  deck: qs("deck"),
  exportTxt: qs("export-txt"),
  navExport: qs("nav-export"),
  clearLocal: qs("clear-local"),
  timer: qs("timer"),
  timerRing: qs("timer-ring"),
  ctlRain: qs("ctl-rain"),
  ctlBlur: qs("ctl-blur"),
  ctlNoise: qs("ctl-noise"),
  ctlBlend: qs("ctl-blend"),
  valRain: qs("val-rain"),
  valBlur: qs("val-blur"),
  valNoise: qs("val-noise"),
  valBlend: qs("val-blend"),
  ctlMinutes: qs("ctl-minutes"),
  ctlStart: qs("ctl-start")
};

const setActiveModeUi = () => {
  const active = state.mode;
  ui.modeRain.classList.toggle("text-primary", active === "rain");
  ui.modeStar.classList.toggle("text-primary", active === "star");
  ui.modeRain.classList.toggle("text-on-surface-variant", active !== "rain");
  ui.modeStar.classList.toggle("text-on-surface-variant", active !== "star");

  ui.rainCanvas.classList.toggle("hidden", active !== "rain");
  ui.snowCanvas.classList.toggle("hidden", active !== "star");

  ui.rainyAside.classList.toggle("hidden", active !== "rain");
  ui.snowyAcc1.classList.toggle("hidden", active !== "star");
  ui.snowyAcc2.classList.toggle("hidden", active !== "star");
};

const applyBlur = () => {
  const px = Math.round(state.blur);
  const f = `blur(${px}px) saturate(1.05)`;
  ui.snowCanvas.style.filter = f;
  ui.rainCanvas.style.filter = "none";
  ui.overlay.style.backdropFilter = state.mode === "star" ? `blur(${Math.max(0, px - 2)}px)` : "none";
};

const setDeckFont = () => {
  ui.deck.classList.remove("font-hand", "font-serif", "font-sans", "font-body-md");
  ui.deck.classList.add(`font-${state.font}`);
  ui.deck.classList.add("text-body-lg");
};

const openMixer = () => {
  ui.mixer.classList.remove("hidden");
};
const closeMixer = () => {
  ui.mixer.classList.add("hidden");
};

const downloadTxt = () => {
  const blob = new Blob([ui.deck.value || ""], { type: "text/plain;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "flowspace.txt";
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(a.href), 500);
};

const clearAll = () => {
  try { localStorage.removeItem(STORAGE_KEY); } catch (_) {}
  state.deck = "";
  ui.deck.value = "";
  state.timerRunning = false;
  state.timerEndsAt = 0;
  queueSave();
};

let audioCtx = null;
let noiseNode = null;
let noiseGain = null;
let musicGain = null;
let musicFilter = null;
let musicOscA = null;
let musicOscB = null;

const ensureAudio = async () => {
  if (audioCtx) return;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  audioCtx = new Ctx();

  noiseGain = audioCtx.createGain();
  noiseGain.gain.value = 0;
  musicGain = audioCtx.createGain();
  musicGain.gain.value = 0;
  musicFilter = audioCtx.createBiquadFilter();
  musicFilter.type = "lowpass";
  musicFilter.frequency.value = 1200;
  musicFilter.Q.value = 0.4;

  const bufferSize = 2 * audioCtx.sampleRate;
  const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
  const output = noiseBuffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) output[i] = (Math.random() * 2 - 1) * 0.6;
  noiseNode = audioCtx.createBufferSource();
  noiseNode.buffer = noiseBuffer;
  noiseNode.loop = true;
  noiseNode.connect(noiseGain);

  musicOscA = audioCtx.createOscillator();
  musicOscA.type = "sine";
  musicOscA.frequency.value = 110;
  musicOscB = audioCtx.createOscillator();
  musicOscB.type = "triangle";
  musicOscB.frequency.value = 220;
  const musicMix = audioCtx.createGain();
  musicMix.gain.value = 0.32;
  musicOscA.connect(musicMix);
  musicOscB.connect(musicMix);
  musicMix.connect(musicFilter);
  musicFilter.connect(musicGain);

  const master = audioCtx.createGain();
  master.gain.value = 0.65;
  noiseGain.connect(master);
  musicGain.connect(master);
  master.connect(audioCtx.destination);

  noiseNode.start();
  musicOscA.start();
  musicOscB.start();
};

const applyAudio = async () => {
  await ensureAudio();
  if (!audioCtx) return;
  const n = clamp01(state.noise);
  const b = clamp01(state.blend);
  noiseGain.gain.setTargetAtTime(n * 0.55, audioCtx.currentTime, 0.03);
  musicGain.gain.setTargetAtTime(b * 0.35, audioCtx.currentTime, 0.03);
  const f = 350 + b * 4800;
  musicFilter.frequency.setTargetAtTime(f, audioCtx.currentTime, 0.04);
};

const setTimerProgress = (p) => {
  const pct = Math.round(clamp01(p) * 100);
  ui.timerRing.setAttribute("stroke-dasharray", `${pct} ${100 - pct}`);
};

const startTimer = () => {
  const mins = Math.max(1, Math.min(180, Number(ui.ctlMinutes.value || 25)));
  state.minutes = mins;
  const now = Date.now();
  state.timerRunning = true;
  state.timerEndsAt = now + mins * 60 * 1000;
  queueSave();
};

const toggleTimer = () => {
  if (!state.timerRunning) {
    startTimer();
    return;
  }
  state.timerRunning = false;
  state.timerEndsAt = 0;
  setTimerProgress(0);
  queueSave();
};

const tick = () => {
  if (state.timerRunning && state.timerEndsAt > 0) {
    const now = Date.now();
    const total = state.minutes * 60 * 1000;
    const left = Math.max(0, state.timerEndsAt - now);
    const p = total > 0 ? left / total : 0;
    setTimerProgress(p);
    if (left <= 0) {
      state.timerRunning = false;
      state.timerEndsAt = 0;
      setTimerProgress(0);
      queueSave();
    }
  }
  requestAnimationFrame(tick);
};

const initShaders = () => {
  shaderWebBackground.shade({
    canvas: ui.rainCanvas,
    onInit: (ctx) => {
      const gl = ctx.gl;
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        1,
        1,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        new Uint8Array([16, 20, 28, 255])
      );
      gl.bindTexture(gl.TEXTURE_2D, null);
      ctx.iChannel0 = tex;
      rainGl = gl;
      rainTex = tex;

      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
        gl.bindTexture(gl.TEXTURE_2D, null);
      };
      img.src = `static/image/${Number(state.channel0) || 0}.png`;
    },
    shaders: {
      RainShader: {
        uniforms: {
          iResolution: (gl, loc, ctx) => gl.uniform3f(loc, ctx.width, ctx.height, 1.0),
          iTime: (gl, loc) => gl.uniform1f(loc, performance.now() / 1000),
          iMouse: (gl, loc, ctx) => {
            const t = (performance.now() / 1000) % 102;
            const mx = (t / 102) * ctx.width;
            const my = clamp01(state.rain) * ctx.height;
            gl.uniform4f(loc, mx, my, 1.0, 0.0);
          },
          iChannel0: (gl, loc, ctx) => ctx.texture(loc, ctx.iChannel0),
          uBlur: (gl, loc) => gl.uniform1f(loc, clamp01(state.blur / 20))
        }
      }
    }
  });

  shaderWebBackground.shade({
    canvas: ui.snowCanvas,
    shaders: {
      SnowShader: {
        uniforms: {
          iResolution: (gl, loc, ctx) => gl.uniform2f(loc, ctx.width, ctx.height),
          iTime: (gl, loc) => gl.uniform1f(loc, performance.now() / 1000),
          uAmount: (gl, loc) => gl.uniform1f(loc, state.rain)
        }
      }
    }
  });
};

const syncMixerUi = () => {
  ui.ctlRain.value = String(Math.round(state.rain * 100));
  ui.valRain.textContent = ui.ctlRain.value;
  ui.ctlBlur.value = String(Math.round(state.blur));
  ui.valBlur.textContent = ui.ctlBlur.value;
  ui.ctlNoise.value = String(Math.round(state.noise * 100));
  ui.valNoise.textContent = ui.ctlNoise.value;
  ui.ctlBlend.value = String(Math.round(state.blend * 100));
  ui.valBlend.textContent = ui.ctlBlend.value;
  ui.ctlMinutes.value = String(state.minutes);

  ui.mixer.querySelectorAll("[data-channel0]").forEach((btn) => {
    const v = Number(btn.getAttribute("data-channel0"));
    btn.classList.toggle("text-primary", v === Number(state.channel0));
    btn.classList.toggle("text-on-surface-variant", v !== Number(state.channel0));
  });
};

document.addEventListener("DOMContentLoaded", () => {
  loadState();
  ui.deck.value = state.deck || "";
  ui.ctlMinutes.value = String(state.minutes || 25);

  initShaders();
  setActiveModeUi();
  applyBlur();
  setDeckFont();
  syncMixerUi();

  ui.modeRain.addEventListener("click", () => {
    state.mode = "rain";
    setActiveModeUi();
    applyBlur();
    queueSave();
  });
  ui.modeStar.addEventListener("click", () => {
    state.mode = "star";
    setActiveModeUi();
    applyBlur();
    queueSave();
  });

  ui.openMixer.addEventListener("click", async () => {
    openMixer();
    await applyAudio();
  });
  ui.navMixer.addEventListener("click", async () => {
    openMixer();
    await applyAudio();
  });
  ui.closeMixer.addEventListener("click", () => closeMixer());

  ui.deck.addEventListener("input", () => {
    state.deck = ui.deck.value;
    queueSave();
  });

  ui.exportTxt.addEventListener("click", () => downloadTxt());
  ui.navExport.addEventListener("click", () => downloadTxt());
  ui.clearLocal.addEventListener("click", () => clearAll());

  ui.timer.addEventListener("click", () => toggleTimer());
  ui.ctlStart.addEventListener("click", () => startTimer());

  ui.ctlRain.addEventListener("input", () => {
    state.rain = clamp01(Number(ui.ctlRain.value) / 100);
    ui.valRain.textContent = ui.ctlRain.value;
    queueSave();
  });
  ui.ctlBlur.addEventListener("input", () => {
    state.blur = Number(ui.ctlBlur.value);
    ui.valBlur.textContent = ui.ctlBlur.value;
    applyBlur();
    queueSave();
  });
  ui.ctlNoise.addEventListener("input", async () => {
    state.noise = clamp01(Number(ui.ctlNoise.value) / 100);
    ui.valNoise.textContent = ui.ctlNoise.value;
    await applyAudio();
    queueSave();
  });
  ui.ctlBlend.addEventListener("input", async () => {
    state.blend = clamp01(Number(ui.ctlBlend.value) / 100);
    ui.valBlend.textContent = ui.ctlBlend.value;
    await applyAudio();
    queueSave();
  });

  ui.mixer.querySelectorAll("[data-channel0]").forEach((btn) => {
    btn.addEventListener("click", () => {
      setIChannel0(btn.getAttribute("data-channel0") || "0");
      syncMixerUi();
      queueSave();
    });
  });

  ui.mixer.querySelectorAll("[data-font]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.font = btn.getAttribute("data-font") || "sans";
      setDeckFont();
      queueSave();
    });
  });

  if (state.timerRunning && state.timerEndsAt > Date.now()) {
    tick();
  } else {
    state.timerRunning = false;
    state.timerEndsAt = 0;
    setTimerProgress(0);
    tick();
  }

  applyAudio().catch(() => {});
});
