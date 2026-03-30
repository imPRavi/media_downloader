"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import type { MediaSource, SearchType } from "@/types";

interface SearchBarProps {
  onSearch: (params: { source: MediaSource; query: string; type: SearchType; limit: number }) => void;
  isLoading: boolean;
}

const LIMITS = [10, 15, 20, 30];

export default function SearchBar({ onSearch, isLoading }: SearchBarProps) {
  const [source, setSource] = useState<MediaSource>("pinterest");
  const [query, setQuery] = useState("");
  const [type, setType] = useState<SearchType>("videos");
  const [limit, setLimit] = useState(15);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    onSearch({ source, query: query.trim(), type, limit });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      {/* Source toggle */}
      <div className="flex gap-2">
        {(["pinterest", "instagram"] as MediaSource[]).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setSource(s)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium capitalize transition-colors ${
              source === s
                ? "bg-red-600 text-white"
                : "bg-gray-700 text-gray-300 hover:bg-gray-600"
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Search row */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={source === "instagram" ? "@username or handle" : "Search Pinterest…"}
            className="w-full pl-9 pr-4 py-2.5 bg-gray-800 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
          />
        </div>

        {/* Type toggle (only Pinterest supports type) */}
        {source === "pinterest" && (
          <select
            value={type}
            onChange={(e) => setType(e.target.value as SearchType)}
            className="bg-gray-800 border border-gray-600 text-white rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
          >
            <option value="both">Images + Videos</option>
            <option value="images">Images only</option>
            <option value="videos">Videos only</option>
          </select>
        )}

        {/* Limit */}
        <select
          value={limit}
          onChange={(e) => setLimit(Number(e.target.value))}
          className="bg-gray-800 border border-gray-600 text-white rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
        >
          {LIMITS.map((l) => (
            <option key={l} value={l}>
              {l} results
            </option>
          ))}
        </select>

        <button
          type="submit"
          disabled={isLoading || !query.trim()}
          className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-medium transition-colors"
        >
          {isLoading ? "Searching…" : "Search"}
        </button>
      </div>
    </form>
  );
}
