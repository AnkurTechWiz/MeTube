import React from "react";

export default function Loading() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-pulse">
      {/* Feed Header Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 mb-6 border-b border-zinc-800/80">
        <div>
          <div className="w-28 h-4 bg-zinc-800 rounded-md mb-2" />
          <div className="w-48 h-8 bg-zinc-800 rounded-lg" />
        </div>
        <div className="w-32 h-7 bg-zinc-800 rounded-full self-start sm:self-auto" />
      </div>

      {/* Video Cards Grid Skeleton (6 cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-6">
        {[...Array(6)].map((_, i) => (
          <div
            key={i}
            className="flex flex-col rounded-2xl bg-zinc-900/40 border border-zinc-800/60 overflow-hidden shadow-sm"
          >
            {/* Thumbnail Skeleton */}
            <div className="w-full aspect-video bg-zinc-800/80 relative" />

            {/* Info Skeleton */}
            <div className="p-4 flex gap-3">
              <div className="w-9 h-9 rounded-full bg-zinc-800 shrink-0" />
              <div className="flex-1 min-w-0 space-y-2">
                <div className="w-4/5 h-4 bg-zinc-800 rounded" />
                <div className="w-1/2 h-3 bg-zinc-800/60 rounded" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
