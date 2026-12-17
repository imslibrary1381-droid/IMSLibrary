"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { BookOpen, Star } from "lucide-react";

export default function ChannelBooksPage() {
  const params = useParams();
  const username = params?.username as string;
  const [books, setBooks] = useState<any[]>([]);

  useEffect(() => {
    // Fetch books linked specifically to this profile string
    // Replace with: fetch(`/api/books?username=${username}`)
    setBooks([
      { id: 1, title: "The Sovereign Archive Continuum", year: "2026", rating: "4.9" },
      { id: 2, title: "Relational Matrix Logic Architecture", year: "2025", rating: "4.8" },
      { id: 3, title: "Compilation Paradigm Shifting", year: "2024", rating: "4.7" },
    ]);
  }, [username]);

  return (
    <div>
      <h2 className="text-sm font-extrabold text-gray-400 uppercase tracking-wider mb-4 px-0.5">Uploaded Volumes</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
        {books.map((book) => (
          <div key={book.id} className="group cursor-pointer flex flex-col">
            {/* Aspect Video Card Box Mock Cover Layer */}
            <div className="aspect-video w-full rounded-2xl bg-slate-900 flex items-center justify-center mb-3 relative overflow-hidden border shadow-xs">
              <img 
                src={`/uploads/books-cover/${book.id}.jpg`}
                alt=""
                onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
              />
              <BookOpen size={24} className="text-white/20" />
              <span className="absolute bottom-2 right-2 bg-black/80 px-1.5 py-0.5 rounded text-[10px] text-white font-bold tracking-wide">
                {book.year}
              </span>
            </div>
            
            {/* Meta Text Stack */}
            <h3 className="font-bold text-gray-900 text-sm truncate group-hover:text-blue-600 transition-colors">
              {book.title}
            </h3>
            <div className="flex items-center gap-1 text-xs text-gray-400 font-bold mt-1">
              <Star size={11} className="fill-amber-400 text-amber-400" />
              <span>{book.rating}</span>
              <span>•</span>
              <span>Public Copy</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}