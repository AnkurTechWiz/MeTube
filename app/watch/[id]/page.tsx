import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import mongoose from "mongoose";
import connectToDatabase from "@/lib/mongodb";
import Video from "@/models/Video";
import VideoCard, { VideoItem } from "@/components/VideoCard";
import WatchPlayerSection from "@/components/WatchPlayerSection";
import Comments from "@/components/Comments";
import { ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

interface WatchPageProps {
  params: {
    id: string;
  };
}

async function getVideoData(id: string) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return null;
  }

  try {
    await connectToDatabase();
    const videoDoc = await Video.findById(id).lean();
    if (!videoDoc || !videoDoc.isPublished) {
      return null;
    }

    // Fetch related/suggested videos
    const otherDocs = await Video.find({
      _id: { $ne: videoDoc._id },
      isPublished: true,
    })
      .limit(6)
      .sort({ createdAt: -1 })
      .lean();

    const currentVideo: VideoItem = {
      _id: videoDoc._id.toString(),
      title: videoDoc.title,
      description: videoDoc.description,
      videoUrl: videoDoc.videoUrl,
      thumbnailUrl: videoDoc.thumbnailUrl,
      durationSeconds: videoDoc.durationSeconds,
      viewsCount: videoDoc.viewsCount,
      createdAt: videoDoc.createdAt ? videoDoc.createdAt.toISOString() : undefined,
    };

    const suggestedVideos: VideoItem[] = otherDocs.map((doc: any) => ({
      _id: doc._id.toString(),
      title: doc.title,
      description: doc.description,
      videoUrl: doc.videoUrl,
      thumbnailUrl: doc.thumbnailUrl,
      durationSeconds: doc.durationSeconds,
      viewsCount: doc.viewsCount,
      createdAt: doc.createdAt ? doc.createdAt.toISOString() : undefined,
    }));

    return { currentVideo, suggestedVideos };
  } catch (error) {
    console.error("Error fetching video data:", error);
    return null;
  }
}

export default async function WatchPage({ params }: WatchPageProps) {
  const data = await getVideoData(params.id);

  if (!data) {
    notFound();
  }

  const { currentVideo, suggestedVideos } = data;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Back button */}
      <div className="mb-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white px-3 py-1.5 rounded-lg bg-zinc-900/60 border border-zinc-800 hover:border-zinc-700 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to all videos</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Column: Player + Info + Comments */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          {/* Watch Player Section with Debounced View Increment */}
          <WatchPlayerSection
            videoId={currentVideo._id}
            videoUrl={currentVideo.videoUrl}
            thumbnailUrl={currentVideo.thumbnailUrl}
            title={currentVideo.title}
            initialViewsCount={currentVideo.viewsCount || 0}
            createdAt={currentVideo.createdAt as string}
          />

          {/* Video Description Box */}
          <div className="p-4 sm:p-5 rounded-2xl bg-zinc-900/80 border border-zinc-800 text-sm text-zinc-200 leading-relaxed shadow-sm">
            <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2">
              About this video
            </h2>
            <p className="whitespace-pre-line text-zinc-300">
              {currentVideo.description || "No description provided for this video."}
            </p>
          </div>

          {/* Comments Section */}
          <Comments videoId={currentVideo._id} />
        </div>

        {/* Right Sidebar: Suggested / More Videos */}
        <div className="lg:col-span-1 flex flex-col gap-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-400 px-1">
            More Videos
          </h2>

          {suggestedVideos.length === 0 ? (
            <div className="p-6 rounded-2xl bg-zinc-900/30 border border-zinc-800/60 text-center text-xs text-zinc-500">
              No other videos available.
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {suggestedVideos.map((video) => (
                <VideoCard key={video._id} video={video} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
