import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import mongoose from "mongoose";
import { authOptions } from "@/lib/auth";
import { isAdmin } from "@/lib/isAdmin";
import connectToDatabase from "@/lib/mongodb";
import Comment from "@/models/Comment";

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized. Please log in." },
        { status: 401 }
      );
    }

    const { id } = params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: "Invalid comment ID format" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const comment = await Comment.findById(id);

    if (!comment) {
      return NextResponse.json(
        { error: "Comment not found" },
        { status: 404 }
      );
    }

    // Permission check: User must be author OR admin
    const isAuthor = comment.userId.toString() === session.user.id;
    const isUserAdmin = isAdmin(session);

    if (!isAuthor && !isUserAdmin) {
      return NextResponse.json(
        { error: "Forbidden. You can only delete your own comments." },
        { status: 403 }
      );
    }

    await Comment.findByIdAndDelete(id);

    return NextResponse.json({
      message: "Comment deleted successfully",
    });
  } catch (error: any) {
    console.error("Error deleting comment:", error);
    return NextResponse.json(
      { error: "Failed to delete comment" },
      { status: 500 }
    );
  }
}
