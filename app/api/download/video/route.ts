import { NextRequest, NextResponse } from "next/server";
import { convertHlsToMp4Stream, nodeStreamToWeb } from "@/lib/ffmpeg-converter";

export const maxDuration = 300;
export const dynamic = "force-dynamic";

const ALLOWED_HOSTS = ["pinimg.com", "v1.pinimg.com", "cdninstagram.com"];

function isAllowedUrl(urlStr: string): boolean {
  try {
    const { hostname } = new URL(urlStr);
    return ALLOWED_HOSTS.some(
      (h) => hostname === h || hostname.endsWith(`.${h}`)
    );
  } catch {
    return false;
  }
}

export async function GET(req: NextRequest) {
  const m3u8 = req.nextUrl.searchParams.get("m3u8");
  const title = req.nextUrl.searchParams.get("title") ?? "video";
  const safeTitle = title.replace(/[^a-z0-9_\-. ]/gi, "_").slice(0, 100);

  if (!m3u8 || !isAllowedUrl(m3u8)) {
    return NextResponse.json({ error: "Invalid or disallowed URL" }, { status: 400 });
  }

  try {
    // Wait for ffmpeg to start producing output before sending the response.
    // This way, if ffmpeg fails immediately, we return a proper error.
    const nodeStream = await convertHlsToMp4Stream(m3u8);
    const webStream = nodeStreamToWeb(nodeStream);

    return new Response(webStream, {
      headers: {
        "Content-Type": "video/mp4",
        "Content-Disposition": `attachment; filename="${encodeURIComponent(safeTitle)}.mp4"`,
        "Transfer-Encoding": "chunked",
        "Access-Control-Allow-Origin": "*",
      },
    });
  } catch (err) {
    console.error("[download/video]", err);
    return NextResponse.json({ error: "Conversion failed" }, { status: 500 });
  }
}
