// Builds public/sfx/*.wav and public/music/* from the downloaded CC0 packs (see public/SOURCES.md).
// No ffmpeg needed: a headless Chromium decodes, trims, fades, normalises and resamples each file,
// then writes 16-bit mono WAV (plays in every browser, Safari included).
// Usage: node scripts/build-audio.mjs <folder with interface-sounds/, keyboard/, chilllofir-loop.ogg>
import { chromium } from "@playwright/test"
import fs from "node:fs"
import path from "node:path"

const src = process.argv[2]
if (!src) throw new Error("Pass the folder that holds the downloaded packs")
const K = (f) => path.join(src, "interface-sounds", "Audio", f)

// name -> [source file, max seconds, sample rate, peak target]
const SFX = {
  received: [K("glass_001.ogg"), 0.6, 22050, 0.8],
  sent: [K("pluck_001.ogg"), 0.4, 22050, 0.7],
  drop: [K("drop_002.ogg"), 0.4, 22050, 0.8],
  notify: [K("bong_001.ogg"), 0.6, 22050, 0.8],
  success: [K("confirmation_001.ogg"), 0.8, 22050, 0.8],
  error: [K("error_008.ogg"), 0.5, 22050, 0.7],
  connect: [K("confirmation_002.ogg"), 0.9, 22050, 0.8],
  tick: [K("select_001.ogg"), 0.2, 22050, 0.5],
  typing: [path.join(src, "keyboard", "Human Typing", "human_vel-003.wav"), 2.5, 16000, 0.8],
}

const outSfx = path.resolve("public/sfx")
const outMusic = path.resolve("public/music")
fs.mkdirSync(outSfx, { recursive: true })
fs.mkdirSync(outMusic, { recursive: true })

const browser = await chromium.launch()
const page = await browser.newPage()

/** Runs in the page: decode -> mono -> trim leading silence -> cut -> fade out -> normalise -> resample -> WAV bytes (base64). */
async function render(b64, opts) {
  return page.evaluate(async ({ b64, maxSec, rate, peakTarget, loop }) => {
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
    const decoded = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(bytes.buffer)
    // mono mix
    const n = decoded.length
    const mono = new Float32Array(n)
    for (let c = 0; c < decoded.numberOfChannels; c++) {
      const d = decoded.getChannelData(c)
      for (let i = 0; i < n; i++) mono[i] += d[i] / decoded.numberOfChannels
    }
    // trim leading silence
    let start = 0
    while (start < n && Math.abs(mono[start]) < 0.01) start++
    const len = Math.min(n - start, Math.round(maxSec * decoded.sampleRate))
    const cut = mono.slice(start, start + len)
    // short fades (longer, symmetric ones for a loop so it joins without a click)
    const fadeIn = Math.round(decoded.sampleRate * (loop ? 0.05 : 0.003))
    const fadeOut = Math.round(decoded.sampleRate * (loop ? 0.05 : 0.02))
    for (let i = 0; i < fadeIn && i < cut.length; i++) cut[i] *= i / fadeIn
    for (let i = 0; i < fadeOut && i < cut.length; i++) cut[cut.length - 1 - i] *= i / fadeOut
    // resample with an offline context
    const buf = new AudioBuffer({ length: cut.length, numberOfChannels: 1, sampleRate: decoded.sampleRate })
    buf.copyToChannel(cut, 0)
    const ctx = new OfflineAudioContext(1, Math.ceil((cut.length * rate) / decoded.sampleRate), rate)
    const s = ctx.createBufferSource()
    s.buffer = buf
    s.connect(ctx.destination)
    s.start()
    const out = (await ctx.startRendering()).getChannelData(0)
    let peak = 0
    for (const v of out) peak = Math.max(peak, Math.abs(v))
    const g = peak > 0 ? peakTarget / peak : 1
    // 16-bit PCM WAV
    const dv = new DataView(new ArrayBuffer(44 + out.length * 2))
    const w = (o, str) => [...str].forEach((ch, i) => dv.setUint8(o + i, ch.charCodeAt(0)))
    w(0, "RIFF"); dv.setUint32(4, 36 + out.length * 2, true); w(8, "WAVE"); w(12, "fmt ")
    dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true); dv.setUint32(24, rate, true)
    dv.setUint32(28, rate * 2, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true); w(36, "data"); dv.setUint32(40, out.length * 2, true)
    for (let i = 0; i < out.length; i++) dv.setInt16(44 + i * 2, Math.max(-1, Math.min(1, out[i] * g)) * 0x7fff, true)
    let bin = ""
    const u8 = new Uint8Array(dv.buffer)
    for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode(...u8.subarray(i, i + 0x8000))
    return { b64: btoa(bin), seconds: out.length / rate }
  }, opts && { b64, ...opts })
}

for (const [name, [file, maxSec, rate, peakTarget]] of Object.entries(SFX)) {
  const r = await render(fs.readFileSync(file).toString("base64"), { maxSec, rate, peakTarget, loop: name === "typing" })
  const out = path.join(outSfx, `${name}.wav`)
  fs.writeFileSync(out, Buffer.from(r.b64, "base64"))
  console.log(`${name}.wav`, r.seconds.toFixed(2) + "s", Math.round(fs.statSync(out).size / 1024) + " KB")
}

// Phone ring: no clearly licensed recording was found, so it is generated with the Web Audio API
// (440 Hz + 480 Hz, two short bursts, like a desk phone).
const ring = await page.evaluate(async () => {
  const rate = 22050
  const ctx = new OfflineAudioContext(1, Math.round(rate * 0.95), rate)
  const g = ctx.createGain()
  g.gain.value = 0
  g.connect(ctx.destination)
  for (const f of [440, 480]) {
    const o = ctx.createOscillator()
    o.frequency.value = f
    o.connect(g)
    o.start()
  }
  for (const t0 of [0, 0.5]) {
    g.gain.setValueAtTime(0, t0)
    g.gain.linearRampToValueAtTime(0.35, t0 + 0.02)
    g.gain.setValueAtTime(0.35, t0 + 0.38)
    g.gain.linearRampToValueAtTime(0, t0 + 0.42)
  }
  const out = (await ctx.startRendering()).getChannelData(0)
  const dv = new DataView(new ArrayBuffer(44 + out.length * 2))
  const w = (o, str) => [...str].forEach((ch, i) => dv.setUint8(o + i, ch.charCodeAt(0)))
  w(0, "RIFF"); dv.setUint32(4, 36 + out.length * 2, true); w(8, "WAVE"); w(12, "fmt ")
  dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true); dv.setUint32(24, rate, true)
  dv.setUint32(28, rate * 2, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true); w(36, "data"); dv.setUint32(40, out.length * 2, true)
  for (let i = 0; i < out.length; i++) dv.setInt16(44 + i * 2, out[i] * 0x7fff, true)
  let bin = ""
  const u8 = new Uint8Array(dv.buffer)
  for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode(...u8.subarray(i, i + 0x8000))
  return btoa(bin)
})
fs.writeFileSync(path.join(outSfx, "ring.wav"), Buffer.from(ring, "base64"))
console.log("ring.wav (generated)", Math.round(fs.statSync(path.join(outSfx, "ring.wav")).size / 1024) + " KB")

// Music: the CC0 loop is used as published (OGG Vorbis, 97 s). Browsers that cannot play OGG get a soft generated pad.
fs.copyFileSync(path.join(src, "chilllofir-loop.ogg"), path.join(outMusic, "loop.ogg"))
console.log("music/loop.ogg", Math.round(fs.statSync(path.join(outMusic, "loop.ogg")).size / 1024) + " KB")
await browser.close()
