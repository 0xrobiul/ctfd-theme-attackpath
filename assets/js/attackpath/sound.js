import { enabled, store } from "./options";

// Short synthesised cues, so there are no audio files to ship.
let ctx = null;

export const soundOn = () => {
  const choice = store.get("sound");
  return choice ? choice === "on" : enabled("sounds", "off");
};

export const toggleSound = () => {
  store.set("sound", soundOn() ? "off" : "on");
  play("tick");
};

const CUES = {
  tick: [[660, 0, 0.05]],
  correct: [
    [392, 0, 0.12],
    [523, 0.09, 0.12],
    [784, 0.18, 0.3],
  ],
  incorrect: [
    [196, 0, 0.14],
    [147, 0.12, 0.22],
  ],
};

export function play(name) {
  if (!soundOn()) return;
  try {
    ctx = ctx || new AudioContext();
    ctx.resume();
    CUES[name].forEach(([frequency, delay, length]) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const at = ctx.currentTime + delay;
      osc.type = name === "incorrect" ? "square" : "triangle";
      osc.frequency.value = frequency;
      gain.gain.setValueAtTime(name === "incorrect" ? 0.04 : 0.12, at);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
      osc.connect(gain).connect(ctx.destination);
      osc.start(at);
      osc.stop(at + length);
    });
  } catch {
    /* audio is optional */
  }
}
