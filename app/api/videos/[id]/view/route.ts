import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import connectToDatabase from "@/lib/mongodb";
import Video from "@/models/Video";

export async function POST(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: "Invalid video ID format" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const updatedVideo = await Video.findByIdAndUpdate(
      id,
      { $inc: { viewsCount: 1 } },
      { new: true, select: "viewsCount" }
    );

    if (!updatedVideo) {
      return NextResponse.json(
        { error: "Video not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      viewsCount: updatedVideo.viewsCount,
    });
  } catch (error: any) {
    console.error("Error incrementing video views:", error);
    return NextResponse.json(
      { error: "Failed to increment view count" },
      { status: 500 }
    );
  }
}
