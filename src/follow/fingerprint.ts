/**
 * Landmark audio fingerprinting: finds where a few seconds of sound sit inside a
 * recording heard before. It recognizes the same recording, not the same prayer
 * sung by someone else.
 */
export const RATE = 8000;
const SIZE = 1024;
const HOP = 256;
export const FRAMES_PER_SEC = RATE / HOP;

/** A hash and the frame it was heard at. */
export type Hash = [hash: number, frame: number];

const BANDS = [6, 24, 48, 90, 160, 280, 500];
const AROUND = 3;

const window_ = Float32Array.from({ length: SIZE }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / SIZE));
const cos = Float32Array.from({ length: SIZE / 2 }, (_, i) => Math.cos((2 * Math.PI * i) / SIZE));
const sin = Float32Array.from({ length: SIZE / 2 }, (_, i) => -Math.sin((2 * Math.PI * i) / SIZE));

function spectrum(samples: Float32Array): Float32Array {
  const re = new Float32Array(SIZE);
  const im = new Float32Array(SIZE);
  for (let i = 0, j = 0; i < SIZE; i++) {
    re[j] = samples[i] * window_[i];
    let bit = SIZE >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
  }
  for (let len = 2; len <= SIZE; len <<= 1) {
    const step = SIZE / len;
    for (let start = 0; start < SIZE; start += len) {
      for (let k = 0; k < len / 2; k++) {
        const a = start + k;
        const b = a + len / 2;
        const tr = re[b] * cos[k * step] - im[b] * sin[k * step];
        const ti = re[b] * sin[k * step] + im[b] * cos[k * step];
        re[b] = re[a] - tr;
        im[b] = im[a] - ti;
        re[a] += tr;
        im[a] += ti;
      }
    }
  }
  return Float32Array.from({ length: SIZE / 2 }, (_, i) => Math.log(1e-9 + Math.hypot(re[i], im[i])));
}

/** Feed it 8 kHz mono audio in pieces; it returns the new hashes each time. */
export class Fingerprinter {
  private buffer = new Float32Array(0);
  private frames: Float32Array[] = [];
  private frame = 0;
  private peaks: { frame: number; bin: number }[] = [];

  push(samples: Float32Array): Hash[] {
    const joined = new Float32Array(this.buffer.length + samples.length);
    joined.set(this.buffer);
    joined.set(samples, this.buffer.length);
    const out: Hash[] = [];
    let at = 0;
    for (; at + SIZE <= joined.length; at += HOP) {
      this.frames.push(spectrum(joined.subarray(at, at + SIZE)));
      this.frame++;
      if (this.frames.length > AROUND * 2 + 1) this.frames.shift();
      if (this.frames.length === AROUND * 2 + 1) this.pick(out);
    }
    this.buffer = joined.slice(at);
    return out;
  }

  /** A peak is the loudest point in its band and among its neighbours. */
  private pick(out: Hash[]) {
    const frame = this.frame - 1 - AROUND;
    const middle = this.frames[AROUND];
    let mean = 0;
    for (const value of middle) mean += value;
    mean /= middle.length;

    for (let band = 0; band + 1 < BANDS.length; band++) {
      let bin = BANDS[band];
      for (let i = bin + 1; i < BANDS[band + 1]; i++) if (middle[i] > middle[bin]) bin = i;
      const level = middle[bin];
      if (level < mean + 1.5 || level < -3) continue;
      const beaten = this.frames.some((other, t) => {
        for (let i = bin - AROUND; i <= bin + AROUND; i++) {
          if (other[i] > level || (t < AROUND && i === bin && other[i] === level)) return true;
        }
        return false;
      });
      if (beaten) continue;

      // Pair this peak with a few earlier ones.
      let pairs = 0;
      for (let i = this.peaks.length - 1; i >= 0 && pairs < 6; i--) {
        const anchor = this.peaks[i];
        const dt = frame - anchor.frame;
        if (dt > 63) break;
        if (dt < 1 || Math.abs(anchor.bin - bin) > 128) continue;
        out.push([(anchor.bin << 15) | (bin << 6) | dt, anchor.frame]);
        pairs++;
      }
      this.peaks.push({ frame, bin });
      if (this.peaks.length > 200) this.peaks.splice(0, 100);
    }
  }
}

export type Index = Map<number, number[]>;

export function addToIndex(index: Index, hashes: Iterable<Hash>) {
  for (const [hash, frame] of hashes) {
    const list = index.get(hash);
    if (list) list.push(frame);
    else index.set(hash, [frame]);
  }
}

export type Match = {
  /** Add this to a query frame to get the reference frame. */
  offset: number;
  score: number;
  /** Best score somewhere else. A close runner-up means "could be either". */
  rival: number;
};

/**
 * `expected` is the offset that would mean "the recording simply kept playing".
 * Chant repeats, so a near-equal hit there beats the same words elsewhere.
 */
export function match(index: Index, query: Hash[], expected: number | null): Match | null {
  const votes = new Map<number, number>();
  for (const [hash, frame] of query) {
    const found = index.get(hash);
    if (!found || found.length > 300) continue;
    for (const ref of found) {
      const offset = ref - frame;
      votes.set(offset, (votes.get(offset) ?? 0) + 1);
    }
  }
  const score = (offset: number) =>
    (votes.get(offset - 1) ?? 0) + (votes.get(offset) ?? 0) + (votes.get(offset + 1) ?? 0);

  let best: number | null = null;
  let bestScore = 0;
  for (const offset of votes.keys()) {
    const value = score(offset);
    if (value > bestScore) {
      best = offset;
      bestScore = value;
    }
  }
  if (best === null) return null;

  if (expected !== null) {
    let near: number | null = null;
    let nearScore = 0;
    for (let offset = expected - 45; offset <= expected + 45; offset++) {
      const value = score(offset);
      if (value > nearScore) {
        near = offset;
        nearScore = value;
      }
    }
    if (near !== null && nearScore >= bestScore * 0.6) {
      best = near;
      bestScore = nearScore;
    }
  }

  let rival = 0;
  for (const offset of votes.keys()) {
    if (Math.abs(offset - best) > 90) rival = Math.max(rival, score(offset));
  }
  return { offset: best, score: bestScore, rival };
}

export function trusted(found: Match, expected: number | null): boolean {
  if (expected !== null && Math.abs(found.offset - expected) <= 45) return found.score >= 6;
  return found.score >= 10 && found.score >= found.rival * 1.5;
}
