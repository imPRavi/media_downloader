export type ImageSize = "170x" | "236x" | "474x" | "736x" | "orig";

export interface PinterestImage {
  id: string;
  title: string | null;
  description: string | null;
  urls: Partial<Record<ImageSize, string>>;
}

export interface PinterestVideo {
  id: string;
  title: string | null;
  description: string | null;
  thumbnailUrl: string | null;
  m3u8Url: string;
}

export type MediaSource = "pinterest" | "instagram";
export type SearchType = "images" | "videos" | "both";

export interface SearchParams {
  source: MediaSource;
  query?: string;       // Pinterest keyword search
  handle?: string;      // Instagram profile handle
  type: SearchType;
  limit: number;
  imageCursor?: string;
  videoCursor?: string;
}

export interface SearchResult {
  images: PinterestImage[];
  videos: PinterestVideo[];
  nextImageCursor: string | null;
  nextVideoCursor: string | null;
}

export interface DownloadItem {
  type: "image" | "video";
  url: string;          // CDN image URL or m3u8 URL
  filename: string;
  size?: ImageSize;     // only for images
}
