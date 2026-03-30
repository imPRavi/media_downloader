import { NextRequest, NextResponse } from "next/server";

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

/**
 * Proxies HLS m3u8 playlists and segment files through our server
 * to bypass CORS restrictions on Pinterest CDN.
 *
 * For m3u8 files: rewrites segment URLs to route through this proxy.
 * For segment files (.cmfv, .cmfa, .ts): passes through as-is.
 */
export async function GET(req: NextRequest) {
  const url = req.nextUrl.searchParams.get("url");

  if (!url || !isAllowedUrl(url)) {
    return NextResponse.json(
      { error: "Invalid or disallowed URL" },
      { status: 400 }
    );
  }

  try {
    const isM3u8 = url.endsWith(".m3u8");

    if (isM3u8) {
      const upstream = await fetch(url);
      if (!upstream.ok) {
        return NextResponse.json({ error: "Upstream fetch failed" }, { status: 502 });
      }
      const text = await upstream.text();
      const baseUrl = url.substring(0, url.lastIndexOf("/") + 1);
      const rewritten = rewriteM3u8(text, baseUrl);

      return new Response(rewritten, {
        headers: {
          "Content-Type": "application/vnd.apple.mpegurl",
          "Access-Control-Allow-Origin": "*",
          "Cache-Control": "no-cache",
        },
      });
    }

    // Segment file — forward Range header for BYTERANGE support
    const headers: HeadersInit = {};
    const rangeHeader = req.headers.get("range");
    if (rangeHeader) {
      headers["Range"] = rangeHeader;
    }

    const upstream = await fetch(url, { headers });
    if (!upstream.ok && upstream.status !== 206) {
      return NextResponse.json({ error: "Upstream fetch failed" }, { status: 502 });
    }

    const contentType =
      upstream.headers.get("content-type") ?? "application/octet-stream";

    const responseHeaders: Record<string, string> = {
      "Content-Type": contentType,
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Expose-Headers": "Content-Range, Content-Length",
      "Cache-Control": "public, max-age=3600",
    };

    // Forward range-related headers
    const contentRange = upstream.headers.get("content-range");
    if (contentRange) responseHeaders["Content-Range"] = contentRange;
    const contentLength = upstream.headers.get("content-length");
    if (contentLength) responseHeaders["Content-Length"] = contentLength;
    const acceptRanges = upstream.headers.get("accept-ranges");
    if (acceptRanges) responseHeaders["Accept-Ranges"] = acceptRanges;

    return new Response(upstream.body, {
      status: upstream.status,
      headers: responseHeaders,
    });
  } catch (err) {
    console.error("[hls-proxy]", err);
    return NextResponse.json({ error: "Proxy failed" }, { status: 500 });
  }
}

/**
 * Rewrites URLs in m3u8 content to go through our proxy.
 * Handles both relative and absolute URLs.
 */
function rewriteM3u8(content: string, baseUrl: string): string {
  return content
    .split("\n")
    .map((line) => {
      const trimmed = line.trim();
      // Skip empty lines, comments, and HLS tags
      if (!trimmed || trimmed.startsWith("#")) {
        // But rewrite URI= attributes in tags (e.g., #EXT-X-MAP:URI="init.mp4")
        if (trimmed.includes("URI=")) {
          return trimmed.replace(
            /URI="([^"]+)"/g,
            (_, uri) => `URI="${proxyUrl(resolveUrl(uri, baseUrl))}"`
          );
        }
        return line;
      }
      // This is a URL line — rewrite it
      const absoluteUrl = resolveUrl(trimmed, baseUrl);
      return proxyUrl(absoluteUrl);
    })
    .join("\n");
}

function resolveUrl(url: string, baseUrl: string): string {
  if (url.startsWith("http://") || url.startsWith("https://")) {
    return url;
  }
  return baseUrl + url;
}

function proxyUrl(absoluteUrl: string): string {
  return `/api/hls-proxy?url=${encodeURIComponent(absoluteUrl)}`;
}
