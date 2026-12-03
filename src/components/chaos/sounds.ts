let yeaaapAudio: HTMLAudioElement | null = null;
let audio: { ctx: AudioContext; out: GainNode } | null = null;

const MUTED_KEY = "mrs:muted";
const mutedListeners = new Set<() => void>();
let muted: boolean | undefined;

export function isMuted() {
  try {
    muted ??= localStorage.getItem(MUTED_KEY) === "true";
    return muted;
  } catch {
    return false;
  }
}

export function setMuted(next: boolean) {
  muted = next;
  try {
    localStorage.setItem(MUTED_KEY, String(next));
  } catch {}
  if (audio) audio.out.gain.value = next ? 0 : 1;
  if (next) yeaaapAudio?.pause();
  for (const listener of mutedListeners) listener();
}

export function subscribeMuted(listener: () => void) {
  mutedListeners.add(listener);
  return () => {
    mutedListeners.delete(listener);
  };
}

export function playYeaaap({ pitch = 1 }: { pitch?: number } = {}) {
  if (isMuted()) return;
  yeaaapAudio ??= new Audio("/audio/yeaaap.mp3");
  const audio = yeaaapAudio.paused ? yeaaapAudio : new Audio(yeaaapAudio.src);
  audio.currentTime = 0;
  audio.playbackRate = pitch;
  audio.preservesPitch = false;
  void audio.play().catch(() => {});
}

export function randomPitch() {
  return 0.55 + Math.random() * 1.2;
}

function getContext() {
  if (!audio) {
    const ctx = new AudioContext();
    const out = ctx.createGain();
    out.gain.value = isMuted() ? 0 : 1;
    out.connect(ctx.destination);
    audio = { ctx, out };
  }
  if (audio.ctx.state === "suspended") void audio.ctx.resume();
  return audio;
}

const E2 = 82.41;
const POWER_CHORD = [E2, E2 * 1.5, E2 * 2];

function pluck(ctx: AudioContext, frequency: number, seconds: number) {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  const period = Math.max(2, Math.round(ctx.sampleRate / frequency));
  for (let i = 0; i < period && i < length; i++) data[i] = Math.random() * 2 - 1;
  for (let i = period; i < length; i++) {
    data[i] = 0.4985 * (data[i - period] + data[i - period + 1]);
  }
  return buffer;
}

function distortionCurve(drive: number) {
  const curve = new Float32Array(2048);
  for (let i = 0; i < curve.length; i++) {
    const x = (i / curve.length) * 2 - 1;
    curve[i] = ((1 + drive) * x) / (1 + drive * Math.abs(x));
  }
  return curve;
}

function amp(ctx: AudioContext, speaker: AudioNode, { drive = 60, volume = 0.22 } = {}) {
  const input = ctx.createGain();
  input.gain.value = 3;
  const shaper = ctx.createWaveShaper();
  shaper.curve = distortionCurve(drive);
  shaper.oversample = "4x";
  const lowCut = ctx.createBiquadFilter();
  lowCut.type = "highpass";
  lowCut.frequency.value = 80;
  const mids = ctx.createBiquadFilter();
  mids.type = "peaking";
  mids.frequency.value = 750;
  mids.Q.value = 0.8;
  mids.gain.value = 5;
  const cabinet = ctx.createBiquadFilter();
  cabinet.type = "lowpass";
  cabinet.frequency.value = 3200;
  cabinet.Q.value = 0.9;
  const output = ctx.createGain();
  output.gain.value = volume;
  input.connect(shaper).connect(lowCut).connect(mids).connect(cabinet).connect(output).connect(speaker);
  return { input, output };
}

function strum(ctx: AudioContext, destination: AudioNode, start: number, seconds: number) {
  POWER_CHORD.forEach((frequency, i) => {
    const source = ctx.createBufferSource();
    source.buffer = pluck(ctx, frequency, seconds);
    source.connect(destination);
    source.start(start + i * 0.018);
  });
}

const NOTE = { A2: 110, E2: 82.41, G2: 98, Bb2: 116.54 };

function playRiff(riff: [keyof typeof NOTE, number][], beat: number) {
  const { ctx, out } = getContext();
  const { input, output } = amp(ctx, out, { drive: 90 });
  const start = ctx.currentTime;
  let at = start;
  for (const [note, beats] of riff) {
    const root = NOTE[note];
    for (const [i, frequency] of [root, root * 1.5, root * 2].entries()) {
      const source = ctx.createBufferSource();
      source.buffer = pluck(ctx, frequency, beats * beat + 0.4);
      source.connect(input);
      source.start(at + i * 0.012);
      source.stop(at + beats * beat);
    }
    at += beats * beat;
  }
  output.gain.setValueAtTime(0.22, at);
  output.gain.exponentialRampToValueAtTime(0.0001, at + 0.6);
  return at - start;
}

export function playDesertRiff() {
  return playRiff(
    [
      ["E2", 0.5],
      ["E2", 0.5],
      ["G2", 1],
      ["E2", 0.5],
      ["Bb2", 0.5],
      ["A2", 2],
    ],
    0.42,
  );
}

export function playPowerChord(seconds = 1.8) {
  const { ctx, out } = getContext();
  const { input, output } = amp(ctx, out);
  const now = ctx.currentTime;
  strum(ctx, input, now, seconds);
  output.gain.setValueAtTime(0.22, now + seconds - 0.3);
  output.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
}

export function playFeedbackScreech(seconds = 3.2) {
  const { ctx, out } = getContext();
  const { input, output } = amp(ctx, out, { drive: 120 });
  const now = ctx.currentTime;
  strum(ctx, input, now, seconds);

  const feedback = ctx.createOscillator();
  feedback.type = "triangle";
  feedback.frequency.setValueAtTime(E2 * 4, now);
  feedback.frequency.setValueAtTime(E2 * 6, now + 1.6);

  const vibrato = ctx.createOscillator();
  vibrato.frequency.value = 5.5;
  const vibratoDepth = ctx.createGain();
  vibratoDepth.gain.setValueAtTime(0, now);
  vibratoDepth.gain.linearRampToValueAtTime(5, now + seconds);
  vibrato.connect(vibratoDepth).connect(feedback.frequency);

  const swell = ctx.createGain();
  swell.gain.setValueAtTime(0.0001, now);
  swell.gain.setValueAtTime(0.0001, now + 0.4);
  swell.gain.exponentialRampToValueAtTime(0.35, now + 1.4);
  swell.gain.exponentialRampToValueAtTime(0.12, now + 1.6);
  swell.gain.exponentialRampToValueAtTime(0.45, now + 2.4);
  feedback.connect(swell).connect(input);

  output.gain.setValueAtTime(0.22, now + seconds - 0.25);
  output.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  for (const osc of [feedback, vibrato]) {
    osc.start(now);
    osc.stop(now + seconds);
  }
}

export function playBassDrop() {
  const { ctx, out } = getContext();
  const { input, output } = amp(ctx, out, { drive: 8, volume: 0.5 });
  const now = ctx.currentTime;
  const source = ctx.createBufferSource();
  source.buffer = pluck(ctx, E2 / 2, 2.5);
  source.playbackRate.setValueAtTime(1, now + 0.3);
  source.playbackRate.exponentialRampToValueAtTime(0.5, now + 2.2);
  source.connect(input);
  source.start(now);
  output.gain.exponentialRampToValueAtTime(0.0001, now + 2.5);
}

export function playDrumFill(hits: number[]) {
  const { ctx, out } = getContext();
  const now = ctx.currentTime;
  hits.forEach((at, i) => (i % 2 === 0 ? kick(ctx, out, now + at) : snare(ctx, out, now + at)));
}

function kick(ctx: AudioContext, speaker: AudioNode, at: number) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.frequency.setValueAtTime(150, at);
  osc.frequency.exponentialRampToValueAtTime(45, at + 0.12);
  gain.gain.setValueAtTime(0.8, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.3);
  osc.connect(gain).connect(speaker);
  osc.start(at);
  osc.stop(at + 0.3);
}

function snare(ctx: AudioContext, speaker: AudioNode, at: number) {
  const length = Math.floor(ctx.sampleRate * 0.2);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  const band = ctx.createBiquadFilter();
  band.type = "highpass";
  band.frequency.value = 1200;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.5, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.18);
  noise.connect(band).connect(gain).connect(speaker);
  noise.start(at);
}

export function playBurp() {
  const { ctx, out } = getContext();
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(90, now);
  for (let t = 0; t < 0.6; t += 0.03) {
    osc.frequency.setValueAtTime(70 + Math.random() * 60, now + t);
  }
  gain.gain.setValueAtTime(0.3, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.7);
  osc.connect(gain).connect(out);
  osc.start(now);
  osc.stop(now + 0.7);
}
