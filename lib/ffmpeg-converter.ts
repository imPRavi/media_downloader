import { spawn } from "child_process";
import { PassThrough } from "stream";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const ffmpegPath: string = require("ffmpeg-static");

/**
 * Converts an HLS .m3u8 URL to a streaming fragmented MP4.
 * Returns a Promise that resolves with the stream once ffmpeg starts
 * producing output, or rejects if ffmpeg fails to start.
 */
export function convertHlsToMp4Stream(m3u8Url: string): Promise<PassThrough> {
  return new Promise((resolve, reject) => {
    const passThrough = new PassThrough();
    let resolved = false;
    let stderrBuf = "";

    const args = [
      "-y",
      "-i", m3u8Url,
      // Select best video + audio streams
      "-map", "0:v:0", "-map", "0:a:0",
      "-c", "copy",
      "-movflags", "frag_keyframe+empty_moov",
      "-bsf:a", "aac_adtstoasc",
      "-f", "mp4",
      "pipe:1",
    ];

    console.log("[ffmpeg] cmd:", ffmpegPath, args.join(" "));

    const proc = spawn(ffmpegPath, args);

    proc.stdout.on("data", (chunk: Buffer) => {
      if (!resolved) {
        resolved = true;
        resolve(passThrough);
      }
      passThrough.push(chunk);
    });

    proc.stdout.on("end", () => {
      if (!resolved) {
        // ffmpeg produced no output at all
        reject(new Error("ffmpeg produced no output"));
        return;
      }
      passThrough.push(null); // signal end
    });

    proc.stderr.on("data", (chunk: Buffer) => {
      stderrBuf += chunk.toString();
      // Keep last 2KB to avoid memory bloat on long encodes
      if (stderrBuf.length > 2048) stderrBuf = stderrBuf.slice(-2048);
    });

    proc.on("error", (err) => {
      console.error("[ffmpeg spawn error]", err);
      if (!resolved) {
        reject(err);
      } else {
        passThrough.destroy(err);
      }
    });

    proc.on("close", (code) => {
      if (code !== 0) {
        const errMsg = `ffmpeg exited with code ${code}`;
        console.error("[ffmpeg]", errMsg);
        // Log the last part of stderr for debugging
        const relevantStderr = stderrBuf
          .split("\n")
          .filter((l) => /error|invalid|failed|no such|unable/i.test(l))
          .join("\n");
        if (relevantStderr) console.error("[ffmpeg stderr]", relevantStderr);

        if (!resolved) {
          reject(new Error(errMsg));
        } else {
          passThrough.destroy(new Error(errMsg));
        }
      } else {
        console.log("[ffmpeg] done");
      }
    });

    // Kill ffmpeg if the downstream consumer aborts
    passThrough.on("close", () => {
      if (!proc.killed) proc.kill("SIGTERM");
    });
  });
}

/**
 * Converts an HLS .m3u8 stream to a complete MP4 Buffer.
 * Required when adding to a ZIP archive (archiver needs the full entry).
 */
export async function convertHlsToMp4Buffer(m3u8Url: string): Promise<Buffer> {
  const stream = await convertHlsToMp4Stream(m3u8Url);
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    stream.on("data", (chunk: Buffer) => chunks.push(chunk));
    stream.on("end", () => resolve(Buffer.concat(chunks)));
    stream.on("error", reject);
  });
}

/** Convert a Node.js Readable stream to a Web API ReadableStream */
export function nodeStreamToWeb(nodeStream: PassThrough): ReadableStream<Uint8Array> {
  return new ReadableStream({
    start(controller) {
      nodeStream.on("data", (chunk: Buffer) => controller.enqueue(new Uint8Array(chunk)));
      nodeStream.on("end", () => controller.close());
      nodeStream.on("error", (err) => controller.error(err));
    },
    cancel() {
      nodeStream.destroy();
    },
  });
}
