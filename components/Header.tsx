"use client";

import React from "react";
import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import Avatar from "@/components/Avatar";
import { Play, LogOut, LogIn, UserPlus, Upload, Film } from "lucide-react";

export default function Header() {
  const { data: session, status } = useSession();
  const isLoading = status === "loading";

  return (
    <header className="sticky top-0 z-50 backdrop-blur-md bg-[#0f0f11]/85 border-b border-[#27272a]/60">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2">
        {/* Logo */}
        <Link
          href="/"
          className="flex items-center gap-2 group transition-transform active:scale-95 shrink-0"
        >
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-rose-600 to-rose-500 flex items-center justify-center shadow-lg shadow-rose-600/25 group-hover:shadow-rose-600/40 transition-shadow">
            <Play className="w-4 h-4 sm:w-5 sm:h-5 text-white fill-white ml-0.5" />
          </div>
          <span className="font-extrabold text-base sm:text-xl tracking-tight text-white">
            Me<span className="text-rose-500">Tube</span>
          </span>
          <span className="text-sm hidden sm:inline ml-1 font-medium">
            <span className="text-gray-400">by </span>
            <span className="text-rose-500 font-semibold">Ankur</span>
          </span>
        </Link>

        {/* Right navigation / User profile */}
        <div className="flex items-center gap-1.5 sm:gap-3">
          {isLoading ? (
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-zinc-800 animate-pulse" />
              <div className="w-20 h-4 bg-zinc-800 rounded animate-pulse hidden sm:block" />
            </div>
          ) : session?.user ? (
            <div className="flex items-center gap-1.5 sm:gap-3">
              {/* Owner Admin Action Buttons */}
              {session.user.isAdmin && (
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <Link
                    href="/admin/videos"
                    className="flex items-center gap-1 text-xs sm:text-sm font-semibold text-zinc-300 hover:text-white bg-zinc-900/80 hover:bg-zinc-800 border border-zinc-800 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl transition-all"
                    title="Manage Video Library"
                  >
                    <Film className="w-3.5 h-3.5 text-rose-400" />
                    <span className="hidden sm:inline">Manage</span>
                  </Link>
                  <Link
                    href="/admin/upload"
                    className="flex items-center gap-1 text-xs sm:text-sm font-semibold text-white bg-rose-600 hover:bg-rose-500 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl shadow-sm hover:shadow-md hover:shadow-rose-600/25 active:scale-95 transition-all"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span className="hidden xs:inline">Upload</span>
                  </Link>
                </div>
              )}

              <div className="flex items-center gap-2 bg-zinc-900/80 border border-zinc-800/80 py-1 sm:py-1.5 px-2 sm:px-3 rounded-full">
                <Avatar
                  name={session.user.name}
                  email={session.user.email}
                  size="sm"
                />
                <span className="text-sm font-medium text-zinc-200 hidden md:inline-block max-w-[140px] truncate">
                  {session.user.name || session.user.email}
                </span>
              </div>

              <button
                onClick={async () => {
                  await signOut({ redirect: false });
                  window.location.href = "/";
                }}
                className="flex items-center gap-1 text-xs font-medium text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/20 p-2 sm:px-3 sm:py-2 rounded-lg transition-all cursor-pointer"
                title="Log out"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Log out</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 sm:gap-3">
              <Link
                href="/login"
                className="flex items-center gap-1.5 text-sm font-medium text-zinc-300 hover:text-white px-3 py-2 rounded-lg hover:bg-zinc-800/70 transition-colors"
              >
                <LogIn className="w-4 h-4" />
                <span>Log in</span>
              </Link>
              <Link
                href="/signup"
                className="flex items-center gap-1.5 text-sm font-semibold text-white bg-rose-600 hover:bg-rose-500 px-4 py-2 rounded-lg shadow-sm hover:shadow-md hover:shadow-rose-600/20 active:scale-95 transition-all"
              >
                <UserPlus className="w-4 h-4" />
                <span>Sign up</span>
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
