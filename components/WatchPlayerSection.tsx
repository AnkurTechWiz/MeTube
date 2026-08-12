"use client";

import React, { useState } from "react";
import VideoPlayer from "@/components/VideoPlayer";
import { Eye, Calendar } from "lucide-react";

interface WatchPlayerSectionProps {
  videoId: string;
  videoUrl: string;
  thumbnailUrl: string;
  title: string;
  initialViewsCount: number;
  createdAt?: string;
}

function formatViews(views?: number): string {
  if (!views || views === 0) return "0 views";
  if (views >= 1000000) return `${(views / 1000000).toFixed(1)}M views`;
  if (views >= 1000) return `${(views / 1000).toFixed(1)}K views`;
  return `${views} ${views === 1 ? "view" : "views"}`;
}

function formatDate(dateInput?: string | Date): string {
  if (!dateInput) return "";
  const date = new Date(dateInput);
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function WatchPlayerSection({
  videoId,
  videoUrl,
  thumbnailUrl,
  title,
  initialViewsCount,
  createdAt,
}: WatchPlayerSectionProps) {
  const [viewsCount, setViewsCount] = useState(initialViewsCount);

  async function handlePlay() {
    try {
      const storageKey = `metube_viewed_${videoId}`;
      const hasViewed = sessionStorage.getItem(storageKey);

      // Debounce using sessionStorage: only fire once per browser session per video
      if (hasViewed) {
        return;
      }

      sessionStorage.setItem(storageKey, Date.now().toString());

      const res = await fetch(`/api/videos/${videoId}/view`, {
        method: "POST",
      });

      if (res.ok) {
        const data = await res.json();
        if (typeof data.viewsCount === "number") {
          setViewsCount(data.viewsCount);
        } else {
          setViewsCount((prev) => prev + 1);
        }
      }
    } catch (err) {
      console.error("Failed to record video view:", err);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Video Player */}
      <VideoPlayer
        src={videoUrl}
        poster={thumbnailUrl}
        title={title}
        onPlay={handlePlay}
      />

      {/* Video Header & Meta */}
      <div className="flex flex-col gap-3">
        <h1 className="text-xl sm:text-2xl font-bold text-white leading-snug">
          {title}
        </h1>

        <div className="flex flex-wrap items-center justify-between gap-4 py-2 border-b border-zinc-800/80 text-xs text-zinc-400">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5 font-medium text-zinc-300">
              <Eye className="w-4 h-4 text-rose-500" />
              <span>{formatViews(viewsCount)}</span>
            </span>
            {createdAt && (
              <span className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-zinc-500" />
                <span>{formatDate(createdAt)}</span>
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
