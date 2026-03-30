"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import type { PinterestImage, ImageSize } from "@/types";

interface ImageCardProps {
  image: PinterestImage;
  isSelected: boolean;
  onToggleSelect: () => void;
  defaultSize: ImageSize;
}

const SIZE_ORDER: ImageSize[] = ["orig", "736x", "474x", "236x", "170x"];

function getBestUrl(urls: PinterestImage["urls"], preferred?: ImageSize): string | undefined {
  if (preferred && urls[preferred]) return urls[preferred];
  for (const s of SIZE_ORDER) {
    if (urls[s]) return urls[s];
  }
  return undefined;
}

export default function ImageCard({ image, isSelected, onToggleSelect, defaultSize }: ImageCardProps) {
  const [downloadSize, setDownloadSize] = useState<ImageSize>(defaultSize);
  const [showMenu, setShowMenu] = useState(false);

  const previewUrl = getBestUrl(image.urls, "236x");
  if (!previewUrl) return null;

  const handleDownload = async (e: React.MouseEvent, size: ImageSize) => {
    e.stopPropagation();
    setShowMenu(false);
    const url = getBestUrl(image.urls, size) ?? previewUrl;
    const filename = `pinterest-${image.id}`;
    const href = `/api/download/image?url=${encodeURIComponent(url)}&filename=${encodeURIComponent(filename)}`;
    const a = document.createElement("a");
    a.href = href;
    a.download = `${filename}.jpg`;
    a.click();
  };

  const sizes: ImageSize[] = (["236x", "474x", "736x", "orig"] as ImageSize[]).filter(
    (s) => !!image.urls[s]
  );

  return (
    <div
      className={`relative group rounded-lg overflow-hidden cursor-pointer transition-all ${
        isSelected ? "ring-2 ring-blue-500 ring-offset-1 ring-offset-gray-900" : ""
      }`}
      onClick={onToggleSelect}
    >
      {/* Image */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={previewUrl}
        alt={image.title ?? image.description ?? "Pinterest image"}
        loading="lazy"
        className="w-full h-auto block"
      />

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
        <div className="relative">
          <button
            onClick={(e) => { e.stopPropagation(); setShowMenu((v) => !v); }}
            className="flex items-center gap-1 bg-black/70 hover:bg-black/90 text-white text-xs px-2.5 py-1.5 rounded-lg backdrop-blur-sm transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{downloadSize === "orig" ? "Orig" : downloadSize}</span>
          </button>

          {showMenu && (
            <div className="absolute bottom-full right-0 mb-1 bg-gray-800 border border-gray-600 rounded-lg overflow-hidden shadow-xl z-10 min-w-[120px]">
              {sizes.map((s) => (
                <button
                  key={s}
                  onClick={(e) => { setDownloadSize(s); handleDownload(e, s); }}
                  className="w-full text-left px-3 py-2 text-sm text-gray-200 hover:bg-gray-700 transition-colors"
                >
                  {s === "orig" ? "Original" : s}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
