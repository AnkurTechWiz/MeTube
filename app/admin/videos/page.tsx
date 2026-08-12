"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import {
  Film,
  Upload,
  Eye,
  Trash2,
  Edit2,
  Check,
  X,
  Loader2,
  ExternalLink,
  ShieldAlert,
  AlertCircle,
  ToggleLeft,
  ToggleRight,
  Clock,
  Sparkles,
} from "lucide-react";

interface VideoAdminItem {
  _id: string;
  title: string;
  description: string;
  videoUrl: string;
  thumbnailUrl: string;
  durationSeconds: number;
  viewsCount: number;
  isPublished: boolean;
  createdAt: string;
}

function formatDuration(seconds: number): string {
  if (!seconds) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

function formatDate(dateStr?: string): string {
  if (!dateStr) return "";
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function AdminVideosPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [videos, setVideos] = useState<VideoAdminItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Inline editing states
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [savingId, setSavingId] = useState<string | null>(null);

  // Action states
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const isLoadingSession = status === "loading";
  const isAdminUser = !!session?.user?.isAdmin;

  // Load all videos
  useEffect(() => {
    if (isLoadingSession) return;
    if (!isAdminUser) return;

    let isMounted = true;

    async function loadAdminVideos() {
      try {
        setLoading(true);
        setError(null);

        const res = await fetch("/api/admin/videos");
        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.error || "Failed to load videos");
        }

        if (isMounted && Array.isArray(data.videos)) {
          setVideos(data.videos);
        }
      } catch (err: any) {
        if (isMounted) setError(err.message || "Something went wrong loading videos");
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadAdminVideos();

    return () => {
      isMounted = false;
    };
  }, [isLoadingSession, isAdminUser]);

  // Start editing a video
  function startEditing(video: VideoAdminItem) {
    setEditingId(video._id);
    setEditTitle(video.title);
    setEditDesc(video.description || "");
  }

  // Cancel inline edit
  function cancelEditing() {
    setEditingId(null);
    setEditTitle("");
    setEditDesc("");
  }

  // Save inline edit
  async function handleSaveEdit(id: string) {
    if (!editTitle.trim()) {
      alert("Title cannot be empty");
      return;
    }

    try {
      setSavingId(id);
      const res = await fetch(`/api/admin/videos/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editTitle.trim(),
          description: editDesc.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to update video");
      }

      // Update local state
      setVideos((prev) =>
        prev.map((v) =>
          v._id === id
            ? { ...v, title: editTitle.trim(), description: editDesc.trim() }
            : v
        )
      );

      setEditingId(null);
    } catch (err: any) {
      alert(err.message || "Failed to save changes");
    } finally {
      setSavingId(null);
    }
  }

  // Toggle Publish / Unpublish
  async function handleTogglePublish(video: VideoAdminItem) {
    const newStatus = !video.isPublished;
    try {
      setTogglingId(video._id);
      const res = await fetch(`/api/admin/videos/${video._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPublished: newStatus }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to toggle status");
      }

      setVideos((prev) =>
        prev.map((v) => (v._id === video._id ? { ...v, isPublished: newStatus } : v))
      );
    } catch (err: any) {
      alert(err.message || "Failed to toggle status");
    } finally {
      setTogglingId(null);
    }
  }

  // Delete Video
  async function handleDeleteVideo(video: VideoAdminItem) {
    const confirmed = confirm(
      `Permanently delete "${video.title}"?\n\nThis will remove the video & thumbnail files from Cloudflare R2 and delete all associated comments.`
    );
    if (!confirmed) return;

    try {
      setDeletingId(video._id);
      const res = await fetch(`/api/admin/videos/${video._id}`, {
        method: "DELETE",
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to delete video");
      }

      setVideos((prev) => prev.filter((v) => v._id !== video._id));
    } catch (err: any) {
      alert(err.message || "Failed to delete video");
    } finally {
      setDeletingId(null);
    }
  }

  // Access denied state for non-admins
  if (!isLoadingSession && !isAdminUser) {
    return (
      <div className="min-h-[calc(100vh-8rem)] flex items-center justify-center px-4">
        <div className="max-w-md w-full p-8 rounded-3xl bg-zinc-900/60 border border-zinc-800 text-center backdrop-blur-xl">
          <div className="w-14 h-14 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center mx-auto mb-4">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-bold text-white mb-2">Access Denied</h1>
          <p className="text-sm text-zinc-400 mb-6">
            Admin access is required to view and manage video library records.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-semibold transition-all"
          >
            Return to Homepage
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 mb-6 border-b border-zinc-800/80">
        <div>
          <div className="flex items-center gap-2 text-rose-500 font-semibold text-xs uppercase tracking-wider mb-1">
            <Film className="w-4 h-4" />
            <span>Admin Studio</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Video Management
          </h1>
        </div>

        <Link
          href="/admin/upload"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-rose-500 hover:from-rose-500 hover:to-rose-400 text-white font-semibold text-sm shadow-lg shadow-rose-600/25 active:scale-95 transition-all self-start sm:self-auto"
        >
          <Upload className="w-4 h-4" />
          <span>Upload New Video</span>
        </Link>
      </div>

      {/* Error alert */}
      {error && (
        <div className="mb-6 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center gap-3 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Content */}
      {loading || isLoadingSession ? (
        <div className="flex flex-col items-center justify-center py-24 text-zinc-500 gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-rose-500" />
          <p className="text-sm font-medium text-zinc-400">Loading videos...</p>
        </div>
      ) : videos.length === 0 ? (
        <div className="flex flex-col items-center justify-center text-center py-20 px-4 bg-zinc-900/30 border border-dashed border-zinc-800 rounded-3xl">
          <div className="w-16 h-16 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center mb-4 text-rose-400">
            <Film className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-zinc-200 mb-2">
            No Videos in Library
          </h2>
          <p className="text-sm text-zinc-400 max-w-md mb-6 leading-relaxed">
            You haven&apos;t uploaded any videos yet. Upload your first video to start managing your library!
          </p>
          <Link
            href="/admin/upload"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-sm shadow-lg shadow-rose-600/25 active:scale-95 transition-all"
          >
            <Upload className="w-4 h-4" />
            <span>Upload Video</span>
          </Link>
        </div>
      ) : (
        <div className="bg-zinc-900/40 border border-zinc-800/80 rounded-2xl overflow-hidden shadow-xl">
          {/* Responsive Table / Card Container */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-zinc-300">
              <thead className="bg-zinc-950/60 text-xs font-semibold text-zinc-400 uppercase tracking-wider border-b border-zinc-800">
                <tr>
                  <th scope="col" className="py-3.5 px-4 sm:px-6 w-72 min-w-[240px]">
                    Video
                  </th>
                  <th scope="col" className="py-3.5 px-4 min-w-[140px]">
                    Status
                  </th>
                  <th scope="col" className="py-3.5 px-4 min-w-[100px]">
                    Views
                  </th>
                  <th scope="col" className="py-3.5 px-4 min-w-[120px] hidden md:table-cell">
                    Uploaded
                  </th>
                  <th scope="col" className="py-3.5 px-4 sm:px-6 text-right min-w-[160px]">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60">
                {videos.map((video) => {
                  const isEditing = editingId === video._id;
                  const isSaving = savingId === video._id;
                  const isToggling = togglingId === video._id;
                  const isDeleting = deletingId === video._id;

                  return (
                    <tr
                      key={video._id}
                      className="hover:bg-zinc-900/60 transition-colors group"
                    >
                      {/* Video Thumbnail + Info */}
                      <td className="py-4 px-4 sm:px-6">
                        <div className="flex items-start gap-3.5">
                          {/* Thumbnail */}
                          <div className="relative w-24 h-14 rounded-lg overflow-hidden bg-zinc-950 border border-zinc-800 shrink-0">
                            {video.thumbnailUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={video.thumbnailUrl}
                                alt={video.title}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-zinc-600">
                                <Film className="w-5 h-5" />
                              </div>
                            )}
                            {video.durationSeconds > 0 && (
                              <div className="absolute bottom-1 right-1 px-1 py-0.5 bg-black/80 text-[10px] font-mono text-zinc-300 rounded leading-none">
                                {formatDuration(video.durationSeconds)}
                              </div>
                            )}
                          </div>

                          {/* Details / Inline Edit Inputs */}
                          <div className="flex-1 min-w-0">
                            {isEditing ? (
                              <div className="flex flex-col gap-2">
                                <input
                                  type="text"
                                  value={editTitle}
                                  onChange={(e) => setEditTitle(e.target.value)}
                                  placeholder="Video title"
                                  className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none focus:border-rose-500"
                                />
                                <textarea
                                  value={editDesc}
                                  onChange={(e) => setEditDesc(e.target.value)}
                                  placeholder="Video description"
                                  rows={2}
                                  className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-1 text-xs text-zinc-200 focus:outline-none focus:border-rose-500 resize-none"
                                />
                                <div className="flex items-center gap-2">
                                  <button
                                    onClick={() => handleSaveEdit(video._id)}
                                    disabled={isSaving}
                                    className="flex items-center gap-1 px-2.5 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold transition-all disabled:opacity-50"
                                  >
                                    {isSaving ? (
                                      <Loader2 className="w-3 h-3 animate-spin" />
                                    ) : (
                                      <Check className="w-3 h-3" />
                                    )}
                                    <span>Save</span>
                                  </button>
                                  <button
                                    onClick={cancelEditing}
                                    disabled={isSaving}
                                    className="flex items-center gap-1 px-2.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs transition-all"
                                  >
                                    <X className="w-3 h-3" />
                                    <span>Cancel</span>
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div>
                                <div className="flex items-center gap-2 mb-0.5">
                                  <h3 className="font-semibold text-zinc-100 text-sm truncate max-w-xs sm:max-w-sm">
                                    {video.title}
                                  </h3>
                                  <Link
                                    href={`/watch/${video._id}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-zinc-500 hover:text-rose-400 transition-colors p-0.5"
                                    title="View video"
                                  >
                                    <ExternalLink className="w-3.5 h-3.5" />
                                  </Link>
                                </div>
                                <p className="text-xs text-zinc-400 line-clamp-1 max-w-xs sm:max-w-sm">
                                  {video.description || "No description"}
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Status Toggle */}
                      <td className="py-4 px-4 align-middle">
                        <button
                          onClick={() => handleTogglePublish(video)}
                          disabled={isToggling}
                          className="flex items-center gap-2 group/btn cursor-pointer"
                          title="Click to toggle publish status"
                        >
                          {video.isPublished ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 group-hover/btn:bg-emerald-500/20 transition-all">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                              <span>Published</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20 group-hover/btn:bg-amber-500/20 transition-all">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                              <span>Draft</span>
                            </span>
                          )}
                          {isToggling && (
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-zinc-500" />
                          )}
                        </button>
                      </td>

                      {/* Views Count */}
                      <td className="py-4 px-4 align-middle text-xs font-medium text-zinc-300">
                        <div className="flex items-center gap-1.5">
                          <Eye className="w-3.5 h-3.5 text-zinc-500" />
                          <span>{video.viewsCount || 0}</span>
                        </div>
                      </td>

                      {/* Created At */}
                      <td className="py-4 px-4 align-middle text-xs text-zinc-400 hidden md:table-cell">
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-zinc-500" />
                          <span>{formatDate(video.createdAt)}</span>
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-4 sm:px-6 align-middle text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {!isEditing && (
                            <button
                              onClick={() => startEditing(video)}
                              className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 transition-colors"
                              title="Edit Title & Description"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                          )}

                          <button
                            onClick={() => handleDeleteVideo(video)}
                            disabled={isDeleting}
                            className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors disabled:opacity-50"
                            title="Delete Video permanently"
                          >
                            {isDeleting ? (
                              <Loader2 className="w-4 h-4 animate-spin text-rose-500" />
                            ) : (
                              <Trash2 className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
