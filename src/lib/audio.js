"use client";
// The sound of the night. An original music-box waltz (16 bars, D major
// pentatonic) played by Web Audio bell tines over a soft low drone, with a
// generated reverb. Owns: start (only from the gate tap), mute, the story-time
// level (dip at the candle), pausing while the tab is hidden, and the iPhone
// silent switch. Never starts on its own, never records anything.

const VOLUME = 0.55;
const FADE_IN = 1.6; // seconds, the `heavy` duration
const BEAT = 0.72; // seconds per beat, 3/4 time
const BAR = 3 * BEAT;

// [midi, beats] per bar. Written for this site; not based on any existing tune.
const MELODY = [
  [[74, 1], [69, 1], [71, 1]],
  [[69, 2], [66, 1]],
  [[64, 1], [66, 1], [69, 1]],
  [[71, 3]],
  [[74, 1], [69, 1], [71, 1]],
  [[69, 2], [74, 1]],
  [[76, 1], [74, 1], [71, 1]],
  [[69, 3]],
  [[78, 1], [76, 0.5], [74, 0.5], [76, 1]],
  [[71, 2], [69, 1]],
  [[74, 1], [71, 0.5], [69, 0.5], [66, 1]],
  [[64, 3]],
  [[74, 1], [69, 1], [71, 1]],
  [[69, 1], [66, 1], [64, 1]],
  [[66, 1], [69, 1], [64, 1]],
  [[62, 3]],
];
const BASS = [50, 50, 45, 47, 50, 50, 45, 50, 47, 47, 50, 45, 50, 45, 45, 50];
const CHORD = { 50: [57, 62], 45: [57, 64], 47: [54, 59] };
// Tine partials: [frequency ratio, gain, share of the decay]. The high,
// slightly inharmonic one is the metallic "ping" of a comb.
const PARTIALS = [
  [1, 1, 1],
  [2, 0.3, 0.55],
  [3.01, 0.09, 0.3],
  [5.43, 0.05, 0.1],
];

const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

function silentWavUrl() {
  const samples = 4000; // half a second at 8 kHz, 8-bit mono, all silence
  const bytes = new Uint8Array(44 + samples);
  const view = new DataView(bytes.buffer);
  const text = (at, s) => [...s].forEach((c, i) => bytes.set([c.charCodeAt(0)], at + i));
  text(0, "RIFF");
  view.setUint32(4, 36 + samples, true);
  text(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, 8000, true);
  view.setUint32(28, 8000, true);
  view.setUint16(32, 1, true);
  view.setUint16(34, 8, true);
  text(36, "data");
  view.setUint32(40, samples, true);
  bytes.fill(128, 44);
  return URL.createObjectURL(new Blob([bytes], { type: "audio/wav" }));
}

// Noise under a falling envelope. A running multiply and a tiny xorshift keep
// this to a few milliseconds even on a slow phone (Math.random and ** were
// most of the gate tap's frame).
function reverbImpulse(ctx, seconds = 2.4) {
  const length = Math.round(ctx.sampleRate * seconds);
  const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
  const fall = Math.exp(Math.log(0.001) / length); // -60 dB at the end
  let seed = 0x9e3779b9;
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    let envelope = 1;
    for (let i = 0; i < length; i++) {
      seed ^= seed << 13;
      seed ^= seed >>> 17;
      seed ^= seed << 5;
      data[i] = (seed / 2147483648) * envelope; // seed is a signed 32-bit int
      envelope *= fall;
    }
  }
  return impulse;
}

/** One sound engine per story. Nothing touches the audio hardware until start(). */
export function createSound(music = { kind: "builtin" }) {
  const kind = music?.kind || "builtin";
  let ctx = null;
  let master = null; // mute and fade in
  let fx = null; // the flick: muted with the music, but no fade in
  let level = null; // story-time level x duck
  let bus = null; // all music goes through here
  let started = false;
  let muted = false;
  let storyLevel = 1;
  let duck = 1;
  let timer = null;
  let nextTime = 0;
  let nextBar = 0;
  let media = null;
  let silent = null;
  let silentUrl = null;
  let reverbFrame = 0;
  const drone = [];

  const now = () => ctx.currentTime;
  const applyLevel = () => level?.gain.setTargetAtTime(storyLevel * duck, now(), 0.12);

  function tine(midi, when, velocity) {
    const f = hz(midi);
    const decay = 1.5 + Math.max(0, 80 - midi) * 0.035; // low notes ring longer
    for (const [ratio, gain, share] of PARTIALS) {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      const end = when + decay * share;
      osc.frequency.value = f * ratio;
      env.gain.setValueAtTime(0, when);
      env.gain.linearRampToValueAtTime(velocity * gain, when + 0.004);
      env.gain.exponentialRampToValueAtTime(0.0001, end);
      osc.connect(env).connect(bus);
      osc.start(when);
      osc.stop(end + 0.05);
    }
  }

  function scheduleBar(bar, start) {
    const human = () => (Math.random() - 0.5) * 0.016;
    let beat = 0;
    for (const [midi, beats] of MELODY[bar]) {
      tine(midi, start + beat * BEAT + human(), 0.2 * (0.9 + Math.random() * 0.2));
      beat += beats;
    }
    const bass = BASS[bar];
    tine(bass, start + human(), 0.16);
    const [a, b] = CHORD[bass];
    tine(bar % 2 ? b : a, start + BEAT + human(), 0.055);
    tine(bar % 2 ? a : b, start + 2 * BEAT + human(), 0.05);
  }

  function schedule() {
    if (!ctx || ctx.state !== "running") return;
    if (nextTime < now() - 0.05) nextTime = now() + 0.05; // timers were throttled
    while (nextTime < now() + 0.35) {
      scheduleBar(nextBar, nextTime);
      nextTime += BAR;
      nextBar = (nextBar + 1) % MELODY.length;
    }
  }

  function startDrone() {
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 380;
    const gain = ctx.createGain();
    gain.gain.value = 0.045;
    const lfo = ctx.createOscillator();
    const depth = ctx.createGain();
    lfo.frequency.value = 0.07;
    depth.gain.value = 0.015;
    lfo.connect(depth).connect(gain.gain);
    for (const f of [hz(38), hz(45)]) {
      const osc = ctx.createOscillator();
      osc.frequency.value = f;
      osc.connect(filter);
      osc.start();
      drone.push(osc);
    }
    filter.connect(gain).connect(bus);
    lfo.start();
    drone.push(lfo);
  }

  // iPhone: Web Audio follows the silent switch unless the page plays "media".
  function claimMediaSession() {
    try {
      if (navigator.audioSession) {
        navigator.audioSession.type = "playback";
        return;
      }
    } catch {
      // Not supported here: fall back below.
    }
    const appleTouch = /iP(hone|ad|od)|Macintosh/.test(navigator.userAgent) && "ontouchend" in document;
    if (!appleTouch) return;
    silentUrl = silentWavUrl();
    silent = document.createElement("audio");
    silent.setAttribute("x-webkit-airplay", "deny");
    silent.loop = true;
    silent.playsInline = true;
    silent.src = silentUrl;
    silent.play().catch(() => {});
  }

  function onVisibility() {
    if (!ctx) return;
    if (document.hidden) {
      ctx.suspend().catch(() => {});
      media?.pause();
      silent?.pause();
    } else {
      ctx.resume().catch(() => {});
      media?.play().catch(() => {});
      silent?.play().catch(() => {});
    }
  }

  return {
    /** Call synchronously inside the gate tap: browsers only allow audio from a gesture. */
    start() {
      if (started || kind === "none") return;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      started = true;
      claimMediaSession();
      ctx = new AudioCtx({ latencyHint: "playback" });
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      master = ctx.createGain();
      master.gain.value = 0;
      level = ctx.createGain();
      level.gain.value = storyLevel * duck;
      bus = ctx.createGain();
      bus.connect(level);
      // The room joins one frame later, so the flip paints first; the music is
      // still fading in from silence then, so nobody hears it arrive.
      reverbFrame = requestAnimationFrame(() => {
        if (!ctx) return;
        const reverb = ctx.createConvolver();
        reverb.buffer = reverbImpulse(ctx);
        const wet = ctx.createGain();
        wet.gain.value = 0.3;
        bus.connect(reverb).connect(wet).connect(level);
      });
      level.connect(master).connect(ctx.destination);
      fx = ctx.createGain();
      fx.gain.value = muted ? 0 : VOLUME;
      fx.connect(ctx.destination);
      if (kind === "upload" && music.url) {
        media = new Audio();
        media.crossOrigin = "anonymous";
        media.loop = true;
        media.src = music.url;
        ctx.createMediaElementSource(media).connect(bus);
        media.play().catch(() => {});
      } else {
        startDrone();
        nextTime = now() + 0.25;
        schedule();
        timer = setInterval(schedule, 90);
      }
      master.gain.setValueAtTime(0, now());
      master.gain.linearRampToValueAtTime(muted ? 0 : VOLUME, now() + FADE_IN);
      document.addEventListener("visibilitychange", onVisibility);
    },
    /** The soft paper "flick" of the gate's flip digits. */
    flick() {
      if (!ctx) return;
      const length = Math.round(ctx.sampleRate * 0.05);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 4;
      const source = ctx.createBufferSource();
      const band = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      source.buffer = buffer;
      band.type = "bandpass";
      band.frequency.value = 2600;
      band.Q.value = 0.9;
      gain.gain.value = 0.5;
      source.connect(band).connect(gain).connect(fx);
      source.start(now() + 0.01);
    },
    setMuted(value) {
      muted = value;
      if (!master) return;
      master.gain.cancelScheduledValues(now());
      master.gain.setTargetAtTime(muted ? 0 : VOLUME, now(), 0.08);
      fx.gain.setTargetAtTime(muted ? 0 : VOLUME, now(), 0.02);
    },
    /** Story-time level (0..1) from lib/atmosphere musicLevelAt(). */
    setLevel(value) {
      if (Math.abs(value - storyLevel) < 0.002) return;
      storyLevel = value;
      if (ctx) applyLevel();
    },
    /** Quieter while the mic listens, so the speaker cannot blow the candle out. */
    setDuck(value) {
      duck = value;
      if (ctx) applyLevel();
    },
    context: () => ctx,
    state: () => ({
      kind,
      started,
      muted,
      context: ctx ? ctx.state : "none",
      level: storyLevel,
    }),
    dispose() {
      clearInterval(timer);
      cancelAnimationFrame(reverbFrame);
      document.removeEventListener("visibilitychange", onVisibility);
      drone.forEach((osc) => osc.stop());
      media?.pause();
      silent?.pause();
      if (silentUrl) URL.revokeObjectURL(silentUrl);
      ctx?.close().catch(() => {});
      ctx = master = level = bus = fx = media = silent = null;
      silentUrl = null;
      drone.length = 0;
      started = false; // a route shown again (React Activity) can start afresh
    },
  };
}
