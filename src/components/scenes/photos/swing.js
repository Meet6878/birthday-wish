// Prints swing on their pegs with the line's speed and settle by themselves: a
// damped spring per print, pulled toward an angle set by how fast the track
// moves (the bottom trails behind, up to ±8°). Runs on GSAP's ticker only while
// the scene is on screen or a print is still moving; writes rotation only.
import { gsap } from "@/lib/gsap";

const MAX_DEG = 8;
const DEG_PER_PX_S = MAX_DEG / 1200; // full swing at a fast flick
const DAMPING = 3.2;

export function createSwing(prints, readTrackX) {
  const springs = prints.map((el, i) => ({
    angle: 0,
    velocity: 0,
    stiffness: 34 + ((i * 7) % 5) * 3, // heavier and lighter prints, never in step
    set: gsap.quickSetter(el, "rotation", "deg"),
  }));
  let lastX = readTrackX();
  let speed = 0;
  let active = false;
  let running = false;

  const tick = (_time, deltaMs) => {
    const dt = Math.min(0.05, Math.max(0.001, deltaMs / 1000));
    const x = readTrackX();
    speed += ((x - lastX) / dt - speed) * 0.35;
    lastX = x;
    const target = Math.max(-MAX_DEG, Math.min(MAX_DEG, speed * DEG_PER_PX_S));
    let moving = Math.abs(target) > 0.05;
    for (const s of springs) {
      s.velocity += (-s.stiffness * (s.angle - target) - DAMPING * s.velocity) * dt;
      s.angle = Math.max(-MAX_DEG * 1.3, Math.min(MAX_DEG * 1.3, s.angle + s.velocity * dt));
      if (Math.abs(s.angle) > 0.03 || Math.abs(s.velocity) > 0.03) moving = true;
      s.set(s.angle);
    }
    if (!moving && !active) stop();
  };
  const start = () => {
    if (running) return;
    running = true;
    lastX = readTrackX();
    gsap.ticker.add(tick);
  };
  const stop = () => {
    running = false;
    gsap.ticker.remove(tick);
  };

  return {
    setActive(on) {
      active = on;
      if (on) start();
    },
    maxAngle: () => Math.max(...springs.map((s) => Math.abs(s.angle))),
    kill: stop,
  };
}
