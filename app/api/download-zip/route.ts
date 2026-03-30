import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import archiver from "archiver";
import { PassThrough } from "stream";
import pLimit from "p-limit";
import { convertHlsToMp4Buffer } from "@/lib/ffmpeg-converter";

export const maxDuration = 300;
export const dynamic = "force-dynamic";

const ALLOWED_HOSTS = ["pinimg.com", "v1.pinimg.com", "cdninstagram.com", "scontent.cdninstagram.com"];

function isAllowedUrl(urlStr: string): boolean {
  try {
    const { hostname } = new URL(urlStr);
    return ALLOWED_HOSTS.some((h) => hostname === h || hostname.endsWith(`.${h}`));
  } catch {
    return false;
  }
}

const itemSchema = z.object({
  type: z.enum(["image", "video"]),
  url: z.string().url(),
  filename: z.string().min(1).max(200),
});

const bodySchema = z.object({
  items: z.array(itemSchema).min(1).max(20),
});

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { items } = parsed.data;

  // SSRF guard
  for (const item of items) {
    if (!isAllowedUrl(item.url)) {
      return NextResponse.json({ error: `Disallowed URL: ${item.url}` }, { status: 400 });
    }
  }

  const passThrough = new PassThrough();
  const archive = archiver("zip", { zlib: { level: 1 } });
  archive.pipe(passThrough);

  const limit = pLimit(3);

  const addPromises = items.map((item) =>
    limit(async () => {
      try {
        if (item.type === "video") {
          const buf = await convertHlsToMp4Buffer(item.url);
          archive.append(buf, { name: `${item.filename}.mp4` });
        } else {
          const res = await fetch(item.url);
          if (!res.ok) throw new Error(`Fetch failed: ${res.status}`);
          const buf = Buffer.from(await res.arrayBuffer());
          const ext = item.filename.includes(".") ? "" : ".jpg";
          archive.append(buf, { name: `${item.filename}${ext}` });
        }
      } catch (err) {
        console.error(`[download-zip] Skipping ${item.filename}:`, err);
      }
    })
  );

  // Finalize after all items are appended
  Promise.all(addPromises).then(() => archive.finalize()).catch((err) => {
    console.error("[download-zip] Fatal error:", err);
    archive.abort();
  });

  // Convert Node PassThrough → Web ReadableStream
  const webStream = new ReadableStream<Uint8Array>({
    start(controller) {
      passThrough.on("data", (chunk: Buffer) => controller.enqueue(new Uint8Array(chunk)));
      passThrough.on("end", () => controller.close());
      passThrough.on("error", (err) => controller.error(err));
    },
    cancel() {
      passThrough.destroy();
    },
  });

  return new Response(webStream, {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": 'attachment; filename="pinterest-download.zip"',
      "Transfer-Encoding": "chunked",
    },
  });
}
