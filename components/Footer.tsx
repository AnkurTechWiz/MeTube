import React from "react";

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="w-full border-t border-gray-800 bg-[#0f0f11]/90 py-8 px-4">
      <div className="max-w-7xl mx-auto text-center text-sm sm:text-base text-gray-500">
        <span>© {currentYear} MeTube</span>
        <span className="mx-2 text-gray-600">·</span>
        <span className="text-gray-400 font-normal">
          Made by{" "}
          <span className="text-rose-500 font-semibold">
            Ankur
          </span>
        </span>
      </div>
    </footer>
  );
}

