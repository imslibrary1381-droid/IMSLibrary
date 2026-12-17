"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useParams } from "next/navigation";
import { Camera, CheckCircle, Loader2 } from "lucide-react";

export default function ChannelLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const params = useParams();
  
  // 🎯 Safely decode handle so %40 becomes raw "@"
  const rawHandle = params?.username as string;
  const usernameParam = rawHandle ? decodeURIComponent(rawHandle) : "";

  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!usernameParam) return;
    
    async function fetchChannelMetadata() {
      try {
        // 🎯 usernameParam is already decoded cleanly (e.g. "@muhammadhassan")
        const res = await fetch(`/api/profile-channel?handle=${encodeURIComponent(usernameParam)}`);
        if (res.ok) {
          const data = await res.json();
          setProfile(data);
        } else {
          console.error("Failed to load channel profile metrics");
        }
      } catch (err) {
        console.error("Channel engine connection failure:", err);
      } finally {
        setLoading(false);
      }
    }

    fetchChannelMetadata();
  }, [usernameParam]);

  // Dynamic class assignment to check if a navigation tab is active
  const isActive = (path: string) => {
    // 🎯 Use decoded handle for active path checking
    if (path === "") return pathname === `/${usernameParam}` || pathname === `/${encodeURIComponent(usernameParam)}`;
    return pathname.endsWith(path);
  };

  const navTabClass = (path: string) =>
    `pb-3 text-sm font-bold border-b-2 transition-all select-none whitespace-nowrap px-1 ${
      isActive(path)
        ? "border-gray-900 text-gray-900"
        : "border-transparent text-gray-400 hover:text-gray-600"
    }`;

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-2">
        <Loader2 className="animate-spin text-blue-600" size={24} />
        <span className="text-sm font-semibold text-slate-400">Loading channel dashboard framework...</span>
      </div>
    );
  }

  // Fallback view if handle doesn't exist in our PostgreSQL users table
  if (!profile) {
    return (
      <div className="min-h-screen bg-[#FBFBFB] flex items-center justify-center p-4 text-center">
        <div className="bg-white border p-8 rounded-2xl max-w-sm shadow-sm">
          <h2 className="text-lg font-black text-gray-900">Channel Not Available</h2>
          <p className="text-xs text-gray-400 mt-2">The user handle path you are trying to visit does not exist inside our active records catalog.</p>
          <Link href="/" className="mt-5 inline-block text-xs font-bold text-white bg-blue-600 px-4 py-2 rounded-xl">
            Return to Library Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FBFBFB] w-full pb-12">
      <div className="max-w-6xl mx-auto bg-white border-x border-gray-100 shadow-xs">
        
        {/* ─── 1. TOP BANNER ARTWORK CANVAS ─── */}
        <div className="w-full h-40 sm:h-52 md:h-60 bg-gradient-to-r from-slate-800 via-indigo-900 to-slate-900 relative group overflow-hidden">
          <div className="absolute inset-0 bg-black/10"></div>
          <div className="absolute bottom-4 right-4 bg-black/40 hover:bg-black/60 text-white backdrop-blur-md px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all active:scale-95">
            <Camera size={14} />
            <span className="hidden sm:inline">Edit Banner Image</span>
          </div>
        </div>

        {/* ─── 2. MID CHANNEL DETAILS PROFILE BAR ─── */}
        <section className="px-4 sm:px-8 pt-6 pb-2">
          <div className="flex flex-col sm:flex-row items-start gap-4 sm:gap-6 relative">
            
            {/* Circular Channel Profile Avatar Frame */}
            <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 border-4 border-white shadow-md flex items-center justify-center font-black text-3xl sm:text-4xl text-white shrink-0 -mt-16 sm:-mt-20 relative group z-10 overflow-hidden">
              {profile.username.substring(0, 2).toUpperCase()}
            </div>

            {/* Author Public Identity Details populated directly from database */}
            <div className="flex-1 min-w-0 sm:pt-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight truncate">
                  {profile.username}
                </h1>
                <CheckCircle size={16} className="text-blue-500 fill-blue-500 shrink-0 mt-0.5" />
              </div>

              <p className="text-xs sm:text-sm font-semibold text-gray-400 mt-0.5">
                {profile.username_handle} • <span className="text-gray-500">{profile._count?.books || 0} books published</span>
              </p>

              <p className="text-xs sm:text-sm text-gray-600 mt-2.5 max-w-2xl leading-relaxed line-clamp-2 font-medium">
                Welcome to my official public workspace profile library board page! Explore my latest published archives, read chapters online, or review system timelines.
              </p>
            </div>

            <div className="pt-2 sm:pt-1 self-stretch sm:self-auto flex sm:block">
              <button className="flex-1 sm:flex-none bg-gray-900 hover:bg-gray-800 active:scale-95 text-white font-bold text-xs sm:text-sm px-6 py-2.5 rounded-full transition-all shadow-sm">
                Subscribe
              </button>
            </div>
          </div>

          {/* ─── 3. SUB-TAB HORIZONTAL VIEWPORT LINKS (Uses clean @ links) ─── */}
          <div className="border-b border-gray-100 mt-8 flex items-center gap-6 sm:gap-8 overflow-x-auto scrollbar-none">
            <Link href={`/${usernameParam}`} className={navTabClass("")}>
              Home
            </Link>
            <Link href={`/${usernameParam}/books`} className={navTabClass("books")}>
              Books
            </Link>
            <Link href={`/${usernameParam}/about`} className={navTabClass("about")}>
              About
            </Link>
          </div>
        </section>

        {/* ─── 4. DYNAMIC SUB-PAGES PIPELINE ─── */}
        <main className="p-4 sm:p-8 bg-slate-50/40 min-h-[300px]">
          {children}
        </main>

      </div>
    </div>
  );
}