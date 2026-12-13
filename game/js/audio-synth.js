// Synthesized sound: no audio files, just oscillators and filtered
// noise. Water laps under everything; plops, splashes, reel clicks and
// a little catch arpeggio mark the moments that matter.

export function createAudioSynth() {
  let ctx = null;
  let master = null;
  let waterGain = null;
  let muted = false;

  function ensureContext() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return true; }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return false;
    ctx = new AudioCtor();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    startWaterLoop();
    return true;
  }

  // Looped brown-ish noise through a slow-breathing lowpass = lake water.
  function startWaterLoop() {
    const seconds = 3;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 420;
    waterGain = ctx.createGain();
    waterGain.gain.value = 0.16;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.14;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.06;
    lfo.connect(lfoGain);
    lfoGain.connect(waterGain.gain);
    source.connect(filter);
    filter.connect(waterGain);
    waterGain.connect(master);
    source.start();
    lfo.start();
  }

  function tone(freq, duration, type, volume, slideTo) {
    if (!ensureContext()) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), now + duration);
    gain.gain.setValueAtTime(volume || 0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function noiseBurst(duration, volume, filterFreq) {
    if (!ensureContext()) return;
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * duration), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = filterFreq || 900;
    const gain = ctx.createGain();
    gain.gain.value = volume || 0.25;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start();
  }

  return {
    unlock() { ensureContext(); },
    setMuted(value) {
      muted = value;
      if (master) master.gain.value = muted ? 0 : 0.5;
    },
    isMuted() { return muted; },
    castWhoosh() { noiseBurst(0.35, 0.12, 1400); },
    bobberPlop() { tone(420, 0.16, "sine", 0.22, 140); noiseBurst(0.12, 0.1, 700); },
    nibbleTick() { tone(880, 0.06, "triangle", 0.1); },
    biteAlarm() { tone(1175, 0.14, "triangle", 0.26); setTimeout(() => tone(1568, 0.2, "triangle", 0.26), 90); },
    reelClick() { noiseBurst(0.03, 0.05, 2600); },
    splash() { noiseBurst(0.4, 0.3, 800); },
    lineSnap() { tone(1900, 0.12, "square", 0.12, 300); noiseBurst(0.18, 0.16, 1800); },
    coinChime() { tone(1319, 0.12, "triangle", 0.2); setTimeout(() => tone(1760, 0.22, "triangle", 0.2), 80); },
    catchFanfare(rare) {
      const notes = rare ? [659, 880, 1109, 1319, 1760] : [659, 880, 1109];
      notes.forEach((freq, i) => setTimeout(() => tone(freq, 0.32, "triangle", 0.22), i * 105));
    },
    uiTap() { tone(660, 0.05, "triangle", 0.08); },
  };
}

// A soft two-note owl for lantern night, and rain patter volume control.
// Kept apart from the main synth so the loop can schedule ambience by
// time of day without knowing anything about oscillators.
export function scheduleAmbience(synth, phaseId, weatherId, random) {
  if (phaseId === "night" && random() < 0.4) {
    setTimeout(() => synth.nibbleTick(), 400 + random() * 900);
  }
  if (weatherId === "rain" && random() < 0.7) {
    setTimeout(() => synth.splash(), 200 + random() * 600);
  }
}
