"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { BookOpen, Globe, EyeOff, Loader2, Play } from "lucide-react";

export default function ChannelHomePage() {
  const params = useParams();
  const router = useRouter();
  const usernameParam = params?.username as string;

  const [books, setBooks] = useState<any[]>([]);
  const [sessionUser, setSessionUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!usernameParam) return;

    async function loadDashboardData() {
      try {
        const cleanHandle = decodeURIComponent(usernameParam);

        // 1. Fetch the books for this handle
        const booksRes = await fetch(`/api/user-channel-books?handle=${encodeURIComponent(cleanHandle)}`);
        let booksData = [];
        if (booksRes.ok) {
          booksData = await booksRes.json();
          setBooks(Array.isArray(booksData) ? booksData : []);
        }

        // 2. Fetch the logged-in session directly (Matches your navbar's working api/me fetch!)
        const sessionRes = await fetch("/api/me");
        if (sessionRes.ok) {
          const authData = await sessionRes.json();
          // If your route returns { user: payload }, unwrap it, otherwise use it directly
          const actualUser = authData.user || authData;
          setSessionUser(actualUser);
        }
      } catch (err) {
        console.error("Error loading channel data:", err);
      } finally {
        setLoading(false);
      }
    }

    loadDashboardData();
  }, [usernameParam]);

  if (loading) {
    return (
      <div className="py-12 flex justify-center items-center gap-2 text-slate-400">
        <Loader2 className="animate-spin text-blue-500" size={18} />
        <span className="text-sm font-semibold">Loading dashboard...</span>
      </div>
    );
  }

  // 🎯 BULLETPROOF SECURE MATCH
  // Clean both the current route URL handle and the active login account handle to match them
  const currentUrlHandle = decodeURIComponent(usernameParam || "").replace("@", "").trim().toLowerCase();
  
  // Look into your custom user session fields
  const loggedInHandle = (sessionUser?.username_handle || sessionUser?.username || "").replace("@", "").trim().toLowerCase();

  // Strict ownership check: Must be logged in AND the usernames/handles must match perfectly
  const isOwner = sessionUser && loggedInHandle !== "" && loggedInHandle === currentUrlHandle;

  // 🎯 SCHEMA FILTERS (Matches is_published status)
  const publishedBooks = books.filter(b => b.is_published === true && String(b.status || "").trim().toUpperCase() === "A");
  const unpublishedBooks = books.filter(b => b.is_published === false);

  const BookShelfSlider = ({ title, description, items, icon: Icon }: { title: string, description: string, items: any[], icon: any }) => (
    <div className="w-full border-b border-gray-100 pb-8 pt-4">
      <div className="flex items-center gap-2 mb-1 group cursor-pointer w-fit">
        <h2 className="text-base font-black tracking-tight text-gray-900">
          {title}
        </h2>
        <Icon size={16} className="text-gray-400" />
        <span className="text-xs font-bold text-gray-400 flex items-center gap-0.5 ml-2">
          <Play size={10} className="fill-current" /> Play all
        </span>
      </div>
      <p className="text-xs text-gray-400 font-medium mb-4 max-w-2xl">{description}</p>
      
      {items.length === 0 ? (
        <p className="text-xs text-gray-400 italic bg-gray-50/50 p-4 rounded-xl border border-dashed">
          No books found in this section.
        </p>
      ) : (
        <div className="flex items-start gap-4 overflow-x-auto pb-2 scrollbar-none">
          {items.map((book) => (
            <div 
              key={book.id} 
              onClick={() => router.push(`/books/${book.id}`)}
              className="w-44 sm:w-48 shrink-0 group cursor-pointer flex flex-col"
            >
              <div className="aspect-video w-full rounded-xl bg-slate-900 flex items-center justify-center mb-2 relative overflow-hidden border border-gray-100">
                <img 
                  src={`/uploads/books-cover/${book.id}.jpg`}
                  alt=""
                  onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <BookOpen size={20} className="text-white/20" />
              </div>
              <h3 className="font-bold text-gray-900 text-xs sm:text-sm line-clamp-2 leading-snug">
                {book.title}
              </h3>
              <p className="text-[10px] text-gray-400 font-bold mt-1">
                {book.author_name || "Public Edition"} • {book.year || "2026"}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-4 w-full bg-white rounded-2xl p-4 sm:p-6 border border-gray-100">
      
      {/* ─── LIST 1: PUBLISHED BOOKS (Visible to everyone) ─── */}
      <BookShelfSlider 
        title="Published Books Collection" 
        description="Publicly verified catalog items available to read globally."
        items={publishedBooks}
        icon={Globe}
      />

      {/* ─── LIST 2: UNPUBLISHED BOOKS (🔒 STRICT LOCK - Visible ONLY to the verified logged-in account owner) ─── */}
      {isOwner && (
        <div className="mt-4 pt-2">
          <BookShelfSlider 
            title="Unpublished Books" 
            description="🔒 Only you can see this section. These items are completely hidden from public guest views."
            items={unpublishedBooks}
            icon={EyeOff}
          />
        </div>
      )}
      
    </div>
  );
}