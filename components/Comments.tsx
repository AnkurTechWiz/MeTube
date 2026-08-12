"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import Avatar from "@/components/Avatar";
import {
  MessageSquare,
  Send,
  Trash2,
  Loader2,
  LogIn,
  AlertCircle,
} from "lucide-react";

export interface CommentItem {
  _id: string;
  videoId: string;
  userId: string;
  userName: string;
  userEmail?: string;
  text: string;
  createdAt: string;
}

interface CommentsProps {
  videoId: string;
}

function formatRelativeTime(dateInput?: string | Date): string {
  if (!dateInput) return "";
  const date = new Date(dateInput);
  const now = new Date();
  const diffInSeconds = Math.max(0, Math.floor((now.getTime() - date.getTime()) / 1000));

  if (diffInSeconds < 60) return "Just now";
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours}h ago`;
  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 30) return `${diffInDays}d ago`;
  const diffInMonths = Math.floor(diffInDays / 30);
  if (diffInMonths < 12) return `${diffInMonths}mo ago`;
  return `${Math.floor(diffInMonths / 12)}y ago`;
}

export default function Comments({ videoId }: CommentsProps) {
  const { data: session } = useSession();

  const [comments, setComments] = useState<CommentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [newText, setNewText] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Fetch comments on mount
  useEffect(() => {
    let isMounted = true;
    async function loadComments() {
      try {
        setLoading(true);
        const res = await fetch(`/api/videos/${videoId}/comments`);
        const data = await res.json();
        if (isMounted && res.ok && Array.isArray(data.comments)) {
          setComments(data.comments);
        }
      } catch (err) {
        console.error("Failed to load comments:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadComments();
    return () => {
      isMounted = false;
    };
  }, [videoId]);

  async function handleAddComment(e: React.FormEvent) {
    e.preventDefault();
    if (!newText.trim()) return;
    if (newText.trim().length > 1000) {
      setError("Comment cannot exceed 1000 characters");
      return;
    }

    setError(null);
    try {
      setSubmitting(true);
      const res = await fetch(`/api/videos/${videoId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: newText.trim() }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to post comment");
      }

      // Prepend newly added comment to top of list
      setComments((prev) => [data.comment, ...prev]);
      setNewText("");
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Something went wrong while posting your comment");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteComment(commentId: string) {
    if (!confirm("Are you sure you want to delete this comment?")) return;

    try {
      setDeletingId(commentId);
      const res = await fetch(`/api/comments/${commentId}`, {
        method: "DELETE",
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to delete comment");
      }

      // Remove from state
      setComments((prev) => prev.filter((c) => c._id !== commentId));
    } catch (err: any) {
      console.error(err);
      alert(err.message || "Failed to delete comment");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="flex flex-col gap-6 pt-4">
      {/* Header */}
      <div className="flex items-center gap-2.5">
        <MessageSquare className="w-5 h-5 text-rose-500" />
        <h2 className="text-lg font-bold text-white tracking-tight">
          Comments
        </h2>
        <span className="text-xs font-semibold text-zinc-400 bg-zinc-800/80 px-2.5 py-0.5 rounded-full">
          {comments.length}
        </span>
      </div>

      {/* Comment Input Box */}
      {session?.user ? (
        <form
          onSubmit={handleAddComment}
          className="flex flex-col gap-3 bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-4 backdrop-blur-md shadow-lg"
        >
          <div className="flex items-start gap-3">
            <Avatar
              name={session.user.name}
              email={session.user.email}
              size="md"
              className="shrink-0 mt-0.5"
            />
            <div className="flex-1 flex flex-col gap-1.5">
              <textarea
                value={newText}
                onChange={(e) => setNewText(e.target.value)}
                placeholder="Add a comment..."
                rows={3}
                maxLength={1000}
                disabled={submitting}
                className="w-full bg-zinc-950/70 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-rose-500/50 focus:border-rose-500 transition-all resize-none disabled:opacity-50"
              />
              <div className="flex items-center justify-between text-xs text-zinc-500 px-1">
                <span>{newText.length} / 1000</span>
                {newText.length >= 950 && (
                  <span className="text-amber-400">Approaching limit</span>
                )}
              </div>
            </div>
          </div>

          {error && (
            <div className="p-2.5 bg-rose-500/10 border border-rose-500/20 rounded-xl flex items-center gap-2 text-xs text-rose-400">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-1 border-t border-zinc-800/60">
            {newText.trim() && (
              <button
                type="button"
                onClick={() => setNewText("")}
                disabled={submitting}
                className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-zinc-400 hover:text-zinc-200 transition-colors"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={submitting || !newText.trim()}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold shadow-sm hover:shadow-rose-600/25 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Posting...</span>
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  <span>Comment</span>
                </>
              )}
            </button>
          </div>
        </form>
      ) : (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-2xl bg-zinc-900/40 border border-zinc-800/80 text-center sm:text-left">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-zinc-800 flex items-center justify-center text-zinc-400 shrink-0">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-zinc-200">
                Join the conversation
              </p>
              <p className="text-xs text-zinc-400">
                Log in with your account to leave a comment.
              </p>
            </div>
          </div>
          <Link
            href="/login"
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-semibold shadow-sm transition-all shrink-0"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Log in to comment</span>
          </Link>
        </div>
      )}

      {/* Comments List */}
      {loading ? (
        <div className="flex flex-col gap-4 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="flex items-start gap-3.5 p-4 rounded-2xl bg-zinc-900/40 border border-zinc-800/60"
            >
              <div className="w-10 h-10 rounded-full bg-zinc-800 shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="flex items-center gap-3">
                  <div className="w-24 h-3.5 bg-zinc-800 rounded" />
                  <div className="w-12 h-3 bg-zinc-800/60 rounded" />
                </div>
                <div className="w-full h-3.5 bg-zinc-800/80 rounded" />
                <div className="w-2/3 h-3.5 bg-zinc-800/50 rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : comments.length === 0 ? (
        <div className="py-10 text-center text-zinc-500 text-sm bg-zinc-900/20 border border-dashed border-zinc-800/60 rounded-2xl">
          No comments yet. Be the first to leave a thought!
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {comments.map((comment) => {
            const isAuthor = Boolean(
              session?.user?.id &&
                String(session.user.id) === String(comment.userId)
            );
            const isUserAdmin = !!session?.user?.isAdmin;
            const canDelete = isAuthor || isUserAdmin;

            return (
              <div
                key={comment._id}
                className="group flex items-start gap-3.5 p-4 rounded-2xl bg-zinc-900/40 hover:bg-zinc-900/70 border border-zinc-800/60 transition-all duration-200"
              >
                <Avatar
                  name={comment.userName}
                  email={comment.userEmail}
                  size="md"
                  className="shrink-0 mt-0.5"
                />

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-sm text-zinc-200 truncate">
                        {comment.userName}
                      </span>
                      {comment.createdAt && (
                        <span className="text-xs text-zinc-500">
                          {formatRelativeTime(comment.createdAt)}
                        </span>
                      )}
                    </div>

                    {/* Delete button (author or admin) */}
                    {canDelete && (
                      <button
                        onClick={() => handleDeleteComment(comment._id)}
                        disabled={deletingId === comment._id}
                        title={
                          isUserAdmin && !isAuthor
                            ? "Delete as admin"
                            : "Delete comment"
                        }
                        className="opacity-0 group-hover:opacity-100 text-zinc-500 hover:text-rose-400 p-1 rounded-lg hover:bg-rose-500/10 transition-all cursor-pointer"
                      >
                        {deletingId === comment._id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" />
                        )}
                      </button>
                    )}
                  </div>

                  <p className="text-sm text-zinc-300 leading-relaxed whitespace-pre-line break-words">
                    {comment.text}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
