/**
 * Browser-side video assembly: draws each scene image (slow zoom), heading and
 * timed subtitles on a canvas while the narration plays into a MediaRecorder.
 * Output: a WebM (or MP4 where supported) Blob.
 */

export type ComposedScene = {
  heading: string;
  narration: string;
  imageBase64: string;
  imageMime: string;
  audioBase64: string;
};

const W = 1280;
const H = 720;
const GAP = 0.6; // seconds of breathing room between scenes
const INTRO = 2.5;

function b64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function loadImage(b64: string, mime: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("A scene image could not be loaded."));
    img.src = `data:${mime};base64,${b64}`;
  });
}

function splitSubtitles(text: string): string[] {
  const sentences = text.replace(/\s+/g, " ").match(/[^.!?]+[.!?]*/g) ?? [text];
  const chunks: string[] = [];
  for (const s of sentences) {
    const words = s.trim().split(" ");
    for (let i = 0; i < words.length; i += 14) chunks.push(words.slice(i, i + 14).join(" "));
  }
  return chunks.filter(Boolean);
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = w;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

function pickMime(): string {
  // MP4 (H.264/AAC) first: plays natively on iPhone, Android and desktop.
  const options = [
    "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
    "video/mp4;codecs=avc1,mp4a",
    "video/mp4",
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm",
  ];
  for (const m of options) if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(m)) return m;
  throw new Error("This browser cannot record video. Please use a recent Chrome, Edge or Firefox.");
}

export async function composeLessonVideo(
  title: string,
  scenes: ComposedScene[],
  onProgress: (fraction: number) => void,
): Promise<{ blob: Blob; mime: string; duration: number }> {
  const mime = pickMime();
  const AudioCtx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const audioCtx = new AudioCtx();
  await audioCtx.resume();

  const prepared = await Promise.all(
    scenes.map(async (s) => {
      const bytes = b64ToBytes(s.audioBase64);
      const buffer = await audioCtx.decodeAudioData(bytes.buffer.slice(0) as ArrayBuffer);
      const image = await loadImage(s.imageBase64, s.imageMime);
      return { ...s, buffer, image, subs: splitSubtitles(s.narration) };
    }),
  );

  // Timeline
  let t = INTRO;
  const timeline = prepared.map((p) => {
    const start = t;
    t += p.buffer.duration + GAP;
    return { ...p, start, end: start + p.buffer.duration };
  });
  const total = t + 0.5;

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const dest = audioCtx.createMediaStreamDestination();
  const stream = new MediaStream([...canvas.captureStream(30).getVideoTracks(), ...dest.stream.getAudioTracks()]);
  const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 3_000_000 });
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);

  const draw = (now: number) => {
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#1e293b");
    bg.addColorStop(1, "#0f172a");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    if (now < INTRO) {
      ctx.fillStyle = "#f8fafc";
      ctx.font = "bold 56px system-ui, sans-serif";
      ctx.textAlign = "center";
      wrap(ctx, title, W - 200).forEach((l, i, arr) => ctx.fillText(l, W / 2, H / 2 - (arr.length - 1) * 34 + i * 68));
      ctx.font = "24px system-ui, sans-serif";
      ctx.fillStyle = "#94a3b8";
      ctx.fillText("Learnify AI lesson", W / 2, H - 80);
      return;
    }
    const scene = timeline.find((s) => now >= s.start && now < s.end + GAP) ?? timeline[timeline.length - 1]!;
    const local = Math.max(0, now - scene.start);
    const progress = Math.min(1, local / (scene.end - scene.start + GAP));
    const zoom = 1 + progress * 0.08;
    const img = scene.image;
    const scale = Math.max(W / img.width, H / img.height) * zoom;
    const iw = img.width * scale;
    const ih = img.height * scale;
    ctx.globalAlpha = Math.min(1, local / 0.5);
    ctx.drawImage(img, (W - iw) / 2, (H - ih) / 2, iw, ih);
    ctx.globalAlpha = 1;

    // Heading
    ctx.textAlign = "left";
    ctx.font = "bold 34px system-ui, sans-serif";
    const hw = ctx.measureText(scene.heading).width;
    ctx.fillStyle = "rgba(15,23,42,0.78)";
    ctx.fillRect(40, 36, hw + 40, 58);
    ctx.fillStyle = "#f8fafc";
    ctx.fillText(scene.heading, 60, 76);

    // Subtitles timed proportionally to text length
    const dur = scene.end - scene.start;
    const totalChars = scene.subs.reduce((a, s) => a + s.length, 0) || 1;
    let acc = 0;
    let sub = scene.subs[scene.subs.length - 1] ?? "";
    for (const s of scene.subs) {
      acc += s.length;
      if (local <= (acc / totalChars) * dur) {
        sub = s;
        break;
      }
    }
    if (local <= dur + 0.1 && sub) {
      ctx.font = "30px system-ui, sans-serif";
      ctx.textAlign = "center";
      const lines = wrap(ctx, sub, W - 240);
      const boxH = lines.length * 40 + 24;
      ctx.fillStyle = "rgba(0,0,0,0.65)";
      ctx.fillRect(100, H - 50 - boxH, W - 200, boxH);
      ctx.fillStyle = "#ffffff";
      lines.forEach((l, i) => ctx.fillText(l, W / 2, H - 50 - boxH + 42 + i * 40));
    }
  };

  draw(0);
  const t0 = audioCtx.currentTime + 0.2;
  for (const s of timeline) {
    const src = audioCtx.createBufferSource();
    src.buffer = s.buffer;
    src.connect(dest);
    src.start(t0 + s.start);
  }
  recorder.start(1000);

  // setInterval keeps drawing even if requestAnimationFrame is throttled.
  await new Promise<void>((resolve) => {
    const timer = setInterval(() => {
      const now = audioCtx.currentTime - t0;
      draw(Math.max(0, now));
      onProgress(Math.min(1, Math.max(0, now / total)));
      if (now >= total) {
        clearInterval(timer);
        resolve();
      }
    }, 1000 / 30);
  });

  const blob = await new Promise<Blob>((resolve) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mime.split(";")[0]! }));
    recorder.stop();
  });
  stream.getTracks().forEach((tr) => tr.stop());
  await audioCtx.close();
  if (blob.size < 10_000) throw new Error("The video recording came out empty. Please try again.");
  return { blob, mime: mime.split(";")[0]!, duration: total };
}
