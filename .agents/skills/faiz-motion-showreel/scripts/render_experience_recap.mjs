import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawn } from "node:child_process";

const WORKSPACE = "d:\\Faiz Az-Zahra Website";
const PUBLIC_DIR = path.join(WORKSPACE, "public");
const MOTION_DIR = path.join(WORKSPACE, "motion");
const SCRATCH_DIR = "C:\\Users\\Faizzz\\.gemini\\antigravity\\brain\\a9f4d486-8ded-4c0a-bca8-28be75d96c4e\\scratch";
const SCENE_HTML = path.join(WORKSPACE, ".agents", "skills", "faiz-motion-showreel", "scripts", "experience_recap_scene.html");
const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";

const FPS = 30;
const BEAT = 60 / 140; // 0.4285714s (140 BPM Cinematic Trap / Future-Bass)
const DURATION = BEAT * 80; // 34.285714s exact (80 beats = 20 bars)
const TOTAL_FRAMES = Math.round(FPS * DURATION); // 1029 frames
const WORKERS = 2;

const MASTER_MP4 = path.join(MOTION_DIR, "FAIZ-EXPERIENCE-RECAP.mp4");
const WEB_MP4 = path.join(PUBLIC_DIR, "motion", "experience-recap.mp4");
const AUDIO_WAV = path.join(SCRATCH_DIR, "_experience_extreme_trap_audio.wav");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
};

// ============================================================================
// 1. SYNTHESIZE 48kHz STEREO 140-BPM CINEMATIC ORCHESTRAL TRAP / FUTURE-BASS
//    (100% distinct rhythm, key, tempo & sound design from 128-BPM portfolio!)
//    - Key: D Minor Epic Anthem (Dm -> Bb -> Gm -> Asus4/A)
//    - Half-time punchy Trap Kick + 808 Sub-Glide + Beat-3 Crack Snare
//    - Rapid 32nd-note / triplet Trap Hi-Hat Rolls + Orchestral Brass Stabs
// ============================================================================
function synthesizeExtremeTrapAudio(outWavPath) {
  const SR = 48000;
  const totalSamples = Math.floor(SR * DURATION);
  const left = new Float32Array(totalSamples);
  const right = new Float32Array(totalSamples);

  const BAR = BEAT * 4; // 1.7142857s

  let seed = 771337;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed / 0xffffffff) * 2 - 1;
  };

  // Epic D-Minor Anthem Progression: Dm -> Bbmaj7 -> Gm7 -> A7sus4/A
  const CHORDS = [
    { sub: 36.71, slideFrom: 73.42, brass: [146.83, 220.00, 293.66, 349.23, 440.00] }, // Dm (D1 sub)
    { sub: 58.27, slideFrom: 87.31, brass: [116.54, 233.08, 293.66, 349.23, 440.00] }, // Bbmaj7 (Bb1 sub)
    { sub: 49.00, slideFrom: 73.42, brass: [98.00,  196.00, 233.08, 293.66, 392.00] }, // Gm7 (G1 sub)
    { sub: 55.00, slideFrom: 82.41, brass: [110.00, 220.00, 277.18, 329.63, 440.00] }, // A major dominant (A1 sub)
  ];

  // 1) Heavy Saturated 808 Sub-Bass with Pitch Slide!
  const add808 = (startTime, durSec, targetFreq, startFreq, gain = 0.48) => {
    const sIdx = Math.floor(startTime * SR);
    const len = Math.floor(durSec * SR);
    let phase = 0;
    for (let k = 0; k < len && sIdx + k < totalSamples; k++) {
      const kt = k / SR;
      const glide = Math.exp(-kt * 16);
      const punch = 110 * Math.exp(-kt * 48);
      const freq = targetFreq + (startFreq - targetFreq) * glide + punch;
      phase += (2 * Math.PI * freq) / SR;
      const att = Math.min(1, kt / 0.006);
      const release = kt > durSec - 0.06 ? Math.max(0, (durSec - kt) / 0.06) : 1;
      const env = att * Math.exp(-kt * 1.45) * release;
      // Warm harmonic 808 saturation
      const raw = Math.tanh(Math.sin(phase) * 1.75) * 0.85 + Math.sin(phase * 2) * 0.15;
      const s = raw * env * gain;
      left[sIdx + k] += s;
      right[sIdx + k] += s;
    }
  };

  // 2) Hard-Hitting Trap Kick
  const addTrapKick = (startTime, gain = 0.68) => {
    const sIdx = Math.floor(startTime * SR);
    const len = Math.floor(0.22 * SR);
    let phase = 0;
    for (let k = 0; k < len && sIdx + k < totalSamples; k++) {
      const kt = k / SR;
      const freq = 45 + 165 * Math.exp(-kt * 38);
      phase += (2 * Math.PI * freq) / SR;
      const env = Math.exp(-kt * 15);
      const click = Math.exp(-kt * 210) * 0.42;
      const s = (Math.tanh(Math.sin(phase) * 1.4) * env + click * rand()) * gain;
      left[sIdx + k] += s;
      right[sIdx + k] += s;
    }
  };

  // 3) Razor-Sharp Half-Time Trap Snare + Layered Clap (Hits on Beat 3!)
  const addTrapSnare = (startTime, gain = 0.44) => {
    const sIdx = Math.floor(startTime * SR);
    const len = Math.floor(0.24 * SR);
    let lp = 0;
    for (let k = 0; k < len && sIdx + k < totalSamples; k++) {
      const kt = k / SR;
      const body = Math.sin(2 * Math.PI * (235 + 120 * Math.exp(-kt * 55)) * kt) * Math.exp(-kt * 32) * 0.55;
      const n = rand();
      lp += (n - lp) * 0.25;
      const snap = (n - lp * 0.55) * Math.exp(-kt * 19) * 0.85;
      const s = (body + snap) * gain;
      left[sIdx + k] += s * 0.95;
      right[sIdx + k] += s * 1.05;
    }
  };

  // 4) Crisp Metallic Trap Hi-Hat (Supports Rapid 32nd-Note Stutter Rolls!)
  const addTrapHat = (startTime, gain = 0.14, decay = 58, pan = 0, pitch = 1) => {
    const sIdx = Math.floor(startTime * SR);
    const len = Math.floor(0.09 * SR);
    let prev = 0;
    for (let k = 0; k < len && sIdx + k < totalSamples; k++) {
      const kt = k / SR;
      const metallic =
        Math.sin(2 * Math.PI * 6420 * pitch * kt) * 0.25 +
        Math.sin(2 * Math.PI * 8950 * pitch * kt) * 0.2;
      const n = rand();
      const hp = n - prev * 0.88;
      prev = n;
      const s = (hp * 0.75 + metallic) * Math.exp(-kt * decay) * gain;
      left[sIdx + k] += s * (1 - Math.max(0, pan));
      right[sIdx + k] += s * (1 + Math.min(0, pan));
    }
  };

  // 5) Epic Orchestral Brass / Future-Bass Supersaw Stab
  const addBrassStab = (startTime, durSec, freqs, gain = 0.11, bright = 1.0) => {
    const sIdx = Math.floor(startTime * SR);
    const len = Math.floor(durSec * SR);
    let fL = 0, fR = 0;
    for (let k = 0; k < len && sIdx + k < totalSamples; k++) {
      const nt = k / SR;
      const att = Math.min(1, nt / 0.022);
      const env = att * Math.exp(-nt * 2.1);
      let sumL = 0, sumR = 0;
      for (let c = 0; c < freqs.length; c++) {
        const f = freqs[c];
        // Detuned sawtooth-like rich brass harmonics
        const sawL =
          Math.sin(2 * Math.PI * f * 0.997 * nt) +
          Math.sin(2 * Math.PI * f * 2 * 0.998 * nt) * 0.52 * bright +
          Math.sin(2 * Math.PI * f * 3 * 0.996 * nt) * 0.28 * bright;
        const sawR =
          Math.sin(2 * Math.PI * f * 1.003 * nt) +
          Math.sin(2 * Math.PI * f * 2 * 1.002 * nt) * 0.52 * bright +
          Math.sin(2 * Math.PI * f * 3 * 1.004 * nt) * 0.28 * bright;
        sumL += sawL;
        sumR += sawR;
      }
      // Dynamic brass filter swell
      const cutoff = Math.min(0.85, 0.22 + Math.exp(-nt * 5) * 0.55 * bright);
      fL += (sumL * env * gain - fL) * cutoff;
      fR += (sumR * env * gain - fR) * cutoff;
      left[sIdx + k] += fL;
      right[sIdx + k] += fR;
    }
  };

  // 6) High-Energy Lead Pluck / Arpeggio Hook in Climax & Trophy Vault
  const addLeadNote = (startTime, freq, gain = 0.085, pan = 0) => {
    const sIdx = Math.floor(startTime * SR);
    const len = Math.floor(0.32 * SR);
    for (let k = 0; k < len && sIdx + k < totalSamples; k++) {
      const nt = k / SR;
      const env = Math.min(1, nt / 0.005) * Math.exp(-nt * 11);
      const s =
        (Math.sin(2 * Math.PI * freq * nt) * 0.7 +
          Math.sin(2 * Math.PI * freq * 2 * nt) * 0.35 +
          Math.sin(2 * Math.PI * freq * 3 * nt) * 0.18) *
        env *
        gain;
      left[sIdx + k] += s * (0.8 - pan * 0.3);
      right[sIdx + k] += s * (0.8 + pan * 0.3);
    }
  };

  // 7) Senior-Editor Whip-Pan Whoosh + Sub Impact Boom
  const addEditorWhooshHit = (hitTime, gain = 0.55, withRiser = true) => {
    if (withRiser && hitTime > 0.32) {
      const rLen = Math.floor(0.3 * SR);
      const rStart = Math.max(0, Math.floor((hitTime - 0.3) * SR));
      let wL = 0, wR = 0;
      for (let k = 0; k < rLen && rStart + k < totalSamples; k++) {
        const p = k / rLen;
        const env = Math.pow(p, 2.8);
        const cut = 0.05 + p * 0.45;
        wL += (rand() - wL) * cut;
        wR += (rand() - wR) * cut;
        left[rStart + k] += wL * env * 0.24 * (1.3 - p * 0.6);
        right[rStart + k] += wR * env * 0.24 * (0.7 + p * 0.6);
      }
    }
    const sIdx = Math.floor(hitTime * SR);
    const bLen = Math.floor(0.45 * SR);
    let ph = 0;
    for (let k = 0; k < bLen && sIdx + k < totalSamples; k++) {
      const bt = k / SR;
      const f = 34 + 95 * Math.exp(-bt * 20);
      ph += (2 * Math.PI * f) / SR;
      const boom = Math.sin(ph) * Math.exp(-bt * 7.5) * gain * 0.65;
      const sheen = rand() * Math.exp(-bt * 36) * gain * 0.22;
      left[sIdx + k] += boom + sheen;
      right[sIdx + k] += boom + sheen * 0.92;
    }
  };

  // =========================================================================
  // ARRANGE ALL 20 BARS (80 BEATS @ 140 BPM = 34.2857s)
  // =========================================================================
  // Bar 0..1 (Beats 0..8): Cold Open Kinetic Slams + Snare Riser into Drop!
  for (let b = 0; b < 8; b++) {
    const bt = b * BEAT;
    addTrapKick(bt, 0.58);
    addBrassStab(bt, 0.36, CHORDS[b % 4].brass, 0.085, 0.85);
    addEditorWhooshHit(bt, 0.42, b > 0);
  }
  // Rapid 16th/32nd Snare & Hat Riser across Beats 6..8 into the Bass Drop at Beat 8!
  for (let r = 0; r < 8; r++) {
    const rt = 6 * BEAT + r * (BEAT / 4);
    addTrapSnare(rt, 0.14 + r * 0.035);
    addTrapHat(rt, 0.11 + r * 0.01, 70, (r % 2 === 0 ? -1 : 1) * 0.5, 1 + r * 0.04);
  }

  // Bars 2..17 (Beats 8..72): FULL 140-BPM HALF-TIME TRAP / FUTURE-BASS ENGINE!
  const D_MINOR_ARP = [587.33, 698.46, 880.00, 1046.50, 880.00, 698.46, 587.33, 523.25];
  for (let bar = 2; bar < 18; bar++) {
    const barStart = bar * BAR;
    const ch = CHORDS[(bar - 2) % CHORDS.length];
    const isClimax = bar >= 16; // Act 5 9-Cert Vortex Climax!
    const isTrophy = bar >= 10; // Act 4 Trophy Vault!

    // Epic Orchestral Brass + Supersaw Chords (Downbeat + syncopated Beat 2.5 stab!)
    addBrassStab(barStart, 1.15, ch.brass, isClimax ? 0.135 : 0.105, isClimax ? 1.25 : 1.0);
    addBrassStab(barStart + BEAT * 2.5, 0.65, ch.brass, isClimax ? 0.115 : 0.09, 1.1);

    // Massive 808 Sub-Bass Glide Pattern (Beat 1, Beat 2.5 syncopation, Beat 3.5 octave slide!)
    add808(barStart, BEAT * 2.35, ch.sub, ch.slideFrom, isClimax ? 0.54 : 0.46);
    add808(barStart + BEAT * 2.5, BEAT * 0.95, ch.sub, ch.sub * 1.5, 0.42);
    if (bar % 2 === 1) {
      add808(barStart + BEAT * 3.5, BEAT * 0.48, ch.sub * 2, ch.sub, 0.36);
    }

    // Half-Time Trap Drum Pattern:
    // Kick on Beat 1, ghost kick on Beat 2.5, occasional kick on Beat 3.75
    addTrapKick(barStart, 0.72);
    addTrapKick(barStart + BEAT * 2.5, 0.58);
    if (bar % 2 === 0) addTrapKick(barStart + BEAT * 3.5, 0.46);

    // Massive Half-Time Crack Snare on Beat 3 (barStart + 2 * BEAT)!
    addTrapSnare(barStart + BEAT * 2, 0.48);

    // Crisp 8th-note Trap Hi-Hats + Signature Rapid Triplet / 32nd-Note Rolls at end of Beat 2 & Beat 4!
    for (let eig = 0; eig < 8; eig++) {
      const ht = barStart + eig * (BEAT / 2);
      if (eig === 3) {
        // Signature 3-hit rapid triplet stutter roll leading into the Beat-3 Snare!
        for (let tr = 0; tr < 3; tr++) {
          addTrapHat(ht + tr * (BEAT / 6), 0.13, 80, -0.45 + tr * 0.45, 1.08 + tr * 0.05);
        }
      } else if (eig === 7) {
        // Signature 4-hit 32nd-note trap roll whipping into the next bar!
        for (let sr = 0; sr < 4; sr++) {
          addTrapHat(ht + sr * (BEAT / 8), 0.12 + sr * 0.012, 90, 0.5 - sr * 0.33, 1.2 - sr * 0.05);
        }
      } else {
        addTrapHat(ht, eig % 2 === 0 ? 0.14 : 0.095, 58, (eig % 2 === 0 ? -1 : 1) * 0.22, 1.0);
      }
    }

    // Sparkling Future-Bass Lead Arpeggio in Trophy Vault & Climax Vortex!
    if (isTrophy) {
      for (let s = 0; s < 8; s++) {
        const lt = barStart + s * (BEAT / 2);
        const f = D_MINOR_ARP[(s + bar * 2) % D_MINOR_ARP.length] * (isClimax ? 2 : 1);
        addLeadNote(lt, f, isClimax ? 0.078 : 0.058, Math.sin(s * 1.1) * 0.55);
      }
    }
  }

  // Bars 18..19 (Beats 72..80 -> 30.857s..34.286s): Epic Outro Impact + Warm Resolve to Pure Black!
  const outroStart = 72 * BEAT;
  addTrapKick(outroStart, 0.72);
  add808(outroStart, 2.4, CHORDS[0].sub, CHORDS[0].slideFrom, 0.48);
  addBrassStab(outroStart, 2.5, CHORDS[0].brass, 0.12, 0.9);
  addLeadNote(outroStart + 0.05, 587.33, 0.09, -0.2);
  addLeadNote(outroStart + 0.16, 880.00, 0.09, 0.2);
  addLeadNote(outroStart + 0.28, 1174.66, 0.095, 0);

  // Sync Editor Whooshes & Impact Booms to Every Visual Cut!
  const majorCuts = [
    8 * BEAT,
    16 * BEAT, 20 * BEAT, 24 * BEAT, 28 * BEAT, 32 * BEAT, 36 * BEAT,
    40 * BEAT, 44 * BEAT, 48 * BEAT, 52 * BEAT, 56 * BEAT, 60 * BEAT,
    64 * BEAT, 72 * BEAT,
  ];
  majorCuts.forEach((ct) => addEditorWhooshHit(ct, 0.54, true));

  // Master Soft-Clip Limiter + Final 1.05s Cinema Fade-to-Silence
  const pcm = Buffer.alloc(totalSamples * 4);
  for (let i = 0; i < totalSamples; i++) {
    const t = i / SR;
    const fadeIn = Math.min(1, t / 0.06);
    const fadeOut = t > DURATION - 1.15 ? Math.max(0, 1 - (t - (DURATION - 1.15)) / 1.02) : 1;
    const l = Math.max(-1, Math.min(1, Math.tanh(left[i] * fadeIn * fadeOut * 1.22) * 0.92));
    const r = Math.max(-1, Math.min(1, Math.tanh(right[i] * fadeIn * fadeOut * 1.22) * 0.92));
    pcm.writeInt16LE(Math.round(l * 32767), i * 4);
    pcm.writeInt16LE(Math.round(r * 32767), i * 4 + 2);
  }

  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(2, 22);
  header.writeUInt32LE(SR, 24);
  header.writeUInt32LE(SR * 4, 28);
  header.writeUInt16LE(4, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcm.length, 40);

  fs.writeFileSync(outWavPath, Buffer.concat([header, pcm]));
  console.log(`♪ Synthesized 140 BPM Cinematic Trap / Future-Bass Soundtrack (${DURATION.toFixed(2)}s) -> ${outWavPath}`);
}

function startAssetServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
      if (urlPath === "/experience_recap_scene.html") {
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        fs.createReadStream(SCENE_HTML).pipe(res);
        return;
      }
      const filePath = path.join(PUBLIC_DIR, urlPath);
      if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
        const ext = path.extname(filePath).toLowerCase();
        res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
        fs.createReadStream(filePath).pipe(res);
        return;
      }
      res.writeHead(404);
      res.end("Not Found");
    });
    server.listen(0, "127.0.0.1", () => resolve({ server, port: server.address().port }));
  });
}

async function waitForPageWs(port) {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      const list = await res.json();
      const page = list.find((t) => t.type === "page");
      if (page && page.webSocketDebuggerUrl) return page.webSocketDebuggerUrl;
    } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`Chrome page on port ${port} did not respond`);
}

class CDP {
  constructor(wsUrl) { this.wsUrl = wsUrl; this.id = 1; this.pending = new Map(); }
  async connect() {
    this.ws = new WebSocket(this.wsUrl);
    await new Promise((res, rej) => {
      this.ws.addEventListener("open", res, { once: true });
      this.ws.addEventListener("error", rej, { once: true });
    });
    this.ws.addEventListener("message", (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      }
    });
  }
  send(method, params = {}, timeoutMs = 15000) {
    const id = this.id++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error(`CDP timeout on ${method}`));
        }
      }, timeoutMs);
      this.pending.set(id, {
        resolve: (v) => { clearTimeout(timer); resolve(v); },
        reject: (e) => { clearTimeout(timer); reject(e); },
      });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  close() { if (this.ws) this.ws.close(); }
}

async function renderWorker(workerIdx, startFrame, endFrame, assetPort, chunkPath) {
  const port = 9295 + workerIdx;
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), `exp-extreme-chrome-${workerIdx}-`));
  const chrome = spawn(
    CHROME_PATH,
    [
      "--headless=new", "--disable-gpu-sandbox", "--no-first-run", "--no-default-browser-check",
      "--hide-scrollbars", "--window-size=1920,1080", "--force-device-scale-factor=1",
      `--remote-debugging-port=${port}`, `--user-data-dir=${userDataDir}`,
      `http://127.0.0.1:${assetPort}/experience_recap_scene.html`,
    ],
    { stdio: "ignore" }
  );
  let cdp;
  try {
    const wsUrl = await waitForPageWs(port);
    cdp = new CDP(wsUrl);
    await cdp.connect();
    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");
    await cdp.send("Emulation.setDeviceMetricsOverride", { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
    await cdp.send("Page.navigate", { url: `http://127.0.0.1:${assetPort}/experience_recap_scene.html` });

    let ready = false;
    for (let i = 0; i < 80; i++) {
      const r = await cdp.send("Runtime.evaluate", {
        expression: "typeof window.preloadAllAssets === 'function' && typeof window.renderFrame === 'function'",
        returnByValue: true,
      });
      if (r?.result?.value === true) { ready = true; break; }
      await new Promise((r) => setTimeout(r, 150));
    }
    if (!ready) throw new Error("Scene script never initialized window.preloadAllAssets");

    const pre = await cdp.send("Runtime.evaluate", { expression: "window.preloadAllAssets()", awaitPromise: true, returnByValue: true }, 30000);
    if (pre.exceptionDetails) {
      throw new Error(`preloadAllAssets failed: ${pre.exceptionDetails.exception?.description || pre.exceptionDetails.text}`);
    }
    if (!pre.result?.value || pre.result.value.certLoaded < 9) {
      throw new Error(`Certificate preload integrity check failed: ${JSON.stringify(pre.result?.value)}`);
    }

    const ff = spawn(
      "ffmpeg",
      ["-y", "-f", "image2pipe", "-vcodec", "mjpeg", "-framerate", String(FPS), "-i", "-",
       "-c:v", "libx264", "-preset", "fast", "-crf", "16", "-pix_fmt", "yuv420p", chunkPath],
      { stdio: ["pipe", "ignore", "pipe"] }
    );
    let ffErr = "";
    ff.stderr.on("data", (d) => (ffErr += d.toString()));

    const t0 = Date.now();
    const count = endFrame - startFrame;
    for (let f = startFrame; f < endFrame; f++) {
      const t = f / FPS;
      const rf = await cdp.send("Runtime.evaluate", {
        expression: `window.renderFrame(${t.toFixed(5)}); void document.body.offsetHeight;`,
        returnByValue: true,
      });
      if (rf.exceptionDetails) {
        throw new Error(`renderFrame(${t.toFixed(3)}) failed: ${rf.exceptionDetails.exception?.description || rf.exceptionDetails.text}`);
      }
      const { data } = await cdp.send("Page.captureScreenshot", { format: "jpeg", quality: 93 });
      const buf = Buffer.from(data, "base64");
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r));
      if ((f - startFrame + 1) % 150 === 0) {
        console.log(`  [Worker ${workerIdx + 1}] ${f - startFrame + 1}/${count} frames (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
      }
    }

    ff.stdin.end();
    await new Promise((res, rej) => ff.on("close", (c) => (c === 0 ? res() : rej(new Error(ffErr.slice(-500))))));
    console.log(`✓ Worker ${workerIdx + 1} finished (${count}f) in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  } finally {
    if (cdp) cdp.close();
    chrome.kill("SIGKILL");
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }
}

async function runFF(args) {
  await new Promise((res, rej) => {
    const ff = spawn("ffmpeg", args, { stdio: ["ignore", "ignore", "pipe"] });
    let err = "";
    ff.stderr.on("data", (d) => (err += d.toString()));
    ff.on("close", (c) => (c === 0 ? res() : rej(new Error(err.slice(-500)))));
  });
}

async function main() {
  const tStart = Date.now();
  fs.mkdirSync(MOTION_DIR, { recursive: true });
  fs.mkdirSync(path.dirname(WEB_MP4), { recursive: true });

  synthesizeExtremeTrapAudio(AUDIO_WAV);

  const { server, port } = await startAssetServer();
  try {
    const mid = Math.ceil(TOTAL_FRAMES / WORKERS);
    const c0 = path.join(SCRATCH_DIR, "_exp_ext_0.mp4");
    const c1 = path.join(SCRATCH_DIR, "_exp_ext_1.mp4");

    await Promise.all([
      renderWorker(0, 0, mid, port, c0),
      renderWorker(1, mid, TOTAL_FRAMES, port, c1),
    ]);

    const listPath = path.join(SCRATCH_DIR, "_exp_ext_chunks.txt");
    fs.writeFileSync(listPath, [c0, c1].map((p) => `file '${p.replace(/\\/g, "/")}'`).join("\n"));

    await runFF([
      "-y", "-f", "concat", "-safe", "0", "-i", listPath, "-i", AUDIO_WAV,
      "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-shortest", "-movflags", "+faststart", MASTER_MP4,
    ]);

    await runFF([
      "-y", "-i", MASTER_MP4,
      "-c:v", "libx264", "-preset", "fast", "-crf", "24", "-maxrate", "3500k", "-bufsize", "7000k",
      "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", WEB_MP4,
    ]);

    const masterMB = (fs.statSync(MASTER_MP4).size / (1024 * 1024)).toFixed(2);
    const webMB = (fs.statSync(WEB_MP4).size / (1024 * 1024)).toFixed(2);
    console.log(`★ RENDERED EXTREME SENIOR-EDITOR RECAP MASTER (${masterMB} MB) & WEB (${webMB} MB) in ${((Date.now() - tStart) / 1000).toFixed(1)}s`);
  } finally {
    server.close();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
