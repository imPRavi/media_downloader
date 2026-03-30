import { spawn } from "child_process";
import type { MediaProvider, PaginationParams } from "./types";
import type { SearchParams, SearchResult, PinterestVideo } from "@/types";

/**
 * Instagram provider via yt-dlp subprocess (Phase 2).
 *
 * To activate: set INSTAGRAM_PROVIDER=ytdlp in .env.local.
 * Requires yt-dlp installed on the machine: `brew install yt-dlp`
 *
 * For private/rate-limited content, add cookies:
 *   yt-dlp --cookies-from-browser chrome
 *   (set YTDLP_COOKIES_FROM_BROWSER=chrome in .env.local)
 */
export class InstagramYtDlpProvider implements MediaProvider {
  async search(params: SearchParams): Promise<SearchResult> {
    const handle = params.handle ?? params.query ?? "";
    return this.getProfileMedia(handle, { limit: params.limit });
  }

  async getProfileMedia(handle: string, params: PaginationParams): Promise<SearchResult> {
    const username = handle.replace(/^@/, "");
    const profileUrl = `https://www.instagram.com/${username}/`;

    const args = [
      "--flat-playlist",
      "--dump-json",
      "--playlist-end",
      String(params.limit),
      "--no-warnings",
    ];

    if (process.env.YTDLP_COOKIES_FROM_BROWSER) {
      args.push("--cookies-from-browser", process.env.YTDLP_COOKIES_FROM_BROWSER);
    }

    args.push(profileUrl);

    const entries = await this.runYtDlp(args);
    const videos: PinterestVideo[] = entries
      .filter((e) => e.url || e.webpage_url)
      .map((e) => ({
        id: e.id ?? String(Math.random()),
        title: e.title ?? null,
        description: e.description ?? null,
        thumbnailUrl: e.thumbnail ?? null,
        m3u8Url: e.url ?? e.webpage_url,
      }));

    return { images: [], videos, nextImageCursor: null, nextVideoCursor: null };
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private runYtDlp(args: string[]): Promise<any[]> {
    return new Promise((resolve, reject) => {
      const proc = spawn("yt-dlp", args);
      let stdout = "";
      let stderr = "";
      proc.stdout.on("data", (d: Buffer) => { stdout += d.toString(); });
      proc.stderr.on("data", (d: Buffer) => { stderr += d.toString(); });
      proc.on("close", (code) => {
        if (code !== 0) {
          reject(new Error(`yt-dlp exited ${code}: ${stderr.slice(0, 500)}`));
          return;
        }
        const entries = stdout
          .trim()
          .split("\n")
          .filter(Boolean)
          .map((line) => {
            try { return JSON.parse(line); } catch { return null; }
          })
          .filter(Boolean);
        resolve(entries);
      });
      proc.on("error", reject);
    });
  }
}
