import { spawn } from "child_process";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const ffmpegPath: string = require("ffmpeg-static");
  const testUrl = "https://v1.pinimg.com/videos/iht/hls/4a/2d/0f/4a2d0fa812feb3405b19c6458486f206.m3u8";

  const args = [
    "-loglevel", "verbose",
    "-protocol_whitelist", "file,crypto,data,https,http,tcp,tls,hls",
    "-i", testUrl,
    "-c", "copy",
    "-movflags", "frag_keyframe+empty_moov+faststart",
    "-bsf:a", "aac_adtstoasc",
    "-f", "mp4",
    "-t", "2",
    "pipe:1",
  ];

  return new Promise<Response>((resolve) => {
    let bytes = 0;
    let stderr = "";

    console.log("[test-ffmpeg] path:", ffmpegPath);
    console.log("[test-ffmpeg] args:", JSON.stringify(args));

    const proc = spawn(ffmpegPath, args);
    proc.stdout.on("data", (d: Buffer) => (bytes += d.length));
    proc.stderr.on("data", (d: Buffer) => (stderr += d.toString()));
    proc.on("close", (code) => {
      console.log("[test-ffmpeg] exit:", code, "bytes:", bytes);
      console.log("[test-ffmpeg] stderr (last 1000):", stderr.slice(-1000));
      resolve(NextResponse.json({ code, bytes, stderrTail: stderr.slice(-1000) }));
    });
    proc.on("error", (err) => {
      resolve(NextResponse.json({ error: err.message }, { status: 500 }));
    });
  });
}
