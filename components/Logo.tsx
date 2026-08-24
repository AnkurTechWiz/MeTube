import React from "react";
import Link from "next/link";
import { Play } from "lucide-react";

interface LogoProps {
  size?: "sm" | "md" | "lg" | "xl";
  withAuthor?: boolean;
  iconOnly?: boolean;
  href?: string | null;
  className?: string;
}

export default function Logo({
  size = "md",
  withAuthor = true,
  iconOnly = false,
  href = "/",
  className = "",
}: LogoProps) {
  const sizeStyles = {
    sm: {
      badge: "w-7 h-7 rounded-lg",
      icon: "w-3.5 h-3.5 ml-0.5",
      text: "text-base tracking-tight",
      author: "text-xs ml-1",
    },
    md: {
      badge: "w-9 h-9 sm:w-10 sm:h-10 rounded-xl",
      icon: "w-4 h-4 sm:w-5 sm:h-5 ml-0.5",
      text: "text-lg sm:text-xl tracking-tight",
      author: "text-xs sm:text-sm ml-1.5",
    },
    lg: {
      badge: "w-12 h-12 rounded-2xl shadow-xl shadow-rose-600/30",
      icon: "w-6 h-6 ml-0.5",
      text: "text-2xl sm:text-3xl tracking-tight",
      author: "text-sm ml-2",
    },
    xl: {
      badge: "w-16 h-16 rounded-3xl shadow-2xl shadow-rose-600/35",
      icon: "w-8 h-8 ml-1",
      text: "text-3xl sm:text-4xl tracking-tight",
      author: "text-base ml-2.5",
    },
  }[size];

  const content = (
    <div className={`flex items-center gap-2.5 group select-none shrink-0 ${className}`}>
      {/* Icon Badge */}
      <div
        className={`${sizeStyles.badge} relative bg-gradient-to-tr from-rose-600 via-rose-500 to-red-500 flex items-center justify-center shadow-lg shadow-rose-600/25 group-hover:shadow-rose-600/40 transition-all duration-300 group-hover:scale-105 active:scale-95`}
      >
        <div className="absolute inset-0 rounded-[inherit] bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity" />
        <Play className={`${sizeStyles.icon} text-white fill-white transition-transform duration-300 group-hover:translate-x-0.5`} />
      </div>

      {/* Typography */}
      {!iconOnly && (
        <div className="flex items-baseline">
          <span className={`font-black text-white ${sizeStyles.text}`}>
            Me<span className="text-rose-500">Tube</span>
          </span>
          {withAuthor && (
            <span className={`${sizeStyles.author} hidden sm:inline font-medium text-zinc-400`}>
              by <span className="text-rose-500 font-semibold">Ankur</span>
            </span>
          )}
        </div>
      )}
    </div>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="inline-flex items-center transition-transform active:scale-95"
        title="MeTube — Minimal Video Streaming"
      >
        {content}
      </Link>
    );
  }

  return content;
}
