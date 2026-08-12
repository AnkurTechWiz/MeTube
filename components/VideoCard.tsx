import React from "react";
import Link from "next/link";
import Image from "next/image";
import { Play } from "lucide-react";

export interface VideoItem {
  _id: string;
  title: string;
  description?: string;
  videoUrl: string;
  thumbnailUrl: string;
  durationSeconds?: number;
  viewsCount?: number;
  createdAt?: string | Date;
}

interface VideoCardProps {
  video: VideoItem;
}

function formatDuration(seconds?: number): string {
  if (!seconds || seconds <= 0) return "0:00";
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  if (hrs > 0) {
    return `${hrs}:${mins.toString().padStart(2, "0")}:${secs
      .toString()
      .padStart(2, "0")}`;
  }
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

function formatViews(views?: number): string {
  if (!views || views === 0) return "0 views";
  if (views >= 1000000) return `${(views / 1000000).toFixed(1)}M views`;
  if (views >= 1000) return `${(views / 1000).toFixed(1)}K views`;
  return `${views} ${views === 1 ? "view" : "views"}`;
}

function formatTimeAgo(dateInput?: string | Date): string {
  if (!dateInput) return "";
  const date = new Date(dateInput);
  const now = new Date();
  const diffInSeconds = Math.max(0, Math.floor((now.getTime() - date.getTime()) / 1000));
  if (diffInSeconds < 60) return "Just now";
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours}h ago`;
  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 30) return `${diffInDays}d ago`;
  const diffInMonths = Math.floor(diffInDays / 30);
  if (diffInMonths < 12) return `${diffInMonths}mo ago`;
  return `${Math.floor(diffInMonths / 12)}y ago`;
}

export default function VideoCard({ video }: VideoCardProps) {
  return (
    <Link
      href={`/watch/${video._id}`}
      className="group flex flex-col gap-3 rounded-2xl bg-zinc-900/40 hover:bg-zinc-900/90 border border-zinc-800/60 hover:border-zinc-700/80 p-3 transition-all duration-200 hover:-translate-y-1 hover:shadow-xl hover:shadow-black/50"
    >
      {/* Thumbnail Container */}
      <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-zinc-950">
        <Image
          src={video.thumbnailUrl}
          alt={video.title}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover transition-transform duration-300 group-hover:scale-105"
        />

        {/* Play Icon Overlay */}
        <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center">
          <div className="w-12 h-12 rounded-full bg-rose-600/90 text-white flex items-center justify-center shadow-lg shadow-rose-600/40 transform scale-75 group-hover:scale-100 transition-transform">
            <Play className="w-5 h-5 fill-white ml-0.5" />
          </div>
        </div>

        {/* Duration badge */}
        {video.durationSeconds !== undefined && video.durationSeconds > 0 && (
          <div className="absolute bottom-2 right-2 bg-black/85 backdrop-blur-xs text-zinc-200 text-xs font-semibold px-2 py-0.5 rounded-md border border-white/10">
            {formatDuration(video.durationSeconds)}
          </div>
        )}
      </div>

      {/* Video Details */}
      <div className="flex flex-col gap-1 px-1">
        <h3 className="font-semibold text-zinc-100 text-base leading-snug line-clamp-2 group-hover:text-rose-400 transition-colors">
          {video.title}
        </h3>
        
        {video.description && (
          <p className="text-xs text-zinc-400 line-clamp-1 leading-relaxed">
            {video.description}
          </p>
        )}

        <div className="flex items-center gap-2 text-xs text-zinc-400 mt-1">
          <span>{formatViews(video.viewsCount)}</span>
          {video.createdAt && (
            <>
              <span className="text-zinc-600">•</span>
              <span>{formatTimeAgo(video.createdAt)}</span>
            </>
          )}
        </div>
      </div>
    </Link>
  );
}
