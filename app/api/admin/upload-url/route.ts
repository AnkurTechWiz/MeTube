import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { authOptions } from "@/lib/auth";
import { isAdmin } from "@/lib/isAdmin";
import { r2, R2_BUCKET_NAME, R2_PUBLIC_URL } from "@/lib/r2";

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
    const { filename, contentType, fileType } = body;

    if (!filename || typeof filename !== "string") {
      return NextResponse.json(
        { error: "Filename is required" },
        { status: 400 }
      );
    }

    if (!contentType || typeof contentType !== "string") {
      return NextResponse.json(
        { error: "ContentType is required" },
        { status: 400 }
      );
    }

    // Sanitize filename to avoid weird characters in S3 keys
    const sanitizedFilename = filename
      .toLowerCase()
      .replace(/[^a-z0-9._-]/g, "-")
      .replace(/-+/g, "-");

    const folder = fileType === "thumbnail" ? "thumbnails" : "videos";
    const key = `${folder}/${Date.now()}-${sanitizedFilename}`;

    const command = new PutObjectCommand({
      Bucket: R2_BUCKET_NAME,
      Key: key,
      ContentType: contentType,
    });

    // Generate pre-signed URL valid for 1 hour (3600s)
    const uploadUrl = await getSignedUrl(r2, command, { expiresIn: 3600 });
    const publicBase = (R2_PUBLIC_URL || "").replace(/\/+$/, "");
    const publicUrl = `${publicBase}/${key}`;

    return NextResponse.json({
      uploadUrl,
      key,
      publicUrl,
    });
  } catch (error: any) {
    console.error("Error generating pre-signed upload URL:", error);
    return NextResponse.json(
      {
        error: "Failed to generate upload URL",
        details: error?.message || "Internal server error",
      },
      { status: 500 }
    );
  }
}
