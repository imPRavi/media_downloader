import type { MediaProvider, PaginationParams } from "./types";
import type { SearchParams, SearchResult, PinterestVideo, PinterestImage } from "@/types";

/**
 * Instagram provider via RapidAPI scraper.
 * Supports handle-based profile media fetching.
 * Keyword search is not supported by most Instagram scrapers —
 * this provider delegates search() to getProfileMedia() treating query as a handle.
 */
export class InstagramRapidApiProvider implements MediaProvider {
  private get host() {
    const raw = (process.env.INSTAGRAM_RAPIDAPI_HOST ?? "").replace(/^https?:\/\//, "");
    return `https://${raw}`;
  }

  private get hostname() {
    return (process.env.INSTAGRAM_RAPIDAPI_HOST ?? "").replace(/^https?:\/\//, "");
  }

  private get headers() {
    return {
      accept: "application/json",
      "x-rapidapi-key": process.env.RAPIDAPI_KEY!,
      "x-rapidapi-host": this.hostname,
    };
  }

  async search(params: SearchParams): Promise<SearchResult> {
    const handle = params.handle ?? params.query ?? "";
    return this.getProfileMedia(handle, { limit: params.limit, cursor: params.videoCursor });
  }

  async getProfileMedia(handle: string, params: PaginationParams): Promise<SearchResult> {
    const url = new URL(`https://${this.hostname}/v1/posts`);
    url.searchParams.set("username", handle.replace(/^@/, ""));
    url.searchParams.set("limit", String(params.limit));
    if (params.cursor) url.searchParams.set("cursor", params.cursor);

    const res = await fetch(url.toString(), { headers: this.headers });
    if (!res.ok) throw new Error(`Instagram API ${res.status}: ${await res.text()}`);
    const json = await res.json();

    const posts = json.data?.items ?? json.items ?? [];
    const images: PinterestImage[] = [];
    const videos: PinterestVideo[] = [];

    for (const post of posts) {
      const id = post.id ?? post.pk ?? String(Math.random());
      const title = null;
      const description = post.caption?.text ?? null;

      if (post.media_type === 2 || post.video_url) {
        // Video post
        const m3u8Url = post.video_url ?? null;
        if (!m3u8Url) continue;
        videos.push({
          id,
          title,
          description,
          thumbnailUrl: post.thumbnail_url ?? post.image_versions2?.candidates?.[0]?.url ?? null,
          m3u8Url,
        });
      } else {
        // Image post
        const candidates = post.image_versions2?.candidates ?? [];
        const urls: PinterestImage["urls"] = {};
        if (candidates[0]) urls["orig"] = candidates[0].url;
        if (candidates[1]) urls["736x"] = candidates[1].url;
        if (candidates[2]) urls["474x"] = candidates[2].url;
        if (candidates[3]) urls["236x"] = candidates[3].url;
        images.push({ id, title, description, urls });
      }
    }

    const nextCursor = json.data?.next_cursor ?? json.next_cursor ?? null;
    return { images, videos, nextImageCursor: nextCursor, nextVideoCursor: nextCursor };
  }
}
