"use client";

import React from "react";

interface AvatarProps {
  name?: string | null;
  email?: string | null;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}

const COLOR_PALETTES = [
  { bg: "bg-rose-500/20 text-rose-300 border-rose-500/30" },
  { bg: "bg-indigo-500/20 text-indigo-300 border-indigo-500/30" },
  { bg: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30" },
  { bg: "bg-amber-500/20 text-amber-300 border-amber-500/30" },
  { bg: "bg-cyan-500/20 text-cyan-300 border-cyan-500/30" },
  { bg: "bg-fuchsia-500/20 text-fuchsia-300 border-fuchsia-500/30" },
  { bg: "bg-blue-500/20 text-blue-300 border-blue-500/30" },
  { bg: "bg-teal-500/20 text-teal-300 border-teal-500/30" },
  { bg: "bg-purple-500/20 text-purple-300 border-purple-500/30" },
  { bg: "bg-orange-500/20 text-orange-300 border-orange-500/30" },
];

function getInitials(name?: string | null, email?: string | null): string {
  if (name && name.trim().length > 0) {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  }
  if (email && email.trim().length > 0) {
    return email.slice(0, 2).toUpperCase();
  }
  return "U";
}

function getDeterministicColor(str?: string | null) {
  if (!str) return COLOR_PALETTES[0];
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % COLOR_PALETTES.length;
  return COLOR_PALETTES[index];
}

const SIZE_CLASSES = {
  sm: "w-7 h-7 text-xs",
  md: "w-9 h-9 text-sm",
  lg: "w-11 h-11 text-base",
  xl: "w-14 h-14 text-lg font-bold",
};

export default function Avatar({
  name,
  email,
  size = "md",
  className = "",
}: AvatarProps) {
  const seed = email || name || "default";
  const initials = getInitials(name, email);
  const colorTheme = getDeterministicColor(seed);
  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;

  return (
    <div
      className={`inline-flex items-center justify-center rounded-full font-semibold border select-none shadow-sm transition-transform ${colorTheme.bg} ${sizeClass} ${className}`}
      title={name || email || "User"}
    >
      {initials}
    </div>
  );
}
