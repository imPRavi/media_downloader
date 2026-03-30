"use client";

import { useState } from "react";
import { Download, X, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import type { ImageSize, DownloadItem } from "@/types";
import ResolutionPicker from "./ResolutionPicker";

interface BulkActionBarProps {
  selectedCount: number;
  getDownloadItems: (imageSize: ImageSize) => DownloadItem[];
  onClear: () => void;
  onSelectAll: () => void;
  totalCount: number;
}

export default function BulkActionBar({
  selectedCount,
  getDownloadItems,
  onClear,
  onSelectAll,
  totalCount,
}: BulkActionBarProps) {
  const [globalSize, setGlobalSize] = useState<ImageSize>("orig");
  const [isZipping, setIsZipping] = useState(false);

  const handleDownloadZip = async () => {
    const items = getDownloadItems(globalSize);
    if (items.length === 0) return;

    setIsZipping(true);
    const toastId = toast.loading(`Preparing ZIP for ${items.length} item(s)…`);

    try {
      const res = await fetch("/api/download-zip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "Unknown error" }));
        throw new Error(err.error ?? "ZIP failed");
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "pinterest-download.zip";
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`Downloaded ${items.length} item(s)`, { id: toastId });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "ZIP download failed", { id: toastId });
    } finally {
      setIsZipping(false);
    }
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 bg-gray-900/95 backdrop-blur border-t border-gray-700 px-4 py-3">
      <div className="max-w-7xl mx-auto flex items-center gap-4 flex-wrap">
        <span className="text-white font-medium">
          {selectedCount} selected
        </span>

        {selectedCount < totalCount && (
          <button
            onClick={onSelectAll}
            className="text-sm text-blue-400 hover:text-blue-300 transition-colors"
          >
            Select all {totalCount}
          </button>
        )}

        {/* Global image resolution */}
        <ResolutionPicker
          value={globalSize}
          onChange={setGlobalSize}
          label="Image size:"
        />

        <div className="flex-1" />

        <button
          onClick={handleDownloadZip}
          disabled={isZipping || selectedCount === 0}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-medium transition-colors"
        >
          {isZipping ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Download className="w-4 h-4" />
          )}
          Download ZIP
        </button>

        <button
          onClick={onClear}
          className="flex items-center gap-1.5 px-3 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
        >
          <X className="w-4 h-4" />
          Clear
        </button>
      </div>
    </div>
  );
}
