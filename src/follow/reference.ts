/**
 * What the app has heard of a video: fingerprints only, in 10-second pieces,
 * kept in IndexedDB on this device. No audio is stored.
 */
import { FRAMES_PER_SEC, type Hash } from "./fingerprint";

export const BUCKET_SEC = 10;
const BUCKET = BUCKET_SEC * FRAMES_PER_SEC;

/** `data` is hash, frame, hash, frame… with frames counted from the video's start. */
type Piece = { videoId: string; bucket: number; data: Uint32Array };

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("kidase.reference", 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore("pieces", { keyPath: ["videoId", "bucket"] });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("pieces", mode);
    const request = work(transaction.objectStore("pieces"));
    transaction.oncomplete = () => {
      db.close();
      resolve(request.result);
    };
    transaction.onerror = () => reject(transaction.error);
  });
}

export function readPieces(videoId: string): Promise<Piece[]> {
  return run("readonly", (store) =>
    store.getAll(IDBKeyRange.bound([videoId, 0], [videoId, Number.MAX_SAFE_INTEGER])),
  );
}

export async function taughtVideos(): Promise<{ videoId: string; seconds: number }[]> {
  const keys = await run("readonly", (store) => store.getAllKeys());
  const counts = new Map<string, number>();
  for (const key of keys as [string, number][]) counts.set(key[0], (counts.get(key[0]) ?? 0) + 1);
  return [...counts].map(([videoId, n]) => ({ videoId, seconds: n * BUCKET_SEC }));
}

/** Keeps whichever hearing of a piece was fuller. */
export async function writePiece(videoId: string, bucket: number, data: Uint32Array) {
  const old = await run<Piece | undefined>("readonly", (store) => store.get([videoId, bucket]));
  if (old && old.data.length * 0.8 > data.length) return;
  await run("readwrite", (store) => store.put({ videoId, bucket, data }));
}

export function hashesOf(data: Uint32Array): Hash[] {
  const out: Hash[] = [];
  for (let i = 0; i + 1 < data.length; i += 2) out.push([data[i], data[i + 1]]);
  return out;
}

/** Collects hashes while a video plays and saves each 10-second piece once it is passed. */
export class Teacher {
  private bucket = -1;
  private data: number[] = [];

  constructor(private videoId: string, private onSaved: () => void) {}

  add(hashes: Hash[]) {
    for (const [hash, frame] of hashes) {
      if (frame < 0) continue;
      const bucket = Math.floor(frame / BUCKET);
      if (bucket < this.bucket) continue;
      if (bucket > this.bucket) {
        this.flush();
        this.bucket = bucket;
      }
      this.data.push(hash, frame);
    }
  }

  flush() {
    if (this.data.length) {
      void writePiece(this.videoId, this.bucket, Uint32Array.from(this.data)).then(this.onSaved);
    }
    this.data = [];
    this.bucket = -1;
  }
}

/** Seconds ranges that have been heard, for showing to a person. */
export function coverage(buckets: number[]): [number, number][] {
  const ranges: [number, number][] = [];
  for (const bucket of [...buckets].sort((a, b) => a - b)) {
    const from = bucket * BUCKET_SEC;
    const last = ranges[ranges.length - 1];
    if (last && last[1] >= from) last[1] = from + BUCKET_SEC;
    else ranges.push([from, from + BUCKET_SEC]);
  }
  return ranges;
}

function toBase64(data: Uint32Array): string {
  const bytes = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  let text = "";
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(text);
}

function fromBase64(text: string): Uint32Array {
  const bytes = Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
  return new Uint32Array(bytes.buffer);
}

export type Named = { sectionId: string; atMs: number };

/** A file that moves what was learned from one device to another. */
export async function packReference(videoId: string, marks: Named[]) {
  const pieces = await readPieces(videoId);
  return {
    kind: "kidase-reference",
    version: 1,
    videoId,
    marks,
    pieces: pieces.map((piece) => ({ bucket: piece.bucket, data: toBase64(piece.data) })),
  };
}

export async function unpackReference(text: string): Promise<{ videoId: string; marks: Named[] }> {
  const file = JSON.parse(text) as Awaited<ReturnType<typeof packReference>>;
  if (file.kind !== "kidase-reference" || !/^[\w-]{11}$/.test(file.videoId)) {
    throw new Error("That is not a Kidase reference file.");
  }
  for (const piece of file.pieces) await writePiece(file.videoId, piece.bucket, fromBase64(piece.data));
  return { videoId: file.videoId, marks: file.marks ?? [] };
}
