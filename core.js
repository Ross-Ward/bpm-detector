/* FOUNDRY-BUILT · BPM Detector — shared core engine (pure, zero dependencies).
   Our own tempo estimator: amplitude envelope → onset (positive flux) → autocorrelation
   over a musical BPM range. UMD: window.BpmCore / require. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.BpmCore = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // samples: Float32Array (mono). Returns { bpm, candidates:[{bpm,strength}] }
  function detect(samples, sampleRate, opts) {
    opts = opts || {};
    const minBpm = opts.minBpm || 60, maxBpm = opts.maxBpm || 200;
    const winSize = Math.max(1, Math.floor(sampleRate * 0.01)); // 10 ms frames
    const envRate = sampleRate / winSize;
    // amplitude envelope
    const env = [];
    for (let i = 0; i < samples.length; i += winSize) {
      let s = 0; const end = Math.min(i + winSize, samples.length);
      for (let j = i; j < end; j++) s += Math.abs(samples[j]);
      env.push(s / winSize);
    }
    // onset = positive difference (spectral-flux-ish on amplitude)
    const onset = new Float32Array(env.length);
    for (let i = 1; i < env.length; i++) onset[i] = Math.max(0, env[i] - env[i - 1]);

    const minLag = Math.floor(envRate * 60 / maxBpm);
    const maxLag = Math.ceil(envRate * 60 / minBpm);
    const scores = [];
    for (let lag = minLag; lag <= maxLag; lag++) {
      let sum = 0; for (let i = 0; i + lag < onset.length; i++) sum += onset[i] * onset[i + lag];
      scores.push({ lag, bpm: envRate * 60 / lag, strength: sum });
    }
    scores.sort((a, b) => b.strength - a.strength);
    const best = scores[0] || { bpm: 0 };
    const candidates = scores.slice(0, 5).map(s => ({ bpm: Math.round(s.bpm), strength: s.strength }));
    return { bpm: Math.round(best.bpm), candidates };
  }

  function downmix(channels) {
    if (channels.length === 1) return channels[0];
    const n = channels[0].length, out = new Float32Array(n);
    for (let i = 0; i < n; i++) { let s = 0; for (const ch of channels) s += ch[i]; out[i] = s / channels.length; }
    return out;
  }

  return { detect, downmix };
});
