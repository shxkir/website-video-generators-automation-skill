/* The sound bed, made from arithmetic so there is nothing to license:
   a low pad, a swell into each cut and a tick on each thing that happens. */
import { writeFileSync } from 'node:fs';

export function sound(file, seconds, cuts, ticks) {
  const rate = 44100, n = Math.round(seconds * rate), a = new Float32Array(n);
  let seed = 7, low = 0;
  const noise = () => ((seed = (seed * 48271) % 2147483647) / 1073741823.5) - 1;
  for (let i = 0; i < n; i += 1) {
    const t = i / rate, fade = Math.min(1, t / 1.5, (seconds - t) / 1.5);
    a[i] = [55, 110.2, 164.8, 220.4].reduce((s, f, k) => s + Math.sin(2 * Math.PI * f * t) * [0.09, 0.055, 0.035, 0.018][k], 0) * fade * (0.85 + 0.15 * Math.sin(t * 0.8));
  }
  for (const cut of cuts) {
    for (let i = Math.round((cut - 0.45) * rate); i < (cut + 0.25) * rate; i += 1) {
      if (i < 0 || i >= n) continue;
      const x = i / rate - cut, env = x < 0 ? (1 + x / 0.45) ** 3 : Math.exp(-x * 14);
      low += (noise() - low) * (0.02 + env * 0.18);
      a[i] += low * env * 0.5;
    }
  }
  for (const at of ticks) {
    for (let i = 0; i < 0.16 * rate; i += 1) {
      const j = Math.round(at * rate) + i;
      if (j < n) a[j] += Math.sin(2 * Math.PI * 1320 * (i / rate)) * Math.exp(-(i / rate) * 38) * 0.22;
    }
  }
  const out = Buffer.alloc(44 + n * 2);
  out.write('RIFF', 0); out.writeUInt32LE(36 + n * 2, 4); out.write('WAVEfmt ', 8); out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20); out.writeUInt16LE(1, 22); out.writeUInt32LE(rate, 24); out.writeUInt32LE(rate * 2, 28);
  out.writeUInt16LE(2, 32); out.writeUInt16LE(16, 34); out.write('data', 36); out.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i += 1) out.writeInt16LE(Math.round(Math.max(-1, Math.min(1, a[i])) * 32767), 44 + i * 2);
  writeFileSync(file, out);
}
