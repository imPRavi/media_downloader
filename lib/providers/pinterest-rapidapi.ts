import type { MediaProvider } from "./types";
import type {
  SearchParams,
  SearchResult,
  PinterestImage,
  PinterestVideo,
  ImageSize,
} from "@/types";

function getHost() {
  return (process.env.PINTEREST_RAPIDAPI_HOST ?? "").replace(/^https?:\/\//, "");
}

function rapidApiHeaders() {
  return {
    accept: "application/json",
    "x-rapidapi-key": process.env.RAPIDAPI_KEY!,
    "x-rapidapi-host": getHost(),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function parseImages(raw: any[]): PinterestImage[] {
  return raw.map((pin) => {
    const urls: Partial<Record<ImageSize, string>> = {};
    const imgs = pin.images ?? {};
    for (const key of ["170x", "236x", "474x", "736x", "orig"] as ImageSize[]) {
      if (imgs[key]?.url) urls[key] = imgs[key].url;
    }
    return {
      id: pin.id ?? pin.nodeId ?? String(Math.random()),
      title: pin.title || pin.gridTitle || null,
      description: pin.description || pin.seoAltText || null,
      urls,
    };
  });
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function parseVideos(raw: any[]): PinterestVideo[] {
  return raw
    .map((pin) => {
      const videoList = pin.videos?.videoList ?? {};
      // Prefer VHlsv4, fall back to first available
      const entry =
        videoList["VHlsv4"] ??
        videoList["VHlsv3Mobile"] ??
        Object.values(videoList)[0];

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const m3u8Url = (entry as any)?.url;
      if (!m3u8Url) return null;

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const thumbnail = (entry as any)?.thumbnail ?? pin.images?.orig?.url ?? null;

      return {
        id: pin.id ?? String(Math.random()),
        title: pin.title || pin.gridTitle || null,
        description: pin.description || null,
        thumbnailUrl: thumbnail,
        m3u8Url,
      } satisfies PinterestVideo;
    })
    .filter(Boolean) as PinterestVideo[];
}

export class PinterestRapidApiProvider implements MediaProvider {
  async search(params: SearchParams): Promise<SearchResult> {
    const { query, type, limit, imageCursor, videoCursor } = params;
    if (!query) return { images: [], videos: [], nextImageCursor: null, nextVideoCursor: null };

    const host = `https://${getHost()}`;

    const fetchImages = async () => {
      if (type === "videos") return { images: [], nextImageCursor: null };
      const url = new URL(`${host}/image/`);
      url.searchParams.set("query", query);
      url.searchParams.set("limit", String(limit));
      if (imageCursor) url.searchParams.set("cursor", imageCursor);

      const res = await fetch(url.toString(), { headers: rapidApiHeaders() });
      if (!res.ok) throw new Error(`Pinterest image API ${res.status}`);
      const json = await res.json();
      return {
        images: parseImages(json.data?.pins ?? json.data?.images ?? []),
        nextImageCursor: json.data?.nextCursor ?? null,
      };
    };

    const fetchVideos = async () => {
      if (type === "images") return { videos: [], nextVideoCursor: null };
      const url = new URL(`${host}/video/`);
      url.searchParams.set("query", query);
      url.searchParams.set("limit", String(limit));
      if (videoCursor) url.searchParams.set("cursor", videoCursor);

      const res = await fetch(url.toString(), { headers: rapidApiHeaders() });
      if (!res.ok) throw new Error(`Pinterest video API ${res.status}`);
      const json = await res.json();
      return {
        videos: parseVideos(json.data?.videos ?? []),
        nextVideoCursor: json.data?.nextCursor ?? null,
      };
    };

    const [imgResult, vidResult] = await Promise.all([fetchImages(), fetchVideos()]);

    return {
      images: imgResult.images,
      videos: vidResult.videos,
      nextImageCursor: imgResult.nextImageCursor,
      nextVideoCursor: vidResult.nextVideoCursor,
    };
  }
}
