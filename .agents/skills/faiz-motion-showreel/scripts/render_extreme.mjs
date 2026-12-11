import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawn } from "node:child_process";

const WORKSPACE = "d:\\Faiz Az-Zahra Website";
const PUBLIC_DIR = path.join(WORKSPACE, "public");
const MOTION_DIR = path.join(WORKSPACE, "motion");
const SCRATCH_DIR = "C:\\Users\\Faizzz\\.gemini\\antigravity\\brain\\a9f4d486-8ded-4c0a-bca8-28be75d96c4e\\scratch";
const SCENE_HTML = path.join(SCRATCH_DIR, "extreme_scene.html");
const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";

const FPS = 30;
const DURATION = 41.25; // Exact 22 bars @ 128 BPM
const TOTAL_FRAMES = Math.round(DURATION * FPS); // 1238 frames
const WORKERS = 2;
const BASE_DEBUG_PORT = 9251;
const OUTPUT_MP4 = path.join(MOTION_DIR, "FAIZ-SHOWREEL-EXTREME.mp4");

fs.mkdirSync(MOTION_DIR, { recursive: true });

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
};

/**
 * Synthesize 48kHz Stereo 128 BPM Electronic Cinematic Showreel Audio Track
 * Beat-locked kick, crisp hats, sidechained synth pads, bassline, whoosh risers & impact booms!
 */
function synthesizeShowreelAudio(wavPath) {
  const SR = 48000;
  const totalSamples = Math.floor(DURATION * SR);
  const left = new Float32Array(totalSamples);
  const right = new Float32Array(totalSamples);

  const BEAT = 60 / 128; // 0.46875s
  const HALF_BEAT = BEAT / 2;
  const SIXTEENTH = BEAT / 4;

  // Major transition timestamps for risers & cinematic impact drops
  const IMPACT_TIMES = [
    1.875, 4.6875, 7.500, 10.3125, 13.59375, 16.875,
    19.21875, 21.5625, 23.90625, 26.250, 28.59375, 30.9375, 33.28125,
    35.625, 38.4375,
  ];
  const STROBE_HITS = [0.0, 0.234375, 0.46875, 0.703125, 0.9375, 1.171875, 1.40625, 1.640625];

  // Chord progression in D minor (Dm9 -> Bbmaj7 -> Fmaj7 -> Csus4, 2 bars each)
  const CHORDS = [
    [146.83, 220.0, 261.63, 329.63, 349.23], // Dm9
    [116.54, 174.61, 220.0, 293.66, 349.23], // Bbmaj7
    [174.61, 220.0, 261.63, 329.63, 440.0],  // Fmaj7
    [130.81, 196.0, 261.63, 293.66, 392.0],  // C9
  ];
  const BASS_ROOTS = [73.42, 58.27, 87.31, 65.41]; // D2, Bb1, F2, C2

  // Deterministic PRNG for silky stereo noise (hi-hats & risers)
  let seed = 1337;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed / 0xffffffff) * 2 - 1;
  };

  // 1. Add Sidechained Atmospheric Synth Pad + Pumping Sub Bass (1.875s -> 40.6s)
  let lpL = 0, lpR = 0;
  for (let i = 0; i < totalSamples; i++) {
    const t = i / SR;
    if (t < 1.85 || t > DURATION - 0.1) continue;

    const bar = Math.floor((t - 1.875) / (BEAT * 4));
    const chordIdx = ((bar >> 1) % CHORDS.length + CHORDS.length) % CHORDS.length;
    const chord = CHORDS[chordIdx];
    const root = BASS_ROOTS[chordIdx];

    // Sidechain ducking curve synced to every kick beat
    const beatPos = ((t % BEAT) + BEAT) % BEAT;
    const sidechain = t >= 4.6875 && t < 38.4375 ? Math.min(1, 0.16 + Math.pow(beatPos / BEAT, 0.55) * 0.84) : 0.85;
    const outroEnv = t > 38.4375 ? Math.max(0, 1 - (t - 38.4375) / 2.7) : 1;
    const energyBoost = t >= 35.625 && t < 38.4375 ? 1.25 : 1.0;

    // Warm detuned stereo pad
    let padL = 0, padR = 0;
    for (let c = 0; c < chord.length; c++) {
      const f = chord[c];
      padL += Math.sin(2 * Math.PI * (f * 0.9985) * t + c) * 0.055;
      padR += Math.sin(2 * Math.PI * (f * 1.0015) * t + c * 1.3) * 0.055;
    }

    // Driving 8th-note bass pulse during project showcase (4.6875s -> 38.4375s)
    let bass = 0;
    if (t >= 4.6875 && t < 38.4375) {
      const subPos = (t % HALF_BEAT) / HALF_BEAT;
      const bassEnv = Math.exp(-subPos * 4.5);
      const octave = Math.floor(t / HALF_BEAT) % 4 === 3 ? 2 : 1;
      const bf = root * octave;
      bass = (Math.sin(2 * Math.PI * bf * t) * 0.24 + Math.sin(4 * Math.PI * bf * t) * 0.08) * bassEnv * sidechain;
    }

    // Sparkly 16th-note arpeggio shimmer in climax & showcase
    let arp = 0;
    if (t >= 4.6875 && t < 38.4375) {
      const stepIdx = Math.floor(t / SIXTEENTH);
      const stepPos = (t % SIXTEENTH) / SIXTEENTH;
      const af = chord[stepIdx % chord.length] * 2;
      arp = Math.sin(2 * Math.PI * af * t) * Math.exp(-stepPos * 9) * 0.045 * energyBoost;
    }

    // Subtle gentle low-pass smoothing
    const rawL = (padL * sidechain * energyBoost + bass + arp * 0.85) * outroEnv;
    const rawR = (padR * sidechain * energyBoost + bass + arp * 1.15) * outroEnv;
    lpL += (rawL - lpL) * 0.35;
    lpR += (rawR - lpR) * 0.35;
    left[i] += lpL;
    right[i] += lpR;
  }

  // Helper: Add Punchy Kick Drum
  const addKick = (startTime, gain = 0.62) => {
    const startIdx = Math.floor(startTime * SR);
    const len = Math.floor(0.28 * SR);
    let phase = 0;
    for (let k = 0; k < len && startIdx + k < totalSamples; k++) {
      const kt = k / SR;
      const freq = 44 + 135 * Math.exp(-kt * 32);
      phase += (2 * Math.PI * freq) / SR;
      const env = Math.exp(-kt * 13);
      const click = Math.exp(-kt * 180) * 0.35;
      const s = (Math.sin(phase) * env + click * rand()) * gain;
      left[startIdx + k] += s;
      right[startIdx + k] += s;
    }
  };

  // Helper: Add Crisp Electronic Hi-Hat / Tick
  const addHat = (startTime, gain = 0.14, decay = 48, pan = 0) => {
    const startIdx = Math.floor(startTime * SR);
    const len = Math.floor(0.12 * SR);
    let prev = 0;
    for (let k = 0; k < len && startIdx + k < totalSamples; k++) {
      const kt = k / SR;
      const n = rand();
      const hp = n - prev * 0.85; // crisp high-pass metallic noise
      prev = n;
      const s = hp * Math.exp(-kt * decay) * gain;
      left[startIdx + k] += s * (1 - Math.max(0, pan));
      right[startIdx + k] += s * (1 + Math.min(0, pan));
    }
  };

  // Helper: Add Snare/Clap on Beats 2 & 4
  const addClap = (startTime, gain = 0.24) => {
    const startIdx = Math.floor(startTime * SR);
    const len = Math.floor(0.18 * SR);
    let lp = 0;
    for (let k = 0; k < len && startIdx + k < totalSamples; k++) {
      const kt = k / SR;
      const burst = (kt < 0.012 || (kt > 0.016 && kt < 0.028) ? 1.25 : 0.75) * Math.exp(-kt * 24);
      const n = rand();
      lp += (n - lp) * 0.45;
      const tone = Math.sin(2 * Math.PI * 195 * kt) * Math.exp(-kt * 35) * 0.35;
      const s = ((n - lp * 0.4) * burst + tone) * gain;
      left[startIdx + k] += s * 0.96;
      right[startIdx + k] += s * 1.04;
    }
  };

  // Helper: Cinematic Sub-Bass Impact Boom + Whip Whoosh Riser
  const addImpactAndWhoosh = (hitTime, gain = 0.58, withRiser = true) => {
    // Pre-hit stereo whoosh riser (0.35s leading into the cut!)
    if (withRiser && hitTime > 0.4) {
      const rLen = Math.floor(0.36 * SR);
      const rStart = Math.max(0, Math.floor((hitTime - 0.36) * SR));
      let fL = 0, fR = 0;
      for (let k = 0; k < rLen && rStart + k < totalSamples; k++) {
        const p = k / rLen;
        const alpha = 0.03 + p * p * 0.55;
        const nL = rand(), nR = rand();
        fL += (nL - fL) * alpha;
        fR += (nR - fR) * alpha;
        const env = Math.pow(p, 2.2) * 0.22;
        left[rStart + k] += fL * env;
        right[rStart + k] += fR * env;
      }
    }
    // Deep cinematic sub-drop boom
    const startIdx = Math.floor(hitTime * SR);
    const len = Math.floor(0.75 * SR);
    let phase = 0;
    for (let k = 0; k < len && startIdx + k < totalSamples; k++) {
      const kt = k / SR;
      const freq = 36 + 88 * Math.exp(-kt * 9);
      phase += (2 * Math.PI * freq) / SR;
      const env = Math.exp(-kt * 4.5);
      const s = Math.sin(phase) * env * gain;
      left[startIdx + k] += s;
      right[startIdx + k] += s;
    }
  };

  // Cold-open rapid strobe ticks
  STROBE_HITS.forEach((st, idx) => {
    addHat(st, 0.22, 28, idx % 2 === 0 ? -0.3 : 0.3);
    addKick(st, 0.36);
  });

  // Main 128 BPM beat groove (4.6875s -> 38.4375s)
  for (let b = 0; b < 72; b++) {
    const bt = 4.6875 + b * BEAT;
    if (bt >= 38.4375) break;
    addKick(bt, 0.56);
    if (b % 2 === 1) addClap(bt, 0.22);
    addHat(bt + HALF_BEAT, 0.14, 34, (b % 2 === 0 ? 0.25 : -0.25));
    addHat(bt + SIXTEENTH * 3, 0.08, 65, -0.2);
  }

  // Impact booms + risers on every major editorial transition!
  IMPACT_TIMES.forEach((it, idx) => {
    const big = idx === 0 || idx === 1 || idx >= IMPACT_TIMES.length - 2;
    addImpactAndWhoosh(it, big ? 0.64 : 0.42, true);
  });

  // Master soft clip limiter + write 16-bit Stereo PCM WAV
  const dataBytes = totalSamples * 4;
  const buf = Buffer.alloc(44 + dataBytes);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write("WAVE", 8);
  buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(2, 22); // Stereo
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(dataBytes, 40);

  let offset = 44;
  for (let i = 0; i < totalSamples; i++) {
    const fadeOut = i > totalSamples - SR * 0.4 ? (totalSamples - i) / (SR * 0.4) : 1;
    const sL = Math.tanh(left[i] * 1.15) * 0.92 * fadeOut;
    const sR = Math.tanh(right[i] * 1.15) * 0.92 * fadeOut;
    buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(sL * 32767))), offset);
    buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(sR * 32767))), offset + 2);
    offset += 4;
  }

  fs.writeFileSync(wavPath, buf);
  console.log(`♪ Synthesized 48kHz Stereo Beat-Synced Audio (${(buf.length / (1024 * 1024)).toFixed(2)} MB)`);
}

function startAssetServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
      if (urlPath === "/extreme_scene.html") {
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

async function waitForBrowserWs(port) {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/version`);
      const info = await res.json();
      if (info.webSocketDebuggerUrl) return info.webSocketDebuggerUrl;
    } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error("Chrome DevTools did not respond");
}

class CDP {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.id = 1;
    this.pending = new Map();
  }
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
  close() {
    if (this.ws) this.ws.close();
  }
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

async function renderChunkWorker(workerIdx, startFrame, endFrame, assetPort, chunkPath) {
  const port = BASE_DEBUG_PORT + workerIdx;
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), `extreme-chrome-${workerIdx}-`));
  const chrome = spawn(
    CHROME_PATH,
    [
      "--headless=new",
      "--disable-gpu-sandbox",
      "--no-first-run",
      "--no-default-browser-check",
      "--hide-scrollbars",
      "--window-size=1920,1080",
      "--force-device-scale-factor=1",
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${userDataDir}`,
      `http://127.0.0.1:${assetPort}/extreme_scene.html`,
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
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 1920,
      height: 1080,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await cdp.send("Page.navigate", { url: `http://127.0.0.1:${assetPort}/extreme_scene.html` });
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

    const pre = await cdp.send(
      "Runtime.evaluate",
      { expression: "window.preloadAllAssets()", awaitPromise: true, returnByValue: true },
      30000
    );
    if (pre.exceptionDetails) {
      throw new Error(`preloadAllAssets failed: ${pre.exceptionDetails.exception?.description || pre.exceptionDetails.text}`);
    }
    if (!pre.result?.value || pre.result.value.wallLoaded < 18) {
      throw new Error(`3D Wall integrity check failed: wallLoaded=${JSON.stringify(pre.result?.value)}`);
    }

    const ff = spawn(
      "ffmpeg",
      [
        "-y",
        "-f", "image2pipe",
        "-vcodec", "mjpeg",
        "-framerate", String(FPS),
        "-i", "-",
        "-c:v", "libx264",
        "-preset", "fast",
        "-crf", "16",
        "-pix_fmt", "yuv420p",
        chunkPath,
      ],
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
      const { data } = await cdp.send("Page.captureScreenshot", {
        format: "jpeg",
        quality: 93,
      });
      const buf = Buffer.from(data, "base64");
      if (!ff.stdin.write(buf)) {
        await new Promise((r) => ff.stdin.once("drain", r));
      }
      if ((f - startFrame + 1) % 100 === 0) {
        console.log(`  [Worker ${workerIdx + 1}] ${f - startFrame + 1}/${count} frames (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
      }
    }

    ff.stdin.end();
    await new Promise((resolve, reject) => {
      ff.on("close", (code) => {
        if (code === 0) resolve();
        else reject(new Error(`Chunk ${workerIdx} ffmpeg failed: ${ffErr.slice(-500)}`));
      });
    });

    console.log(`✓ Worker ${workerIdx + 1} finished (${count}f) in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  } finally {
    if (cdp) cdp.close();
    chrome.kill("SIGKILL");
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }
}

async function main() {
  const tStart = Date.now();
  const audioPath = path.join(SCRATCH_DIR, "_extreme_audio.wav");
  if (!fs.existsSync(audioPath)) {
    synthesizeShowreelAudio(audioPath);
  } else {
    console.log("♪ Reusing synthesized 48kHz Stereo Beat-Synced Audio");
  }

  const { server, port } = await startAssetServer();
  try {
    const chunkSize = Math.ceil(TOTAL_FRAMES / WORKERS);
    const chunkPaths = [];
    const jobs = [];

    for (let w = 0; w < WORKERS; w++) {
      const s = w * chunkSize;
      const e = Math.min(TOTAL_FRAMES, s + chunkSize);
      const cp = path.join(SCRATCH_DIR, `_chunk_${w}.mp4`);
      chunkPaths.push(cp);
      jobs.push(renderChunkWorker(w, s, e, port, cp));
    }

    await Promise.all(jobs);

    // Concatenate all chunks losslessly + mux 48kHz stereo beat-synced audio!
    const concatList = path.join(SCRATCH_DIR, "_chunks.txt");
    fs.writeFileSync(
      concatList,
      chunkPaths.map((p) => `file '${p.replace(/\\/g, "/")}'`).join("\n")
    );

    await new Promise((resolve, reject) => {
      const ff = spawn(
        "ffmpeg",
        [
          "-y",
          "-f", "concat",
          "-safe", "0",
          "-i", concatList,
          "-i", audioPath,
          "-c:v", "copy",
          "-c:a", "aac",
          "-b:a", "256k",
          "-shortest",
          "-movflags", "+faststart",
          OUTPUT_MP4,
        ],
        { stdio: ["ignore", "ignore", "pipe"] }
      );
      let err = "";
      ff.stderr.on("data", (d) => (err += d.toString()));
      ff.on("close", (code) => {
        if (code === 0) resolve();
        else reject(new Error(`Mux failed: ${err.slice(-600)}`));
      });
    });

    const webMp4 = path.join(PUBLIC_DIR, "motion", "showreel.mp4");
    await new Promise((resolve, reject) => {
      const ff = spawn(
        "ffmpeg",
        [
          "-y", "-i", OUTPUT_MP4,
          "-c:v", "libx264", "-preset", "fast", "-crf", "24", "-maxrate", "3500k", "-bufsize", "7000k",
          "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", webMp4,
        ],
        { stdio: ["ignore", "ignore", "pipe"] }
      );
      let err = "";
      ff.stderr.on("data", (d) => (err += d.toString()));
      ff.on("close", (code) => {
        if (code === 0) resolve();
        else reject(new Error(`Web transcode failed: ${err.slice(-500)}`));
      });
    });

    const sizeMB = (fs.statSync(OUTPUT_MP4).size / (1024 * 1024)).toFixed(2);
    const webMB = (fs.statSync(webMp4).size / (1024 * 1024)).toFixed(2);
    console.log(
      `★ EXTREME SHOWREEL COMPLETE: ${path.basename(OUTPUT_MP4)} (${sizeMB} MB) + showreel.mp4 (${webMB} MB) in ${((Date.now() - tStart) / 1000).toFixed(1)}s`
    );
  } finally {
    server.close();
  }
}

main().catch((err) => {
  console.error("EXTREME RENDER ERROR:", err);
  process.exit(1);
});
