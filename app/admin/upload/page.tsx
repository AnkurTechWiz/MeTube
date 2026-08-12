"use client";

import React, { useState, useRef } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  Upload,
  Film,
  Image as ImageIcon,
  AlertCircle,
  CheckCircle2,
  Loader2,
  ShieldAlert,
  ArrowLeft,
  X,
  Sparkles,
  RefreshCw,
  Clock,
  AlertTriangle,
} from "lucide-react";
import { generateThumbnailFromVideo } from "@/lib/thumbnailGenerator";

const MAX_FILE_SIZE_BYTES = 500 * 1024 * 1024; // 500 MB limit

function uploadFileWithProgress(
  url: string,
  fileOrBlob: File | Blob,
  contentType: string,
  onProgress: (percent: number) => void
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url, true);
    xhr.setRequestHeader("Content-Type", contentType || "application/octet-stream");

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) {
        const percent = Math.round((e.loaded / e.total) * 100);
        onProgress(percent);
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve();
      } else {
        reject(
          new Error(
            `Failed to upload file to Cloudflare R2 (Status: ${xhr.status} ${xhr.statusText})`
          )
        );
      }
    };

    xhr.onerror = () => {
      reject(
        new Error(
          "Network error during upload to Cloudflare R2. Please check your R2 bucket CORS settings."
        )
      );
    };

    xhr.send(fileOrBlob);
  });
}

function formatDuration(seconds: number): string {
  if (!seconds || seconds <= 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export default function AdminUploadPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [videoFile, setVideoFile] = useState<File | null>(null);

  // Thumbnail states
  const [thumbnailBlob, setThumbnailBlob] = useState<Blob | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(null);
  const [durationSeconds, setDurationSeconds] = useState<number>(0);
  const [extractedPercentage, setExtractedPercentage] = useState<number | null>(null);
  const [isExtractingThumbnail, setIsExtractingThumbnail] = useState(false);
  const [thumbnailExtractionError, setThumbnailExtractionError] = useState<string | null>(null);

  // Manual fallback thumbnail states
  const [showManualPicker, setShowManualPicker] = useState(false);
  const [manualThumbnailFile, setManualThumbnailFile] = useState<File | null>(null);

  // Upload progress and status
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const videoInputRef = useRef<HTMLInputElement>(null);
  const thumbInputRef = useRef<HTMLInputElement>(null);

  if (status === "loading") {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-6 text-zinc-400">
        <Loader2 className="w-6 h-6 animate-spin mr-2" />
        <span>Checking permissions...</span>
      </div>
    );
  }

  // Enforce admin permission check on UI
  if (!session?.user || !session.user.isAdmin) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md bg-zinc-900/80 border border-zinc-800 rounded-3xl p-8 text-center backdrop-blur-xl shadow-2xl">
          <div className="w-14 h-14 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-500 mx-auto mb-4">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-bold text-white mb-2">Access Denied</h1>
          <p className="text-sm text-zinc-400 mb-6 leading-relaxed">
            Only the platform owner has permission to upload videos.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-sm font-semibold transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Home</span>
          </Link>
        </div>
      </div>
    );
  }

  async function handleVideoSelect(e: React.ChangeEvent<HTMLInputElement>) {
    setError(null);
    setThumbnailExtractionError(null);
    setShowManualPicker(false);
    setManualThumbnailFile(null);

    const file = e.target.files?.[0];
    if (!file) return;

    // Check 500 MB limit client-side
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setError(
        `File is too large (${(file.size / (1024 * 1024)).toFixed(1)} MB). Videos must be under 500 MB. Please compress it first with HandBrake (using the "Fast 720p30" preset) before uploading.`
      );
      if (videoInputRef.current) videoInputRef.current.value = "";
      setVideoFile(null);
      setThumbnailBlob(null);
      setThumbnailPreview(null);
      return;
    }

    setVideoFile(file);

    // If title is empty, prefill with filename (without extension)
    if (!title) {
      const cleanName = file.name.replace(/\.[^/.]+$/, "");
      setTitle(cleanName);
    }

    // Auto-generate thumbnail on client-side
    setIsExtractingThumbnail(true);
    try {
      const thumbResult = await generateThumbnailFromVideo(file);
      setThumbnailBlob(thumbResult.blob);
      setThumbnailPreview(thumbResult.previewUrl);
      setDurationSeconds(thumbResult.durationSeconds);
      setExtractedPercentage(thumbResult.chosenPercentage);
      setThumbnailExtractionError(null);
    } catch (err: any) {
      console.warn("Client-side thumbnail generation failed:", err);
      setThumbnailExtractionError(
        err?.message ||
          "Could not auto-extract a thumbnail from this video format (possibly unsupported browser codec)."
      );
      // Codec fallback: reveal optional manual thumbnail picker so upload is never blocked
      setShowManualPicker(true);
    } finally {
      setIsExtractingThumbnail(false);
    }
  }

  function handleManualThumbnailSelect(e: React.ChangeEvent<HTMLInputElement>) {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    setManualThumbnailFile(file);
    setThumbnailBlob(file);
    const previewUrl = URL.createObjectURL(file);
    setThumbnailPreview(previewUrl);
  }

  function handleClearVideo() {
    setVideoFile(null);
    setThumbnailBlob(null);
    setThumbnailPreview(null);
    setManualThumbnailFile(null);
    setDurationSeconds(0);
    setExtractedPercentage(null);
    setThumbnailExtractionError(null);
    setShowManualPicker(false);
    if (videoInputRef.current) videoInputRef.current.value = "";
    if (thumbInputRef.current) thumbInputRef.current.value = "";
  }

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError("Please provide a video title.");
      return;
    }
    if (!videoFile) {
      setError("Please select a video file to upload.");
      return;
    }

    try {
      setUploading(true);
      setProgress(5);
      setStatusMessage("Preparing upload authorizations...");

      // 1. Prepare Thumbnail (either auto-generated Blob, manual File, or fallback canvas)
      let activeThumbBlob: Blob | File | null = thumbnailBlob || manualThumbnailFile;

      if (!activeThumbBlob) {
        // Fallback: create a solid brand card if thumbnail could not be extracted and no manual thumb was chosen
        const canvas = document.createElement("canvas");
        canvas.width = 1280;
        canvas.height = 720;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.fillStyle = "#09090b";
          ctx.fillRect(0, 0, 1280, 720);
          ctx.fillStyle = "#f43f5e";
          ctx.font = "bold 54px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(title.trim().slice(0, 36), 640, 360);
        }
        activeThumbBlob = await new Promise<Blob>((res) =>
          canvas.toBlob((b) => res(b!), "image/jpeg", 0.8)
        );
      }

      const thumbContentType = activeThumbBlob.type || "image/jpeg";
      const thumbFileName =
        manualThumbnailFile?.name ||
        `${videoFile.name.replace(/\.[^/.]+$/, "")}-thumb.jpg`;

      // 2. Request pre-signed URL for thumbnail
      const thumbUrlRes = await fetch("/api/admin/upload-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: thumbFileName,
          contentType: thumbContentType,
          fileType: "thumbnail",
        }),
      });

      const thumbData = await thumbUrlRes.json();
      if (!thumbUrlRes.ok) {
        throw new Error(thumbData.error || "Failed to generate thumbnail upload URL");
      }

      // 3. Upload Thumbnail directly to R2
      setStatusMessage("Uploading auto-generated thumbnail to Cloudflare R2...");
      setProgress(15);
      await uploadFileWithProgress(
        thumbData.uploadUrl,
        activeThumbBlob,
        thumbContentType,
        (p) => setProgress(15 + Math.round(p * 0.15)) // 15% -> 30%
      );

      // 4. Request pre-signed URL for video
      setStatusMessage("Requesting video upload authorization...");
      setProgress(30);
      const videoUrlRes = await fetch("/api/admin/upload-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: videoFile.name,
          contentType: videoFile.type || "video/mp4",
          fileType: "video",
        }),
      });

      const videoData = await videoUrlRes.json();
      if (!videoUrlRes.ok) {
        throw new Error(videoData.error || "Failed to generate video upload URL");
      }

      // 5. Upload Video directly to R2 with granular progress tracking
      setStatusMessage("Uploading video file directly to Cloudflare R2...");
      await uploadFileWithProgress(
        videoData.uploadUrl,
        videoFile,
        videoFile.type || "video/mp4",
        (p) => {
          // Progress from 30% to 90%
          const overall = 30 + Math.round(p * 0.6);
          setProgress(overall);
          setStatusMessage(`Uploading video to Cloudflare R2 (${p}%)...`);
        }
      );

      // 6. Save record in MongoDB database
      setStatusMessage("Saving video details to database...");
      setProgress(95);

      const saveRes = await fetch("/api/admin/videos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          videoUrl: videoData.publicUrl,
          videoKey: videoData.key,
          thumbnailUrl: thumbData.publicUrl,
          thumbnailKey: thumbData.key,
          durationSeconds: durationSeconds,
        }),
      });

      const saveData = await saveRes.json();
      if (!saveRes.ok) {
        throw new Error(saveData.error || "Failed to save video record");
      }

      setProgress(100);
      setStatusMessage("Video and auto-generated thumbnail published successfully!");
      setSuccess(true);

      // Redirect to the newly published video watch page
      setTimeout(() => {
        router.push(`/watch/${saveData.video._id}`);
        router.refresh();
      }, 1200);
    } catch (err: any) {
      console.error("Upload error:", err);
      setError(err.message || "An error occurred during upload");
      setUploading(false);
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex items-center justify-between pb-6 mb-6 border-b border-zinc-800/80">
        <div>
          <div className="flex items-center gap-2 text-rose-500 font-semibold text-xs uppercase tracking-wider mb-1">
            <ShieldAlert className="w-4 h-4" />
            <span>Owner Dashboard</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Upload New Video
          </h1>
        </div>

        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white px-3 py-1.5 rounded-lg bg-zinc-900/60 border border-zinc-800 hover:border-zinc-700 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Cancel</span>
        </Link>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="mb-6 p-4 bg-rose-500/10 border border-rose-500/20 rounded-2xl flex items-start gap-3 text-rose-400 text-sm leading-relaxed">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Success Notification */}
      {success && (
        <div className="mb-6 p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl flex items-center gap-3 text-emerald-400 text-sm">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{statusMessage} Redirecting to video player...</span>
        </div>
      )}

      {/* Upload Form */}
      <form onSubmit={handleUpload} noValidate className="space-y-6">
        {/* Title & Description Card */}
        <div className="bg-zinc-900/60 border border-zinc-800 rounded-3xl p-6 backdrop-blur-xl shadow-xl space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-300">
            Video Information
          </h2>

          <div>
            <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
              Video Title <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. My Amazing Trip - 4K Highlights"
              disabled={uploading}
              className="w-full px-4 py-2.5 bg-zinc-950/70 border border-zinc-800 rounded-xl text-zinc-100 placeholder-zinc-500 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/50 focus:border-rose-500 transition-all disabled:opacity-50"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
              Description (optional)
            </label>
            <textarea
              rows={3}
              maxLength={5000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Tell viewers what this video is about..."
              disabled={uploading}
              className="w-full px-4 py-2.5 bg-zinc-950/70 border border-zinc-800 rounded-xl text-zinc-100 placeholder-zinc-500 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/50 focus:border-rose-500 transition-all disabled:opacity-50"
            />
          </div>
        </div>

        {/* Video Selection Card */}
        <div className="bg-zinc-900/60 border border-zinc-800 rounded-3xl p-6 backdrop-blur-xl shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-300 flex items-center gap-2">
              <Film className="w-4 h-4 text-rose-500" />
              <span>Video File</span>
            </h2>
            <span className="text-[11px] text-zinc-500">Max 500 MB • Auto-generates thumbnail</span>
          </div>

          <input
            type="file"
            ref={videoInputRef}
            accept="video/mp4,video/webm,video/quicktime,video/x-matroska,video/*"
            onChange={handleVideoSelect}
            disabled={uploading}
            className="hidden"
            id="video-upload-input"
          />

          {!videoFile ? (
            <label
              htmlFor="video-upload-input"
              className="border-2 border-dashed border-zinc-800 hover:border-rose-500/50 rounded-2xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all hover:bg-rose-500/5 group min-h-[180px]"
            >
              <div className="w-14 h-14 rounded-2xl bg-zinc-800 group-hover:bg-rose-500/10 group-hover:text-rose-400 flex items-center justify-center text-zinc-400 transition-colors mb-3">
                <Upload className="w-7 h-7" />
              </div>
              <span className="text-base font-semibold text-zinc-200 group-hover:text-rose-300">
                Select Video File
              </span>
              <span className="text-xs text-zinc-500 mt-1">
                MP4, WebM, MOV (Thumbnails are extracted automatically)
              </span>
            </label>
          ) : (
            <div className="p-4 rounded-2xl bg-zinc-950/80 border border-zinc-800 flex items-center justify-between">
              <div className="flex items-center gap-3 overflow-hidden">
                <div className="w-10 h-10 rounded-xl bg-rose-500/10 text-rose-400 flex items-center justify-center shrink-0">
                  <Film className="w-5 h-5" />
                </div>
                <div className="overflow-hidden">
                  <p className="text-sm font-medium text-zinc-200 truncate">
                    {videoFile.name}
                  </p>
                  <p className="text-xs text-zinc-500 flex items-center gap-2 mt-0.5">
                    <span>{(videoFile.size / (1024 * 1024)).toFixed(1)} MB</span>
                    {durationSeconds > 0 && (
                      <>
                        <span>•</span>
                        <span className="flex items-center gap-1 text-zinc-400">
                          <Clock className="w-3 h-3" />
                          {formatDuration(durationSeconds)} ({durationSeconds}s)
                        </span>
                      </>
                    )}
                  </p>
                </div>
              </div>
              {!uploading && (
                <button
                  type="button"
                  onClick={handleClearVideo}
                  className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800 transition-colors"
                  title="Remove video"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>
          )}

          {/* Auto-Generating Spinner */}
          {isExtractingThumbnail && (
            <div className="p-4 rounded-2xl bg-zinc-950/60 border border-rose-500/20 flex items-center gap-3 text-rose-400 text-xs animate-pulse">
              <Loader2 className="w-4 h-4 animate-spin text-rose-500 shrink-0" />
              <span>Analyzing video frames and auto-generating high-resolution thumbnail...</span>
            </div>
          )}

          {/* Codec Fallback Warning */}
          {thumbnailExtractionError && (
            <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-2xl space-y-2">
              <div className="flex items-start gap-2.5 text-amber-400 text-xs leading-relaxed">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-amber-300">Codec Fallback Notice</p>
                  <p className="text-amber-400/90 mt-0.5">
                    {thumbnailExtractionError} You can select a manual thumbnail image below, or proceed with an auto-generated placeholder. Upload is not blocked.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Thumbnail Preview Area (When extracted or selected) */}
          {thumbnailPreview && !isExtractingThumbnail && (
            <div className="pt-2">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-300">
                  <Sparkles className="w-3.5 h-3.5 text-rose-400" />
                  <span>
                    {manualThumbnailFile
                      ? "Custom Thumbnail"
                      : `Auto-Generated Thumbnail (${
                          extractedPercentage !== null
                            ? `${Math.round(extractedPercentage * 100)}% timestamp`
                            : "midpoint"
                        })`}
                  </span>
                </div>

                {!uploading && (
                  <button
                    type="button"
                    onClick={() => setShowManualPicker(!showManualPicker)}
                    className="text-xs text-zinc-400 hover:text-zinc-200 transition-colors flex items-center gap-1"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>{showManualPicker ? "Hide manual picker" : "Change / Upload custom"}</span>
                  </button>
                )}
              </div>

              <div className="relative aspect-video w-full max-w-md rounded-2xl overflow-hidden bg-black border border-zinc-800 shadow-lg">
                <Image
                  src={thumbnailPreview}
                  alt="Thumbnail preview"
                  fill
                  className="object-cover"
                />
                {durationSeconds > 0 && (
                  <div className="absolute bottom-2 right-2 bg-black/80 backdrop-blur-xs text-white text-[11px] font-semibold px-2 py-0.5 rounded-md border border-white/10">
                    {formatDuration(durationSeconds)}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Optional / Fallback Manual Thumbnail Picker */}
          {showManualPicker && (
            <div className="p-4 rounded-2xl bg-zinc-950/70 border border-zinc-800 space-y-3 pt-3">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-rose-400" />
                  <span>Optional Custom Thumbnail File</span>
                </label>
                <span className="text-[11px] text-zinc-500">JPG, PNG, or WebP</span>
              </div>

              <input
                type="file"
                ref={thumbInputRef}
                accept="image/jpeg,image/png,image/webp"
                onChange={handleManualThumbnailSelect}
                disabled={uploading}
                className="hidden"
                id="manual-thumb-input"
              />

              <label
                htmlFor="manual-thumb-input"
                className="border border-dashed border-zinc-700 hover:border-rose-500/50 rounded-xl p-4 flex items-center justify-center gap-2 text-xs font-medium text-zinc-300 hover:text-white cursor-pointer bg-zinc-900/50 hover:bg-rose-500/5 transition-all"
              >
                <Upload className="w-4 h-4 text-zinc-400" />
                <span>
                  {manualThumbnailFile
                    ? `Selected: ${manualThumbnailFile.name}`
                    : "Choose a custom cover image"}
                </span>
              </label>
            </div>
          )}

          <p className="text-[11px] text-zinc-500 leading-relaxed">
            💡 Tip: Keep uploads under ~150 MB and 720p with HandBrake for smooth, instant playback.
          </p>
        </div>

        {/* Progress Bar Container */}
        {uploading && (
          <div className="p-6 bg-zinc-900/80 border border-zinc-800 rounded-3xl backdrop-blur-xl shadow-xl space-y-3">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-zinc-300 flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-rose-500" />
                {statusMessage}
              </span>
              <span className="text-rose-400">{progress}%</span>
            </div>

            <div className="w-full bg-zinc-950 rounded-full h-3 overflow-hidden border border-zinc-800">
              <div
                className="bg-gradient-to-r from-rose-600 via-rose-500 to-amber-500 h-full rounded-full transition-all duration-300 ease-out"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {/* Submit Button */}
        <div className="flex items-center justify-end gap-4 pt-2">
          <button
            type="submit"
            disabled={uploading || success || isExtractingThumbnail || !videoFile}
            className="px-8 py-3.5 rounded-xl bg-gradient-to-r from-rose-600 to-rose-500 hover:from-rose-500 hover:to-rose-400 text-white font-semibold text-sm shadow-xl shadow-rose-600/25 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center gap-2"
          >
            {uploading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Uploading to Cloudflare R2...</span>
              </>
            ) : isExtractingThumbnail ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Extracting Thumbnail...</span>
              </>
            ) : (
              <>
                <Upload className="w-4 h-4" />
                <span>Publish Video</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
