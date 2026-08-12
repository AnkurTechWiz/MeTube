"use client";

import React, { useRef } from "react";

interface VideoPlayerProps {
  src: string;
  poster?: string;
  thumbnailUrl?: string;
  title?: string;
  onPlay?: () => void;
}

export default function VideoPlayer({
  src,
  poster,
  thumbnailUrl,
  title,
  onPlay,
}: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const posterUrl = poster || thumbnailUrl;

  return (
    <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-black shadow-2xl border border-zinc-800">
      <video
        ref={videoRef}
        src={src}
        poster={posterUrl}
        controls
        playsInline
        preload="metadata"
        onPlay={onPlay}
        className="w-full h-full object-contain"
        aria-label={title || "Video player"}
      >
        <p className="text-sm text-zinc-400 p-4 text-center">
          Your browser does not support the video tag. Please try a modern
          browser or download the video directly.
        </p>
      </video>
    </div>
  );
}
