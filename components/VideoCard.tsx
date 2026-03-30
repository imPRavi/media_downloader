"use client";

import { useState } from "react";
import { Play, Download, Loader2 } from "lucide-react";
import type { PinterestVideo } from "@/types";
import VideoPlayer from "./VideoPlayer";

interface VideoCardProps {
  video: PinterestVideo;
  isSelected: boolean;
  onToggleSelect: () => void;
}

export default function VideoCard({ video, isSelected, onToggleSelect }: VideoCardProps) {
  const [showPlayer, setShowPlayer] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const handleDownload = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (downloading) return;
    setDownloading(true);
    try {
      const title = video.title ?? `pinterest-video-${video.id}`;
      const href = `/api/download/video?m3u8=${encodeURIComponent(video.m3u8Url)}&title=${encodeURIComponent(title)}`;
      const a = document.createElement("a");
      a.href = href;
      a.download = `${title}.mp4`;
      a.click();
    } finally {
      // Keep spinner for a moment so user sees feedback
      setTimeout(() => setDownloading(false), 2000);
    }
  };

  return (
    <>
      <div
        className={`relative group rounded-lg overflow-hidden cursor-pointer transition-all ${
          isSelected ? "ring-2 ring-blue-500 ring-offset-1 ring-offset-gray-900" : ""
        }`}
        onClick={onToggleSelect}
      >
        {/* Thumbnail */}
        {video.thumbnailUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={video.thumbnailUrl}
            alt={video.title ?? "Video thumbnail"}
            loading="lazy"
            className="w-full h-auto block"
          />
        ) : (
          <div className="w-full aspect-video bg-gray-800 flex items-center justify-center">
            <Play className="w-10 h-10 text-gray-500" />
          </div>
        )}

        {/* Play overlay */}
        <div
          className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity"
          onClick={(e) => { e.stopPropagation(); setShowPlayer(true); }}
        >
          <div className="bg-white/20 backdrop-blur-sm rounded-full p-4 hover:bg-white/30 transition-colors">
            <Play className="w-8 h-8 text-white fill-white" />
          </div>
        </div>

        {/* Video badge */}
        <div className="absolute top-2 right-2 bg-black/60 text-white text-xs px-1.5 py-0.5 rounded font-medium">
          VIDEO
        </div>

        {/* Checkbox */}
        <div
          className={`absolute top-2 left-2 w-6 h-6 rounded-full flex items-center justify-center transition-opacity ${
            isSelected
              ? "bg-blue-500 opacity-100"
              : "bg-black/50 opacity-0 group-hover:opacity-100"
          }`}
        >
          {isSelected && (
            <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
            </svg>
          )}
        </div>

        {/* Download button */}
        <div
          className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={handleDownload}
            disabled={downloading}
            className="flex items-center gap-1 bg-black/70 hover:bg-black/90 disabled:opacity-60 text-white text-xs px-2.5 py-1.5 rounded-lg backdrop-blur-sm transition-colors"
          >
            {downloading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            <span>mp4</span>
          </button>
        </div>
      </div>

      {showPlayer && (
        <VideoPlayer
          m3u8Url={video.m3u8Url}
          title={video.title}
          onClose={() => setShowPlayer(false)}
        />
      )}
    </>
  );
}
