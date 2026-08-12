import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import mongoose from "mongoose";
import { DeleteObjectCommand } from "@aws-sdk/client-s3";
import { authOptions } from "@/lib/auth";
import { isAdmin } from "@/lib/isAdmin";
import connectToDatabase from "@/lib/mongodb";
import { r2, R2_BUCKET_NAME } from "@/lib/r2";
import Video from "@/models/Video";
import Comment from "@/models/Comment";

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!isAdmin(session)) {
      return NextResponse.json(
        { error: "Forbidden. Admin access required." },
        { status: 403 }
      );
    }

    const { id } = params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: "Invalid video ID format" },
        { status: 400 }
      );
    }

    const body = await req.json();
    const { title, description, isPublished } = body;

    const updateFields: Record<string, any> = {};

    if (typeof title === "string") {
      if (!title.trim()) {
        return NextResponse.json(
          { error: "Title cannot be empty" },
          { status: 400 }
        );
      }
      updateFields.title = title.trim();
    }

    if (typeof description === "string") {
      updateFields.description = description.trim();
    }

    if (typeof isPublished === "boolean") {
      updateFields.isPublished = isPublished;
    }

    await connectToDatabase();

    const updatedVideo = await Video.findByIdAndUpdate(
      id,
      { $set: updateFields },
      { new: true, runValidators: true }
    );

    if (!updatedVideo) {
      return NextResponse.json(
        { error: "Video not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      message: "Video updated successfully",
      video: updatedVideo,
    });
  } catch (error: any) {
    console.error("Error updating video:", error);
    return NextResponse.json(
      { error: "Failed to update video", details: error?.message },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!isAdmin(session)) {
      return NextResponse.json(
        { error: "Forbidden. Admin access required." },
        { status: 403 }
      );
    }

    const { id } = params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: "Invalid video ID format" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const video = await Video.findById(id);
    if (!video) {
      return NextResponse.json(
        { error: "Video not found" },
        { status: 404 }
      );
    }

    // 1. Delete video object from R2 if videoKey is present
    if (video.videoKey) {
      try {
        await r2.send(
          new DeleteObjectCommand({
            Bucket: R2_BUCKET_NAME,
            Key: video.videoKey,
          })
        );
      } catch (r2Error) {
        console.error("Error deleting video object from R2:", r2Error);
      }
    }

    // 2. Delete thumbnail object from R2 if thumbnailKey is present
    if (video.thumbnailKey) {
      try {
        await r2.send(
          new DeleteObjectCommand({
            Bucket: R2_BUCKET_NAME,
            Key: video.thumbnailKey,
          })
        );
      } catch (r2Error) {
        console.error("Error deleting thumbnail object from R2:", r2Error);
      }
    }

    // 3. Cascade delete all comments associated with this video
    await Comment.deleteMany({ videoId: id });

    // 4. Delete video record from database
    await Video.findByIdAndDelete(id);

    return NextResponse.json({
      message: "Video, associated R2 files, and comments deleted successfully",
    });
  } catch (error: any) {
    console.error("Error deleting video:", error);
    return NextResponse.json(
      { error: "Failed to delete video", details: error?.message },
      { status: 500 }
    );
  }
}
