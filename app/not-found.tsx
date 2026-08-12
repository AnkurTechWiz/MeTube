import React from "react";
import Link from "next/link";
import { Film, ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-[calc(100vh-8rem)] flex flex-col items-center justify-center text-center px-4">
      <div className="w-16 h-16 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center text-rose-500 mb-4 shadow-xl">
        <Film className="w-8 h-8" />
      </div>
      <h1 className="text-3xl font-extrabold text-white mb-2">
        404 — Video Not Found
      </h1>
      <p className="text-sm text-zinc-400 max-w-sm mb-6 leading-relaxed">
        The video or page you are looking for doesn&apos;t exist, has been removed, or is set to private.
      </p>
      <Link
        href="/"
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-sm transition-all active:scale-95 shadow-lg shadow-rose-600/20"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Return to Home</span>
      </Link>
    </div>
  );
}
