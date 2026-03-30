"use client";

import type { ImageSize } from "@/types";

const IMAGE_SIZES: { value: ImageSize; label: string }[] = [
  { value: "236x", label: "236px" },
  { value: "474x", label: "474px" },
  { value: "736x", label: "736px" },
  { value: "orig", label: "Original" },
];

interface ResolutionPickerProps {
  value: ImageSize;
  onChange: (size: ImageSize) => void;
  label?: string;
}

export default function ResolutionPicker({ value, onChange, label }: ResolutionPickerProps) {
  return (
    <div className="flex items-center gap-2">
      {label && <span className="text-sm text-gray-400">{label}</span>}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as ImageSize)}
        className="text-sm bg-gray-800 border border-gray-600 text-white rounded px-2 py-1 cursor-pointer hover:border-gray-400 focus:outline-none focus:border-blue-500"
      >
        {IMAGE_SIZES.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>
    </div>
  );
}
