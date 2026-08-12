import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import Video from "@/models/Video";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await connectToDatabase();

    const videos = await Video.find({ isPublished: true })
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({ videos });
  } catch (error: any) {
    console.error("Error fetching videos:", error);
    return NextResponse.json(
      { error: "Failed to fetch videos" },
      { status: 500 }
    );
  }
}
