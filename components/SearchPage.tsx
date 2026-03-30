"use client";

import { useState, useCallback } from "react";
import { Loader2 } from "lucide-react";
import SearchBar from "./SearchBar";
import MediaGrid from "./MediaGrid";
import BulkActionBar from "./BulkActionBar";
import type {
  MediaSource,
  SearchType,
  PinterestImage,
  PinterestVideo,
  SearchResult,
  DownloadItem,
  ImageSize,
} from "@/types";

interface SearchState {
  source: MediaSource;
  query: string;
  type: SearchType;
  limit: number;
}

export default function SearchPage() {
  const [images, setImages] = useState<PinterestImage[]>([]);
  const [videos, setVideos] = useState<PinterestVideo[]>([]);
  const [nextImageCursor, setNextImageCursor] = useState<string | null>(null);
  const [nextVideoCursor, setNextVideoCursor] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastSearch, setLastSearch] = useState<SearchState | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [selectedItems, setSelectedItems] = useState<Map<string, DownloadItem>>(new Map());

  const fetchResults = useCallback(
    async (params: SearchState, cursors?: { image?: string; video?: string }, append = false) => {
      const url = new URL("/api/search", window.location.origin);
      url.searchParams.set("source", params.source);
      if (params.source === "instagram") {
        url.searchParams.set("handle", params.query);
      } else {
        url.searchParams.set("query", params.query);
      }
      url.searchParams.set("type", params.type);
      url.searchParams.set("limit", String(params.limit));
      if (cursors?.image) url.searchParams.set("imageCursor", cursors.image);
      if (cursors?.video) url.searchParams.set("videoCursor", cursors.video);

      const res = await fetch(url.toString());
      if (!res.ok) {
        const json = await res.json().catch(() => ({ error: "Request failed" }));
        throw new Error(json.error ?? "Search failed");
      }
      const data: SearchResult = await res.json();

      if (append) {
        setImages((prev) => [...prev, ...data.images]);
        setVideos((prev) => [...prev, ...data.videos]);
      } else {
        setImages(data.images);
        setVideos(data.videos);
        setSelectedIds(new Set());
        setSelectedItems(new Map());
      }
      setNextImageCursor(data.nextImageCursor);
      setNextVideoCursor(data.nextVideoCursor);
    },
    []
  );

  const handleSearch = useCallback(
    async (params: { source: MediaSource; query: string; type: SearchType; limit: number }) => {
      setIsLoading(true);
      setError(null);
      setLastSearch(params);
      try {
        await fetchResults(params, undefined, false);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Search failed");
      } finally {
        setIsLoading(false);
      }
    },
    [fetchResults]
  );

  const handleLoadMore = useCallback(async () => {
    if (!lastSearch || isLoadingMore) return;
    setIsLoadingMore(true);
    try {
      await fetchResults(
        lastSearch,
        { image: nextImageCursor ?? undefined, video: nextVideoCursor ?? undefined },
        true
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Load more failed");
    } finally {
      setIsLoadingMore(false);
    }
  }, [lastSearch, isLoadingMore, nextImageCursor, nextVideoCursor, fetchResults]);

  const toggleSelect = useCallback(
    (id: string) => {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        if (next.has(id)) {
          next.delete(id);
          setSelectedItems((m) => { const nm = new Map(m); nm.delete(id); return nm; });
        } else {
          next.add(id);
          // Build DownloadItem for this id
          const img = images.find((i) => i.id === id);
          const vid = videos.find((v) => v.id === id);
          if (img) {
            const url = img.urls["orig"] ?? img.urls["736x"] ?? img.urls["474x"] ?? img.urls["236x"] ?? "";
            setSelectedItems((m) => new Map(m).set(id, { type: "image", url, filename: `pinterest-${id}`, size: "orig" }));
          } else if (vid) {
            setSelectedItems((m) => new Map(m).set(id, { type: "video", url: vid.m3u8Url, filename: vid.title ?? `pinterest-video-${id}` }));
          }
        }
        return next;
      });
    },
    [images, videos]
  );

  const selectAll = useCallback(() => {
    const allIds = new Set<string>();
    const allItems = new Map<string, DownloadItem>();
    images.forEach((img) => {
      allIds.add(img.id);
      const url = img.urls["orig"] ?? img.urls["736x"] ?? img.urls["474x"] ?? img.urls["236x"] ?? "";
      allItems.set(img.id, { type: "image", url, filename: `pinterest-${img.id}`, size: "orig" });
    });
    videos.forEach((vid) => {
      allIds.add(vid.id);
      allItems.set(vid.id, { type: "video", url: vid.m3u8Url, filename: vid.title ?? `pinterest-video-${vid.id}` });
    });
    setSelectedIds(allIds);
    setSelectedItems(allItems);
  }, [images, videos]);

  const clearSelection = useCallback(() => {
    setSelectedIds(new Set());
    setSelectedItems(new Map());
  }, []);

  const getDownloadItems = useCallback(
    (imageSize: ImageSize): DownloadItem[] => {
      return Array.from(selectedItems.values()).map((item) => {
        if (item.type !== "image") return item;
        const img = images.find((i) => i.id === item.filename.replace("pinterest-", ""));
        const url = img?.urls[imageSize] ?? img?.urls["orig"] ?? item.url;
        return { ...item, url, size: imageSize };
      });
    },
    [selectedItems, images]
  );

  const hasMore = !!nextImageCursor || !!nextVideoCursor;
  const totalCount = images.length + videos.length;

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <div className="max-w-7xl mx-auto px-4 pt-8 pb-32">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-1">Media Downloader</h1>
          <p className="text-gray-400 text-sm">Search and download images & videos from Pinterest or Instagram</p>
        </div>

        {/* Search */}
        <div className="mb-8">
          <SearchBar onSearch={handleSearch} isLoading={isLoading} />
        </div>

        {/* Loading state */}
        {isLoading && (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-blue-400" />
          </div>
        )}

        {/* Error */}
        {error && !isLoading && (
          <div className="bg-red-900/40 border border-red-700 text-red-300 rounded-lg px-4 py-3 mb-6">
            {error}
          </div>
        )}

        {/* Results summary */}
        {!isLoading && (images.length > 0 || videos.length > 0) && (
          <div className="flex items-center gap-4 mb-4 text-sm text-gray-400">
            <span>{images.length} image{images.length !== 1 ? "s" : ""}</span>
            <span>{videos.length} video{videos.length !== 1 ? "s" : ""}</span>
          </div>
        )}

        {/* Grid */}
        {!isLoading && (
          <MediaGrid
            images={images}
            videos={videos}
            selectedIds={selectedIds}
            onToggleSelect={toggleSelect}
            defaultImageSize="orig"
            isLoadingMore={isLoadingMore}
            hasMore={hasMore}
            onLoadMore={handleLoadMore}
          />
        )}

        {/* Empty state */}
        {!isLoading && images.length === 0 && videos.length === 0 && lastSearch && !error && (
          <div className="text-center py-20 text-gray-500">
            No results found for &ldquo;{lastSearch.query}&rdquo;
          </div>
        )}
      </div>

      {/* Bulk action bar */}
      {selectedIds.size > 0 && (
        <BulkActionBar
          selectedCount={selectedIds.size}
          getDownloadItems={getDownloadItems}
          onClear={clearSelection}
          onSelectAll={selectAll}
          totalCount={totalCount}
        />
      )}
    </div>
  );
}
