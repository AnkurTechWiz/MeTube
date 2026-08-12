import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { isAdmin } from "@/lib/isAdmin";
import connectToDatabase from "@/lib/mongodb";
import Video from "@/models/Video";

export async function GET(_req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!isAdmin(session)) {
      return NextResponse.json(
        { error: "Forbidden. Admin access required." },
        { status: 403 }
      );
    }

    await connectToDatabase();

    const videos = await Video.find({}).sort({ createdAt: -1 }).lean();

    return NextResponse.json({ videos });
  } catch (error: any) {
    console.error("Error fetching admin videos:", error);
    return NextResponse.json(
      { error: "Failed to fetch videos" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!isAdmin(session)) {
      return NextResponse.json(
        { error: "Forbidden. Admin access required." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const {
      title,
      description,
      videoUrl,
      videoKey,
      thumbnailUrl,
      thumbnailKey,
      durationSeconds,
    } = body;

    if (!title || typeof title !== "string" || !title.trim()) {
      return NextResponse.json(
        { error: "Title is required" },
        { status: 400 }
      );
    }

    if (!videoUrl || typeof videoUrl !== "string" || !videoUrl.trim()) {
      return NextResponse.json(
        { error: "Video URL is required" },
        { status: 400 }
      );
    }

    if (!thumbnailUrl || typeof thumbnailUrl !== "string" || !thumbnailUrl.trim()) {
      return NextResponse.json(
        { error: "Thumbnail URL is required" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const newVideo = await Video.create({
      title: title.trim(),
      description: (description || "").trim(),
      videoUrl: videoUrl.trim(),
      videoKey: (videoKey || "").trim(),
      thumbnailUrl: thumbnailUrl.trim(),
      thumbnailKey: (thumbnailKey || "").trim(),
      durationSeconds: typeof durationSeconds === "number" ? Math.max(0, Math.round(durationSeconds)) : 0,
      viewsCount: 0,
      isPublished: true,
    });

    return NextResponse.json(
      {
        message: "Video published successfully",
        video: newVideo,
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Error creating video record:", error);
    return NextResponse.json(
      {
        error: "Failed to save video record",
        details: error?.message || "Internal server error",
      },
      { status: 500 }
    );
  }
}
