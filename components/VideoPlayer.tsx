"use client";

import { useEffect, useRef } from "react";
import Hls from "hls.js";
import { X } from "lucide-react";

interface VideoPlayerProps {
  m3u8Url: string;
  title: string | null;
  onClose: () => void;
}

export default function VideoPlayer({ m3u8Url, title, onClose }: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);

  const proxiedM3u8 = `/api/hls-proxy?url=${encodeURIComponent(m3u8Url)}`;

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (Hls.isSupported()) {
      const hls = new Hls();
      hlsRef.current = hls;
      hls.loadSource(proxiedM3u8);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        video.play().catch(() => {});
      });
    } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
      // Safari native HLS — use proxied URL
      video.src = proxiedM3u8;
      video.addEventListener("loadedmetadata", () => {
        video.play().catch(() => {});
      });
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [proxiedM3u8]);

  const handleBackdrop = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) onClose();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
      onClick={handleBackdrop}
    >
      <div className="relative bg-black rounded-lg overflow-hidden max-w-3xl w-full shadow-2xl">
        <button
          onClick={onClose}
          className="absolute top-3 right-3 z-10 bg-black/60 hover:bg-black/80 text-white rounded-full p-1.5 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
        {title && (
          <div className="px-4 pt-3 pb-1 text-sm text-gray-300 truncate">{title}</div>
        )}
        <video
          ref={videoRef}
          controls
          className="w-full max-h-[80vh]"
          playsInline
        />
      </div>
    </div>
  );
}
