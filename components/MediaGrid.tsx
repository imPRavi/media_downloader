"use client";

import Masonry from "react-masonry-css";
import type { PinterestImage, PinterestVideo, ImageSize } from "@/types";
import ImageCard from "./ImageCard";
import VideoCard from "./VideoCard";
import { Loader2 } from "lucide-react";

interface MediaGridProps {
  images: PinterestImage[];
  videos: PinterestVideo[];
  selectedIds: Set<string>;
  onToggleSelect: (id: string) => void;
  defaultImageSize: ImageSize;
  isLoadingMore: boolean;
  hasMore: boolean;
  onLoadMore: () => void;
}

const breakpointCols = {
  default: 4,
  1280: 4,
  1024: 3,
  768: 2,
  480: 1,
};

// Interleave images and videos for a mixed feed feel
function interleave(images: PinterestImage[], videos: PinterestVideo[]) {
  const result: Array<{ type: "image"; item: PinterestImage } | { type: "video"; item: PinterestVideo }> = [];
  let i = 0, v = 0;
  while (i < images.length || v < videos.length) {
    if (i < images.length) result.push({ type: "image", item: images[i++] });
    if (i < images.length) result.push({ type: "image", item: images[i++] });
    if (v < videos.length) result.push({ type: "video", item: videos[v++] });
  }
  return result;
}

export default function MediaGrid({
  images,
  videos,
  selectedIds,
  onToggleSelect,
  defaultImageSize,
  isLoadingMore,
  hasMore,
  onLoadMore,
}: MediaGridProps) {
  const items = interleave(images, videos);

  if (items.length === 0) return null;

  return (
    <div>
      <Masonry
        breakpointCols={breakpointCols}
        className="flex gap-3 -ml-3"
        columnClassName="pl-3 flex flex-col gap-3"
      >
        {items.map((entry) =>
          entry.type === "image" ? (
            <ImageCard
              key={`img-${entry.item.id}`}
              image={entry.item}
              isSelected={selectedIds.has(entry.item.id)}
              onToggleSelect={() => onToggleSelect(entry.item.id)}
              defaultSize={defaultImageSize}
            />
          ) : (
            <VideoCard
              key={`vid-${entry.item.id}`}
              video={entry.item}
              isSelected={selectedIds.has(entry.item.id)}
              onToggleSelect={() => onToggleSelect(entry.item.id)}
            />
          )
        )}
      </Masonry>

      {hasMore && (
        <div className="flex justify-center mt-8">
          <button
            onClick={onLoadMore}
            disabled={isLoadingMore}
            className="flex items-center gap-2 px-6 py-2.5 bg-gray-700 hover:bg-gray-600 disabled:opacity-50 text-white rounded-lg transition-colors"
          >
            {isLoadingMore && <Loader2 className="w-4 h-4 animate-spin" />}
            {isLoadingMore ? "Loading…" : "Load More"}
          </button>
        </div>
      )}
    </div>
  );
}
