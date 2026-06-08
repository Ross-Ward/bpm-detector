/* FOUNDRY-BUILT · Music Tempo / BPM Detector — Foundry Tools (web). Uses BpmCore.
   Decode locally, estimate tempo, plus a manual tap-tempo. Nothing uploaded. */
(function () {
  "use strict";
  const { el, dropzone, readFile } = RW;
  const app = document.getElementById("app");

  function render() {
    const dz = el("div.rw-drop", null, "Drop a song/audio file, or click to choose.");
    dropzone(dz, analyze, { accept: "audio/*" });
    app.replaceChildren(
      el("div.rw-card", null, dz, el("div", { id: "out", style: { marginTop: "1rem", textAlign: "center" } })),
      el("div.rw-card", null,
        el("label.rw-label", null, "Or tap the tempo"),
        el("div.rw-row", { style: { justifyContent: "center" } },
          el("button.rw-btn", { id: "tap", onclick: tap, style: { fontSize: "1.1rem", padding: ".8rem 2rem" } }, "TAP"),
          el("button.rw-btn.ghost", { onclick: () => { taps = []; document.getElementById("tapbpm").textContent = "—"; } }, "Reset")),
        el("p", { style: { textAlign: "center", marginTop: ".6rem" } }, "Tap BPM: ", el("b", { id: "tapbpm" }, "—"))));
    document.getElementById("rw-year").textContent = new Date().getFullYear();
    document.getElementById("out").replaceChildren(el("p.rw-note", null, "Add an audio file to detect its tempo."));
  }

  async function analyze(files) {
    const out = document.getElementById("out");
    out.replaceChildren(el("p.rw-note", null, "Decoding & analyzing…"));
    const buf = await readFile(files[0], "buffer");
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const decoded = await ctx.decodeAudioData(buf);
    const chans = []; for (let c = 0; c < decoded.numberOfChannels; c++) chans.push(decoded.getChannelData(c));
    const mono = BpmCore.downmix(chans);
    const res = BpmCore.detect(mono, decoded.sampleRate);
    out.replaceChildren(
      el("div.rw-stat", { style: { display: "inline-flex", minWidth: "160px" } }, el("b", { style: { fontSize: "2.6rem" } }, String(res.bpm)), el("span", null, "BPM")),
      el("p.rw-note", { style: { marginTop: ".6rem" } }, "Other candidates: " + res.candidates.slice(1).map(c => c.bpm).join(", ")));
  }

  let taps = [];
  function tap() {
    const now = performance.now(); taps.push(now); taps = taps.filter(t => now - t < 4000);
    if (taps.length >= 2) {
      let sum = 0; for (let i = 1; i < taps.length; i++) sum += taps[i] - taps[i - 1];
      const avg = sum / (taps.length - 1);
      document.getElementById("tapbpm").textContent = Math.round(60000 / avg);
    }
  }
  render();
})();
