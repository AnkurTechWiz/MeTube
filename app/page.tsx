import React from "react";
import Link from "next/link";
import connectToDatabase from "@/lib/mongodb";
import Video from "@/models/Video";
import VideoCard, { VideoItem } from "@/components/VideoCard";
import { Film, Compass, Upload } from "lucide-react";

export const dynamic = "force-dynamic";

async function getVideos(): Promise<VideoItem[]> {
  try {
    await connectToDatabase();
    const docs = await Video.find({ isPublished: true })
      .sort({ createdAt: -1 })
      .lean();

    return docs.map((doc: any) => ({
      _id: doc._id.toString(),
      title: doc.title,
      description: doc.description,
      videoUrl: doc.videoUrl,
      thumbnailUrl: doc.thumbnailUrl,
      durationSeconds: doc.durationSeconds,
      viewsCount: doc.viewsCount,
      createdAt: doc.createdAt ? doc.createdAt.toISOString() : undefined,
    }));
  } catch (error) {
    console.error("Error fetching videos for homepage:", error);
    return [];
  }
}

export default async function HomePage() {
  const videos = await getVideos();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Top Banner / Feed Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 mb-6 border-b border-zinc-800/80">
        <div>
          <div className="flex items-center gap-2 text-rose-500 font-semibold text-xs uppercase tracking-wider mb-1">
            <Compass className="w-4 h-4" />
            <span>Discover & Stream</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Latest Videos
          </h1>
        </div>

        {videos.length > 0 && (
          <div className="flex items-center gap-2 text-xs text-zinc-400 bg-zinc-900/80 border border-zinc-800 px-3 py-1.5 rounded-full self-start sm:self-auto">
            <Film className="w-3.5 h-3.5 text-zinc-400" />
            <span>{videos.length} {videos.length === 1 ? "video" : "videos"} available</span>
          </div>
        )}
      </div>

      {/* Video Grid */}
      {videos.length === 0 ? (
        <div className="flex flex-col items-center justify-center text-center py-20 px-4 bg-zinc-900/30 border border-dashed border-zinc-800 rounded-3xl">
          <div className="w-16 h-16 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center mb-4 text-rose-400">
            <Film className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-zinc-200 mb-2">
            No Videos Published Yet
          </h2>
          <p className="text-sm text-zinc-400 max-w-md mb-6 leading-relaxed">
            The video library is currently empty. Upload your first video to start streaming!
          </p>

          <Link
            href="/admin/upload"
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-rose-500 hover:from-rose-500 hover:to-rose-400 text-white font-semibold text-sm shadow-lg shadow-rose-600/25 active:scale-95 transition-all"
          >
            <Upload className="w-4 h-4" />
            <span>Upload Video</span>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-6">
          {videos.map((video) => (
            <VideoCard key={video._id} video={video} />
          ))}
        </div>
      )}
    </div>
  );
}
