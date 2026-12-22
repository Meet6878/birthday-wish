"use client";
// "Blow with mic": asks for the microphone only after she taps the button,
// measures loudness in memory (never recorded, never sent anywhere), and calls
// onBlow after a sustained loud breath of about 300 ms. Every track stops as
// soon as the flame is out, the scene unmounts, or she stops listening. Where
// there is no mic (no HTTPS, in-app browsers), `supported` is false and the
// button is hidden; tapping the flame always works.

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { gsap } from "@/lib/gsap";

const LOUD = 0.12; // RMS of a breath on the mic; music from the speaker stays well below
const SUSTAIN = 0.3; // seconds

const noSubscribe = () => () => {};
const micAvailable = () => Boolean(window.isSecureContext && navigator.mediaDevices?.getUserMedia);

export function useBlowDetector({ sound, onBlow }) {
  const supported = useSyncExternalStore(noSubscribe, micAvailable, () => false);
  const [status, setStatus] = useState("idle"); // idle | asking | listening | blocked | done
  const stopRef = useRef(null);
  const mounted = useRef(true);
  const onBlowRef = useRef(onBlow);

  useEffect(() => {
    onBlowRef.current = onBlow;
  }, [onBlow]);

  const stop = useCallback((next = "idle") => {
    stopRef.current?.();
    stopRef.current = null;
    setStatus((current) => (current === "blocked" ? current : next));
  }, []);

  const listen = useCallback(async () => {
    if (stopRef.current) return;
    setStatus("asking");
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
    } catch {
      if (mounted.current) setStatus("blocked");
      return;
    }
    if (!mounted.current) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const own = !sound.context();
    const ctx = sound.context() ?? new AudioCtx();
    ctx.resume().catch(() => {});
    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    source.connect(analyser);
    const samples = new Float32Array(analyser.fftSize);
    let loud = 0;
    sound.setDuck(0.3);

    const tick = (_time, deltaMs) => {
      analyser.getFloatTimeDomainData(samples);
      let sum = 0;
      for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i];
      const rms = Math.sqrt(sum / samples.length);
      const dt = deltaMs / 1000;
      loud = rms > LOUD ? loud + dt : Math.max(0, loud - dt * 0.5);
      if (loud >= SUSTAIN) {
        stop("done");
        onBlowRef.current?.();
      }
    };
    stopRef.current = () => {
      gsap.ticker.remove(tick);
      source.disconnect();
      stream.getTracks().forEach((track) => track.stop());
      sound.setDuck(1);
      if (own) ctx.close().catch(() => {});
    };
    gsap.ticker.add(tick);
    setStatus("listening");
  }, [sound, stop]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      stopRef.current?.();
      stopRef.current = null;
    };
  }, []);

  return { supported: supported && status !== "blocked", status, listen, stop };
}
