import { RATE } from "./fingerprint";

/**
 * Microphone as 8 kHz mono chunks. The phone's echo and noise filters are turned
 * off: they would remove the chant, especially when it comes from this device.
 * Nothing is recorded or uploaded.
 */
export async function listen(onChunk: (samples: Float32Array) => void): Promise<() => void> {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error("The microphone needs an HTTPS address.");
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
  });
  const context = new AudioContext();
  await context.resume();
  const source = context.createMediaStreamSource(stream);
  const node = context.createScriptProcessor(4096, 1, 1);
  const step = context.sampleRate / RATE;
  let rest = new Float32Array(0);
  let position = 0;

  node.onaudioprocess = (event) => {
    const input = event.inputBuffer.getChannelData(0);
    const joined = new Float32Array(rest.length + input.length);
    joined.set(rest);
    joined.set(input, rest.length);
    const out: number[] = [];
    // Averaging each step is a cheap low-pass before dropping to 8 kHz.
    while (position + step <= joined.length) {
      let sum = 0;
      const from = Math.floor(position);
      const to = Math.floor(position + step);
      for (let i = from; i < to; i++) sum += joined[i];
      out.push(sum / (to - from));
      position += step;
    }
    const used = Math.floor(position);
    rest = joined.slice(used);
    position -= used;
    onChunk(Float32Array.from(out));
  };
  source.connect(node);
  node.connect(context.destination);

  return () => {
    node.onaudioprocess = null;
    node.disconnect();
    source.disconnect();
    stream.getTracks().forEach((track) => track.stop());
    void context.close();
  };
}
