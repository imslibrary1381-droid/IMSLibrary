'use client';

import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation'; // 🎯 Added useParams to extract handle/username
import { 
  Search, 
  SlidersHorizontal, 
  X, 
  BookOpen, 
  Star, 
  Bookmark, 
  Globe, 
  Languages, 
  Tags, 
  CalendarCheck,
  Plus
} from 'lucide-react';

export default function PublicBooksPage() {
  const params = useParams();

  // 🎯 Extract and decode username handle safely (e.g. "@muhammadhassan")
  const rawHandle = (params?.username as string) || '';
  const usernameParam = rawHandle ? decodeURIComponent(rawHandle) : '';

  const [books, setBooks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [cacheBuster] = useState<number>(Date.now());
  
  // Filter panel state layout options
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const filterPanelRef = useRef<HTMLDivElement>(null);

  // Active filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedLanguage, setSelectedLanguage] = useState('All');
  const [selectedCountry, setSelectedCountry] = useState('All');
  const [selectedYear, setSelectedYear] = useState('All');

  // Close filter drawer if clicked outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (filterPanelRef.current && !filterPanelRef.current.contains(event.target as Node)) {
        const target = event.target as HTMLElement;
        if (!target.closest('#filter-toggle-btn')) {
          setIsFilterOpen(false);
        }
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Fetch archives catalog data
  useEffect(() => {
    async function loadBooks() {
      try {
        const res = await fetch('/api/books');
        const data = await res.json();
        if (res.ok) setBooks(data);
      } catch (err) {
        console.error("Error connecting to public catalog engine:", err);
      } finally {
        setLoading(false);
      }
    }
    loadBooks();
  }, []);

  // Safe Dynamic Filter Options Generation based on data availability
  const uniqueCategories = ['All', ...Array.from(new Set(books.map(b => b.category || b.genre).filter(Boolean)))];
  const uniqueLanguages = ['All', ...Array.from(new Set(books.map(b => b.language).filter(Boolean)))];
  const uniqueCountries = ['All', ...Array.from(new Set(books.map(b => b.country).filter(Boolean)))];
  const uniqueYears = ['All', ...Array.from(new Set(books.map(b => String(b.year)).filter(Boolean)))].sort((a, b) => b.localeCompare(a));

  // Multi-parameter Filter Execution Logic
  const filteredBooks = books.filter((book) => {
    const titleMatch = book.title?.toLowerCase().includes(searchQuery.toLowerCase()) || false;
    const authorMatch = (book.author || book.author_name)?.toLowerCase().includes(searchQuery.toLowerCase()) || false;
    const matchesSearch = titleMatch || authorMatch;
    
    const matchesCategory = selectedCategory === 'All' || (book.category || book.genre) === selectedCategory;
    const matchesLanguage = selectedLanguage === 'All' || book.language === selectedLanguage;
    const matchesCountry = selectedCountry === 'All' || book.country === selectedCountry;
    const matchesYear = selectedYear === 'All' || String(book.year) === selectedYear;

    return matchesSearch && matchesCategory && matchesLanguage && matchesCountry && matchesYear;
  });
  // Design token field styling helpers
  const fieldStyle: React.CSSProperties = {
    background: "var(--color-surface-raised)",
    border: "1.5px solid var(--color-border)",
    color: "var(--color-ink)",
  };

  const focusField = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) => {
    e.currentTarget.style.borderColor = "var(--color-primary)";
    e.currentTarget.style.boxShadow = "0 0 0 3px var(--color-primary-tint)";
  };

  const blurField = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) => {
    e.currentTarget.style.borderColor = "var(--color-border)";
    e.currentTarget.style.boxShadow = "none";
  };

if (loading) {
    return (
      <div 
        className="min-h-screen flex items-center justify-center"
        style={{ background: "var(--color-paper)" }}
      >
        <div className="animate-pulse flex flex-col items-center gap-3">
          <BookOpen size={32} className="animate-spin" style={{ color: "var(--color-primary)" }} />
          <div 
            className="text-sm font-bold tracking-wide"
            style={{ color: "var(--color-ink-faint)" }}
          >
            Syncing public library bookshelves...
          </div>
        </div>
      </div>
    );
  }

return (
    <div 
      className="min-h-screen relative flex flex-col w-full transition-colors duration-200"
      style={{ background: "var(--color-paper)" }}
    >
      
      {/* ─── TOP HEADER MODULE ─── */}
      <section 
        className="w-full sticky top-0 z-30 px-4 sm:px-8 py-4 flex items-center justify-center shadow-sm"
        style={{ 
          background: "var(--color-surface)", 
          borderBottom: "1.5px solid var(--color-border)" 
        }}
      >
        <div className="max-w-7xl w-full flex items-center gap-4">
          
          {/* Filter Toggle Button */}
          <button
            id="filter-toggle-btn"
            onClick={() => setIsFilterOpen(!isFilterOpen)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-[var(--radius-md)] text-sm font-bold transition-all shrink-0 cursor-pointer active:scale-95"
            style={{
              background: (isFilterOpen || selectedCategory !== 'All' || selectedLanguage !== 'All' || selectedCountry !== 'All' || selectedYear !== 'All')
                ? "var(--color-primary)"
                : "var(--color-surface-raised)",
              color: (isFilterOpen || selectedCategory !== 'All' || selectedLanguage !== 'All' || selectedCountry !== 'All' || selectedYear !== 'All')
                ? "#FFFFFF"
                : "var(--color-ink)",
              border: "1.5px solid var(--color-border)",
            }}
          >
            <SlidersHorizontal size={16} />
            <span className="hidden sm:inline">Filters</span>
          </button>

          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2" size={18} style={{ color: "var(--color-ink-soft)" }} />
            <input 
              type="text" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search volumes, authors, historical archives..." 
              className="w-full pl-12 pr-14 py-2.5 rounded-[var(--radius-md)] text-sm font-medium transition-all focus:outline-none"
              style={fieldStyle}
              onFocus={focusField}
              onBlur={blurField}
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold cursor-pointer"
                style={{ color: "var(--color-ink-soft)" }}
              >
                Clear
              </button>
            )}
          </div>

          {/* Add New Book Button */}
          <Link
            href="/workspace/books"
            className="flex items-center gap-2 px-4 py-2.5 rounded-[var(--radius-pill)] text-sm font-bold transition-all shrink-0 active:scale-95 shadow-sm"
            style={{
              background: "var(--color-ink)",
              color: "var(--color-surface)",
            }}
          >
            <Plus size={16} />
            <span className="hidden sm:inline">Add New Book</span>
          </Link>

        </div>
      </section>

      {/* MAIN CONTAINER FRAMEWORK AREA */}
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-8 py-8 flex-1 relative flex gap-8">
        
        {/* ─── LEFT DRAWER FILTER PANEL ─── */}
        <aside 
          ref={filterPanelRef}
          className={`w-[290px] rounded-[var(--radius-lg)] p-5 shrink-0 fixed top-[88px] bottom-6 left-4 lg:left-8 z-40 overflow-y-auto transition-all duration-300 transform ease-in-out ${
            isFilterOpen ? "opacity-100 translate-x-0" : "opacity-0 -translate-x-full pointer-events-none"
          }`}
          style={{
            background: "var(--color-surface)",
            border: "1.5px solid var(--color-border)",
            boxShadow: "var(--shadow-md)",
          }}
        >
          <div 
            className="flex items-center justify-between pb-3 mb-5"
            style={{ borderBottom: "1.5px solid var(--color-border)" }}
          >
            <h3 className="font-black text-xs uppercase tracking-wider flex items-center gap-2" style={{ color: "var(--color-ink)" }}>
              Filter Library
            </h3>
            <button 
              onClick={() => setIsFilterOpen(false)} 
              className="p-1 rounded-[var(--radius-md)] transition-colors cursor-pointer"
              style={{ color: "var(--color-ink-soft)" }}
            >
              <X size={16} />
            </button>
          </div>

          <div className="space-y-5">
            {/* 1. Category */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5" style={{ color: "var(--color-ink-soft)" }}>
                <Tags size={12} style={{ color: "var(--color-primary)" }} /> Category & Genre
              </label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full rounded-[var(--radius-md)] p-2.5 text-xs font-semibold focus:outline-none transition-all cursor-pointer"
                style={fieldStyle}
                onFocus={focusField}
                onBlur={blurField}
              >
                {uniqueCategories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
              </select>
            </div>

            {/* 2. Language */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5" style={{ color: "var(--color-ink-soft)" }}>
                <Languages size={12} style={{ color: "var(--color-accent-dark)" }} /> Language Option
              </label>
              <select
                value={selectedLanguage}
                onChange={(e) => setSelectedLanguage(e.target.value)}
                className="w-full rounded-[var(--radius-md)] p-2.5 text-xs font-semibold focus:outline-none transition-all cursor-pointer"
                style={fieldStyle}
                onFocus={focusField}
                onBlur={blurField}
              >
                {uniqueLanguages.map(lang => <option key={lang} value={lang}>{lang}</option>)}
              </select>
            </div>

            {/* 3. Country */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5" style={{ color: "var(--color-ink-soft)" }}>
                <Globe size={12} style={{ color: "var(--color-primary-dark)" }} /> Regional Source
              </label>
              <select
                value={selectedCountry}
                onChange={(e) => setSelectedCountry(e.target.value)}
                className="w-full rounded-[var(--radius-md)] p-2.5 text-xs font-semibold focus:outline-none transition-all cursor-pointer"
                style={fieldStyle}
                onFocus={focusField}
                onBlur={blurField}
              >
                {uniqueCountries.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            {/* 4. Year */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5" style={{ color: "var(--color-ink-soft)" }}>
                <CalendarCheck size={12} style={{ color: "var(--color-accent)" }} /> Publication Year
              </label>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="w-full rounded-[var(--radius-md)] p-2.5 text-xs font-semibold focus:outline-none transition-all cursor-pointer"
                style={fieldStyle}
                onFocus={focusField}
                onBlur={blurField}
              >
                {uniqueYears.map(yr => <option key={yr} value={yr}>{yr === 'All' ? 'All Timelines' : `Year ${yr}`}</option>)}
              </select>
            </div>
          </div>

          {/* Reset Filters Button */}
          <button
            onClick={() => {
              setSelectedCategory('All');
              setSelectedLanguage('All');
              setSelectedCountry('All');
              setSelectedYear('All');
              setSearchQuery('');
            }}
            className="w-full mt-8 py-2.5 rounded-[var(--radius-md)] text-xs font-bold transition-all text-center cursor-pointer"
            style={{
              background: "transparent",
              border: "1.5px dashed var(--color-border)",
              color: "var(--color-ink-soft)",
            }}
          >
            Reset All Configurations
          </button>
        </aside>

        {/* ─── MAIN BOOKSHELF GRID ─── */}
        <main className="flex-1 transition-all duration-300">
          
          {/* Active Filter Chips */}
          {(selectedCategory !== 'All' || selectedLanguage !== 'All' || selectedCountry !== 'All' || selectedYear !== 'All') && (
            <div 
              className="flex flex-wrap items-center gap-2 mb-6 p-2.5 rounded-[var(--radius-md)]"
              style={{ background: "var(--color-surface-raised)", border: "1.5px solid var(--color-border)" }}
            >
              <span className="text-[10px] font-bold uppercase tracking-wider px-1" style={{ color: "var(--color-ink-soft)" }}>
                Active Criteria:
              </span>
              {selectedCategory !== 'All' && <span className="px-2.5 py-1 text-xs rounded-[var(--radius-md)] font-medium" style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)", color: "var(--color-ink)" }}>{selectedCategory}</span>}
              {selectedLanguage !== 'All' && <span className="px-2.5 py-1 text-xs rounded-[var(--radius-md)] font-medium" style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)", color: "var(--color-ink)" }}>{selectedLanguage}</span>}
              {selectedCountry !== 'All' && <span className="px-2.5 py-1 text-xs rounded-[var(--radius-md)] font-medium" style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)", color: "var(--color-ink)" }}>{selectedCountry}</span>}
              {selectedYear !== 'All' && <span className="px-2.5 py-1 text-xs rounded-[var(--radius-md)] font-medium" style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)", color: "var(--color-ink)" }}>Year {selectedYear}</span>}
            </div>
          )}

          {/* Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-5 gap-y-10">
            {filteredBooks.map((book) => {
              const handle = book.username_handle ? `@${book.username_handle.replace(/^@/, '')}` : '';
              const channelHref = handle ? `/${handle}` : '#';

              return (
                <div key={book.id} className="group flex flex-col w-full select-none">
                  
                  {/* Thumbnail Card */}
                  <Link 
                    href={`/books/${book.id}`}
                    className="relative aspect-video w-full rounded-[var(--radius-lg)] mb-3 flex items-center justify-center overflow-hidden block transition-all"
                    style={{
                      background: "var(--color-surface-raised)",
                      border: "1.5px solid var(--color-border)",
                    }}
                  >
                    <button 
                      type="button" 
                      className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 p-1.5 rounded-full shadow transition-all z-20 cursor-pointer"
                      style={{ background: "var(--color-surface)", color: "var(--color-ink)" }}
                    >
                      <Bookmark size={14} />
                    </button>

                    <img 
                      src={`/uploads/books-cover/${book.id}.jpg?v=${cacheBuster}`}
                      alt={book.title}
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = 'none';
                      }}
                      className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 z-10"
                    />

                    <div 
                      className="w-14 h-20 shadow-xl rounded-sm transform group-hover:scale-110 transition-transform duration-300 flex flex-col items-center justify-between p-1.5 relative z-0"
                      style={{ background: "var(--color-surface)" }}
                    >
                      <div className="w-full flex flex-col gap-0.5">
                        <div className="w-full h-0.5" style={{ background: "var(--color-border)" }}></div>
                        <div className="w-4/5 h-0.5" style={{ background: "var(--color-border)" }}></div>
                      </div>
                      <p className="text-[7px] font-extrabold text-center leading-tight line-clamp-2 px-0.5" style={{ color: "var(--color-ink)" }}>
                        {book.title}
                      </p>
                      <div className="w-4 h-0.5" style={{ background: "var(--color-border)" }}></div>
                    </div>

                    {book.year && (
                      <span 
                        className="absolute bottom-2 right-2 font-bold text-[10px] px-1.5 py-0.5 rounded-[var(--radius-md)] backdrop-blur-sm tracking-wide z-20"
                        style={{ background: "rgba(0,0,0,0.75)", color: "#FFFFFF" }}
                      >
                        {book.year}
                      </span>
                    )}
                  </Link>

                  {/* Metadata Row */}
                  <div className="flex gap-x-3 px-0.5">
                    
                    {/* Author Avatar */}
                    <Link 
                      href={channelHref}  
                      className="w-9 h-9 rounded-full shrink-0 flex items-center justify-center font-bold text-xs uppercase hover:opacity-80 transition-opacity"
                      style={{
                        background: "var(--color-primary-tint)",
                        color: "var(--color-primary-dark)",
                        border: "1px solid var(--color-border)",
                      }}
                    >
                      {(book.author || 'BK').substring(0, 2)}
                    </Link>

                    {/* Details */}
                    <div className="flex-1 min-w-0">
                      <Link href={`/books/${book.id}`}>
                        <h3 
                          className="font-bold text-sm leading-snug line-clamp-2 mb-0.5 transition-colors"
                          style={{ color: "var(--color-ink)" }}
                        >
                          {book.title}
                        </h3>
                      </Link>
                      
                      <div className="text-xs font-medium space-y-0.5" style={{ color: "var(--color-ink-soft)" }}>
                        <Link 
                          href={channelHref} 
                          className="hover:underline truncate block"
                        >
                          {book.author}
                        </Link>
                        
                        <div className="flex items-center flex-wrap gap-x-1 text-[11px] font-bold">
                          <span>{book.category || book.genre || 'Archive'}</span>
                          {book.rating && (
                            <>
                              <span>•</span>
                              <div className="flex items-center gap-0.5">
                                <Star size={10} className="fill-amber-400 text-amber-400" />
                                <span>{book.rating}</span>
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                  </div>

                </div>
              );
            })}

            {/* Empty State */}
            {filteredBooks.length === 0 && (
              <div 
                className="col-span-full text-center py-24 text-sm font-medium italic rounded-[var(--radius-lg)] px-4"
                style={{ 
                  background: "var(--color-surface)", 
                  border: "1.5px dashed var(--color-border)",
                  color: "var(--color-ink-faint)"
                }}
              >
                No archived books match your search or filter configuration selections.
              </div>
            )}
          </div>

        </main>
      </div>
    </div>
  );
}


// "use client";

// import { useEffect, useState, use, useMemo } from "react";
// import Link from "next/link";
// import { useSearchParams } from "next/navigation"; // 🎯 Added to securely extract deep-linked parameters
// import { 
//   BookOpen, Bookmark, Layers, X, FileText, ChevronDown, ChevronRight, 
//   ZoomIn, ZoomOut, Maximize2, Type, AlignLeft, Sun, Moon, Compass, Loader2 ,Settings, Check
// } from "lucide-react";

// interface PageProps {
//   params: Promise<{ id: string }>;
// }

// // 📖 Helper 1: Slices a flat list of headings into distinct pages by word count
// const paginateHeadings = (headings: any[], wordsPerPage: number = 200) => {
//   const pages: { pageIndex: number; headings: any[] }[] = [];
//   let currentPageHeadings: any[] = [];
//   let currentWordCount = 0;
//   let runningPageIndex = 0;

//   headings.forEach((hd) => {
//     // Combine all block text content under this heading to measure density
//     const headingText = hd.contents?.map((b: any) => b.content_text || "").join(" ") || "";
//     // Quick regex to count words safely strips HTML elements if present
//     const cleanText = headingText.replace(/<\/?[^>]+(>|$)/g, "");
//     const wordCount = cleanText.trim() === "" ? 0 : cleanText.trim().split(/\s+/).length;

//     if (currentWordCount + wordCount > wordsPerPage && currentPageHeadings.length > 0) {
//       // Push the active collected headings onto the current page layout
//       pages.push({ pageIndex: runningPageIndex, headings: currentPageHeadings });
//       runningPageIndex++;
//       currentPageHeadings = [hd];
//       currentWordCount = wordCount;
//     } else {
//       currentPageHeadings.push(hd);
//       currentWordCount += wordCount;
//     }
//   });

//   // Pick up any trailing content items left behind
//   if (currentPageHeadings.length > 0) {
//     pages.push({ pageIndex: runningPageIndex, headings: currentPageHeadings });
//   }

//   return pages.length === 0 ? [{ pageIndex: 0, headings: [] }] : pages;
// };

// const countWordsFromHtml = (html: string = ""): number => {
//   const cleanText = html.replace(/<\/?[^>]+(>|$)/g, " ").replace(/&nbsp;/g, " ").trim();
//   if (!cleanText) return 0;
//   return cleanText.split(/\s+/).length;
// };

// const paginateBookByChapterAndWords = (chapters: any[], wordsPerPage: number = 200) => {
//   if (!Array.isArray(chapters) || chapters.length === 0) {
//     return [{ pageIndex: 0, sections: [] }];
//   }

//   const pages: { pageIndex: number; sections: any[] }[] = [];
//   let runningPageIndex = 0;

//   chapters.forEach((chapter: any) => {
//     let currentPageWords = 0;
//     let currentSectionMap = new Map<number, { heading: any; blocks: any[] }>();
//     let chapterHasAnyContent = false;

//     const flushPage = () => {
//       if (currentSectionMap.size > 0) {
//         pages.push({
//           pageIndex: runningPageIndex,
//           sections: Array.from(currentSectionMap.values()),
//         });
//         runningPageIndex++;
//         currentSectionMap = new Map();
//         currentPageWords = 0;
//       }
//     };

//     (chapter.headings || []).forEach((heading: any) => {
//       const blocks = heading.contents || [];
//       const headingWithChapter = { ...heading, parentChapterTitle: chapter.title };

//       if (blocks.length === 0) {
//         chapterHasAnyContent = true;
//         if (!currentSectionMap.has(heading.id)) {
//           currentSectionMap.set(heading.id, { heading: headingWithChapter, blocks: [] });
//         }
//         return;
//       }

//       blocks.forEach((block: any) => {
//         chapterHasAnyContent = true;
//         const blockWords = countWordsFromHtml(block.content_text || "");

//         if (currentPageWords + blockWords > wordsPerPage && currentPageWords > 0) {
//           flushPage();
//         }

//         if (!currentSectionMap.has(heading.id)) {
//           currentSectionMap.set(heading.id, { heading: headingWithChapter, blocks: [] });
//         }
//         currentSectionMap.get(heading.id)!.blocks.push(block);
//         currentPageWords += blockWords;
//       });
//     });

//     if (chapterHasAnyContent) {
//       flushPage();
//     }
//   });

//   return pages.length === 0 ? [{ pageIndex: 0, sections: [] }] : pages;
// };

// export default function BookReadingPage({ params }: PageProps) {

//   const resolvedParams = use(params);
//   const bookId = resolvedParams?.id;

//   // 🎯 Setup Next.js Query String Tracking
//   const searchParams = useSearchParams();
//   const targetHeadingId = searchParams.get("targetHeadingId") || "";

//   const [book, setBook] = useState<any>(null);
//   const [loading, setLoading] = useState(true);
//   const [selectedPin, setSelectedPin] = useState<any>(null);
//   const [imageModal, setImageModal] = useState<string | null>(null);

//   // --- CONFIGURATION / PREFERENCE CONTROLS ---
//   const [theme, setTheme] = useState<"light" | "sepia" | "dark">("light");
//   const [fontSize, setFontSize] = useState(16);
//   const [lineHeight, setLineHeight] = useState<"normal" | "relaxed" | "loose">("relaxed");
//   const [canvasMaxWidth, setCanvasMaxWidth] = useState("max-w-2xl");

//   // --- 🎯 NEW PAGINATION STATE TRACKING ---
//   const [currentPageIndex, setCurrentPageIndex] = useState<number>(0);
//   const WORDS_PER_PAGE = 200; // Set standard text content density

//   // --- RESPONSIVE SIDEBAR WIDTHS ---
//   const [sidebarWidth, setSidebarWidth] = useState(256);
//   const [referenceWidth, setReferenceWidth] = useState(320);
//   const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

//   // --- ACCORDION CONTROLS ---
//   const [expandedChapters, setExpandedChapters] = useState<{ [key: number]: boolean }>({});
//   const [expandedCategories, setExpandedCategories] = useState<{ [key: number]: boolean }>({});
//   const [expandedSources, setExpandedSources] = useState<{ [key: number]: boolean }>({});
//   const [hasAutoScrolled, setHasAutoScrolled] = useState(false);
//   const [sessionUser, setSessionUser] = useState<any>(null);
// const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
//   const [isToolkitOpen, setIsToolkitOpen] = useState(false);



// // 1. DATA LOADING PIPELINE
// useEffect(() => {
//   if (!bookId) return;

//   async function loadBookAndSessionData() {
//     try {
//       // Run both API requests concurrently to optimize speed
//       const [bookRes, sessionRes] = await Promise.all([
//         fetch(`/api/books/${bookId}`),
//         fetch("/api/me").catch(() => null) // prevent failure if unauthorized
//       ]);
// if (bookRes && bookRes.ok) {
//   const bookData = await bookRes.json();
//   setBook(bookData);
//   setHasAutoScrolled(false);
//   if (bookData.chapters) {
//     const initialState: { [key: number]: boolean } = {};
//     bookData.chapters.forEach((ch: any) => { // <-- FIXED TO bookData
//       initialState[ch.id] = true;
//     });
//     setExpandedChapters(initialState);
//   }
// }

//       if (sessionRes && sessionRes.ok) {
//         const authData = await sessionRes.json();
//         // Fallback checks matching whatever shape your /api/me endpoint returns
//         const userObj = authData.user || authData;
//         setSessionUser(userObj);
//       }
//     } catch (err) {
//       console.error("Failed to compile book or identity details:", err);
//     } finally {
//       setLoading(false);
//     }
//   }

//   loadBookAndSessionData();
// }, [bookId]);
//   // 🧮 2. MEMOIZED STRUCTURAL BOOK FLAT-MAPPER
//   // Creates a reliable sorted, sequential timeline of every single heading inside the entire book
// const flatHeadingsTimeline = useMemo(() => {
//   if (!book?.chapters) return [];
//   const flatList: any[] = [];
//   book.chapters.forEach((ch: any) => {
//     if (ch.headings) {
//       ch.headings.forEach((hd: any) => {
//         flatList.push({ ...hd, parentChapterTitle: ch.title });
//       });
//     }
//   });
//   return flatList;
// }, [book]);

// const bookPagesLayout = useMemo(() => {
//   return paginateBookByChapterAndWords(book?.chapters || [], WORDS_PER_PAGE);
// }, [book]);

//   // 🎯 3. DEEP ANCHOR JUMP PIPELINE: Auto-calculates which page index holds our target reference
//   // useEffect(() => {
//   //   if (!targetHeadingId || bookPagesLayout.length === 0) return;

//   //   // Search through pages to locate the target heading ID
//   //   const destinationPage = bookPagesLayout.find(page => 
//   //     page.headings.some(hd => hd.id.toString() === targetHeadingId.toString())
//   //   );

//   //   if (destinationPage) {
//   //     setCurrentPageIndex(destinationPage.pageIndex);
      
//   //     // Allow DOM to adjust layout container spacing, then smoothly sweep down to the anchor tag
//   //     setTimeout(() => {
//   //       const element = document.getElementById(`heading-${targetHeadingId}`);
//   //       if (element) element.scrollIntoView({ behavior: "smooth", block: "start" });
//   //     }, 350);
//   //   }
//   // }, [targetHeadingId, bookPagesLayout]);

//   useEffect(() => {
//     if (!targetHeadingId || bookPagesLayout.length === 0 || hasAutoScrolled) return;

//     // Search through pages to locate the target heading ID
//     const destinationPage = bookPagesLayout.find(page =>
//       page.sections.some((sec: any) => sec.heading.id.toString() === targetHeadingId.toString())
//     );

//     if (destinationPage) {
//       setCurrentPageIndex(destinationPage.pageIndex);
//       setHasAutoScrolled(true); // 🎯 LOCK IT: Prevents the loop from happening when scrolling!
      
//       // Smoothly sweep down to the anchor tag once on load
//       setTimeout(() => {
//         const element = document.getElementById(`heading-${targetHeadingId}`);
//         if (element) element.scrollIntoView({ behavior: "smooth", block: "start" });
//       }, 350);
//     }
//   }, [targetHeadingId, bookPagesLayout, hasAutoScrolled]);

//   // 4. INTERACTIVE PIN CLICKS INTERCEPTOR
//   useEffect(() => {
//     const handleCanvasClick = (e: MouseEvent) => {
//       const target = e.target as HTMLElement;
//       const refId = target.getAttribute("data-ref-id");
      
//       if (refId && book) {
//         let foundPin = null;
//         for (const ch of book.chapters || []) {
//           for (const hd of ch.headings || []) {
//             for (const blk of hd.contents || []) {
//               const match = blk.pins?.find((p: any) => p.pin_id === refId);
//               if (match) {
//                 foundPin = match;
//                 break;
//               }
//             }
//             if (foundPin) break;
//           }
//           if (foundPin) break;
//         }
        
//         if (foundPin) {
//           setSelectedPin(foundPin);
//           const catState: { [key: number]: boolean } = {};
//           const srcState: { [key: number]: boolean } = {};
//           foundPin.pin_categories?.forEach((cat: any) => {
//             catState[cat.id] = true;
//             cat.category_sources?.forEach((src: any) => {
//               srcState[src.id] = true;
//             });
//           });
//           setExpandedCategories(catState);
//           setExpandedSources(srcState);
//         }
//       }
//     };

//     document.addEventListener("click", handleCanvasClick);
//     return () => document.removeEventListener("click", handleCanvasClick);
//   }, [book]);

// // 4. INTERACTIVE PIN CLICKS INTERCEPTOR
//   useEffect(() => {
//     const handleCanvasClick = (e: MouseEvent) => { /* ... */ };
//     document.addEventListener("click", handleCanvasClick);
//     return () => document.removeEventListener("click", handleCanvasClick);
//   }, [book]);

// // 4b. SCROLL MONITOR: Tracks scrolling inside the browser viewport safely
//   useEffect(() => {
//     const observerOptions = {
//       root: null,
//       rootMargin: "-10% 0px -70% 0px", // triggers when heading is near the upper third of screen
//       threshold: 0
//     };

//     const observerCallback = (entries: IntersectionObserverEntry[]) => {
//       entries.forEach((entry) => {
//         if (entry.isIntersecting) {
//           const headingId = entry.target.id.replace("heading-", "");
//           if (headingId && !isNaN(Number(headingId))) {
//             const newUrl = `${window.location.pathname}?targetHeadingId=${headingId}`;
//             window.history.replaceState({ path: newUrl }, "", newUrl);
//           }
//         }
//       });
//     };

//     const observer = new IntersectionObserver(observerCallback, observerOptions);

//     // 🎯 Re-query the fresh DOM elements that just rendered on this specific page
//     const articleHeadings = document.querySelectorAll('[id^="heading-"]');
//     articleHeadings.forEach((el) => observer.observe(el));

//     const mutationsObserver = new MutationObserver(() => {
//       const updatedHeadings = document.querySelectorAll('[id^="heading-"]');
//       updatedHeadings.forEach((el) => observer.observe(el));
//     });

//     const canvasRoot = document.getElementById("reading-canvas-top")?.parentElement;
//     if (canvasRoot) {
//       mutationsObserver.observe(canvasRoot, { childList: true, subtree: true });
//     }

//     return () => {
//       observer.disconnect();
//       mutationsObserver.disconnect();
//     };
//   }, [loading, currentPageIndex]); // 👈 🎯 ADDED currentPageIndex HERE!

// const isOwner = useMemo(() => {
//   if (!book || !sessionUser) return false;
  
//   // Extract user ids dynamically from any possible payload naming shape
//   const loggedInId = sessionUser.id ?? sessionUser.user_id ?? sessionUser.userId;
//   const bookOwnerId = book.user_id ?? book.userId;

//   if (loggedInId === undefined || bookOwnerId === undefined) return false;

//   // Enforce stringification to safely match number 1 against string "1"
//   return String(loggedInId).trim() === String(bookOwnerId).trim();
// }, [book, sessionUser]);

// // 🎯 REPLACE YOUR EXISTING handlePublishToggle WITH THIS:
// const handlePublishToggle = async () => {
//   if (!book || isUpdatingStatus) return;

//   const currentPublishState = book.is_published;
//   const targetState = !currentPublishState;
//   const message = `Are you sure you want to ${targetState ? "PUBLISH" : "UNPUBLISH"} this book?`;

//   if (!window.confirm(message)) return;

//   setIsUpdatingStatus(true);
//   try {
//     const response = await fetch(`/api/books/${book.id}`, {
//       method: "PATCH",
//       headers: { "Content-Type": "application/json" },
//       body: JSON.stringify({ is_published: targetState }),
//     });

//     if (response.ok) {
//       setBook((prev) => (prev ? { ...prev, is_published: targetState } : null));
//     } else {
//       // 🎯 IMPROVED: This will catch and show the actual error message or status from your API route
//       const errorText = await response.text();
//       alert(`Backend Error (${response.status}): ${errorText || "Failed to update database records."}`);
//     }
//   } catch (error) {
//     console.error("Mutation submission error:", error);
//     alert("Network error: Could not reach the server.");
//   } finally {
//     setIsUpdatingStatus(false);
//   }
// };
// // 5. SIDEBAR HEADINGS UTILITY: Clicking a sidebar link updates URL, page location, and scrolls
//   const handleSidebarHeadingNavigation = (headingId: number) => {
//     const pinpointPage = bookPagesLayout.find(page =>
//       page.sections.some((sec: any) => sec.heading.id === headingId)
//     );

//     if (pinpointPage) {
//       setCurrentPageIndex(pinpointPage.pageIndex);
//     }
    
//     // 🎯 THE FIX: Push the target heading ID into the browser address bar dynamically!
//     const newUrl = `${window.location.pathname}?targetHeadingId=${headingId}`;
//     window.history.pushState({ path: newUrl }, "", newUrl);
    
//     setTimeout(() => {
//       const element = document.getElementById(`heading-${headingId}`);
//       if (element) element.scrollIntoView({ behavior: "smooth", block: "start" });
//     }, 100);
//     setIsMobileSidebarOpen(false);
//   };

//   // 3. MOUSE DRAG MOUSE MOVE HANDLERS
//   const handleSidebarResize = (mouseDownEvent: React.MouseEvent) => {
//     mouseDownEvent.preventDefault();
//     const startX = mouseDownEvent.clientX;
//     const startWidth = sidebarWidth;

//     const doDrag = (moveEvent: MouseEvent) => {
//       const newWidth = startWidth + (moveEvent.clientX - startX);
//       if (newWidth > 180 && newWidth < 450) setSidebarWidth(newWidth);
//     };

//     const stopDrag = () => {
//       document.removeEventListener("mousemove", doDrag);
//       document.removeEventListener("mouseup", stopDrag);
//     };

//     document.addEventListener("mousemove", doDrag);
//     document.addEventListener("mouseup", stopDrag);
//   };

//   const handleReferenceResize = (mouseDownEvent: React.MouseEvent) => {
//     mouseDownEvent.preventDefault();
//     const startX = mouseDownEvent.clientX;
//     const startWidth = referenceWidth;

//     const doDrag = (moveEvent: MouseEvent) => {
//       const newWidth = startWidth - (moveEvent.clientX - startX);
//       if (newWidth > 240 && newWidth < 550) setReferenceWidth(newWidth);
//     };

//     const stopDrag = () => {
//       document.removeEventListener("mousemove", doDrag);
//       document.removeEventListener("mouseup", stopDrag);
//     };

//     document.addEventListener("mousemove", doDrag);
//     document.addEventListener("mouseup", stopDrag);
//   };

//   // --- UTILITY ACCELERATORS ---
//   const adjustFontSize = (amount: number) => setFontSize(prev => Math.max(12, Math.min(32, prev + amount)));
  
//   const cycleLineHeight = () => {
//     if (lineHeight === "normal") setLineHeight("relaxed");
//     else if (lineHeight === "relaxed") setLineHeight("loose");
//     else setLineHeight("normal");
//   };

//   const cyclePageWidth = () => {
//     if (canvasMaxWidth === "max-w-2xl") setCanvasMaxWidth("max-w-4xl");
//     else if (canvasMaxWidth === "max-w-4xl") setCanvasMaxWidth("max-w-7xl");
//     else setCanvasMaxWidth("max-w-2xl");
//   };




//   const leadingMap = { normal: "leading-normal", relaxed: "leading-relaxed", loose: "leading-loose" };

// if (loading) {
//   return (
//     <div className="h-[calc(100vh-75px)] w-full flex flex-col justify-center items-center gap-2 text-slate-400">
//       <Loader2 className="animate-spin text-blue-500" size={24} />
//       <span className="text-sm font-semibold">Verifying credentials & reading catalog layout...</span>
//     </div>
//   );
// }

// if (!book) {
//   return (
//     <div className="h-[calc(100vh-75px)] w-full flex items-center justify-center text-red-500 font-semibold">
//       Book dataset could not be tracked.
//     </div>
//   );
// }

// // PRIVACY GUARD: Only checks access parameters AFTER loading is verified as false!
// if (!book.is_published && !isOwner) {
//   return (
//     <div className="flex flex-col items-center justify-center h-[calc(100vh-75px)] bg-slate-50 text-center px-4">
//       <h1 className="text-5xl font-black text-slate-300 tracking-tight mb-2">404</h1>
//       <h3 className="text-sm font-bold text-slate-800 mb-1">Archive Entry Restricted</h3>
//       <p className="text-xs font-semibold text-slate-400 max-w-xs mb-5">
//         This resource is currently undergoing private modifications by the creator and is offline.
//       </p>
//       <Link href="/" className="px-4 py-2 text-xs font-bold bg-blue-600 text-white rounded-xl hover:bg-blue-700 shadow-sm transition-all">
//         Go Back Home
//       </Link>
//     </div>
//   );
// }

//   // Track active page viewport constraints safely
//   const totalPagesCount = bookPagesLayout.length;
//   const safePageIndex = Math.min(currentPageIndex, totalPagesCount - 1 >= 0 ? totalPagesCount - 1 : 0);
//   const activePageData = bookPagesLayout[safePageIndex];


// return (
//     // 🎯 FIX 1: Subtract the navbar height (pt-16 is 64px) so the main layout never overflows the screen height
//     <div className={`flex h-[calc(100vh-75px)] overflow-hidden select-none relative w-full ${"bg-[var(--color-paper)]"} ${"text-[var(--color-ink)]"}`}
//     >
    
    
//       {/* --- 1. LEFT SIDEBAR --- */}
//       <>
//         {isMobileSidebarOpen && (
//           <div onClick={() => setIsMobileSidebarOpen(false)} className="lg:hidden fixed inset-0 bg-black/40 backdrop-blur-sm z-40" />
//         )}
//         {/* 🎯 FIX 2: Changed top positions slightly to match our clean container wrapper boundary layout */}
//         <aside 
//           style={{ width: typeof window !== 'undefined' && window.innerWidth < 1024 ? '280px' : `${sidebarWidth}px` }} 
//           className={`border-r flex flex-col overflow-y-auto shrink-0 fixed lg:static top-0 bottom-0 left-0 z-40 lg:z-auto transition-transform lg:transition-none duration-300 ${"bg-[var(--color-surface)]"} ${"border-[var(--color-border)]"} ${
//             isMobileSidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
//           }`}
//         >
// <div className={`p-4 border-b flex items-center justify-between bg-white/50 backdrop-blur`}>
//   <h1 className="font-bold text-sm flex items-center gap-3 min-w-0 flex-1">
//     {/* 🎯 Real-time Dynamic Book Cover Thumbnail */}
//     <div className="w-8 h-10 rounded bg-slate-100 border border-slate-200/60 flex-shrink-0 overflow-hidden relative flex items-center justify-center shadow-xs">
//       <img 
//         src={`/uploads/books-cover/${book.id}.jpg`} 
//         alt="" 
//         onError={(e) => {
//           (e.target as HTMLElement).style.display = 'none';
//         }}
//         className="w-full h-full object-cover absolute inset-0"
//       />
//       {/* <BookOpen size={13} className="text-blue-500 relative z-0" /> */}
//     </div>
//     <span className="truncate flex-1">{book.title}</span>
//   </h1>
//   <button onClick={() => setIsMobileSidebarOpen(false)} className="lg:hidden text-slate-400 p-1 ml-2"><X size={18} /></button>
// </div>
//           <nav className="px-0.5 py-3 space-y-3 flex-1">
//             {book.chapters?.map((chapter: any) => {
//               const isChExpanded = !!expandedChapters[chapter.id];
//               return (
//                 <div key={chapter.id} className={`space-y-1 border rounded-lg p-1.5 shadow-sm ${"bg-[var(--color-surface-raised)]"} ${"border-[var(--color-border)]"}`}>
//                   <button
//                     onClick={() => setExpandedChapters(prev => ({ ...prev, [chapter.id]: !isChExpanded }))}
//                     className="w-full text-left text-xs font-bold uppercase tracking-wider py-1 px-2 hover:bg-black/5 rounded flex items-center justify-between transition-all"
//                   >
//                     <span className="flex items-center gap-1.5 truncate">
//                       <Layers size={13} className="text-slate-400 shrink-0" /> 
//                       <span className="truncate">{chapter.title}</span>
//                     </span>
//                     <ChevronDown size={14} className={`text-slate-400 shrink-0 transition-transform duration-200 ${isChExpanded ? "" : "-rotate-90"}`} />
//                   </button>

//                   {isChExpanded && (
//                     <div className="space-y-0.5 pl-2 pt-1 border-l ml-3 overflow-hidden border-slate-200/50">
//                       {chapter.headings?.map((heading: any) => (
//                         <button
//                           key={heading.id}
//                           onClick={() => handleSidebarHeadingNavigation(heading.heading_id ?? heading.id)}
//                           className="w-full text-left text-xs py-1.5 px-2.5 rounded text-slate-500 hover:bg-blue-500/10 hover:text-blue-600 transition-colors font-medium flex items-center gap-1.5"
//                         >
//                           <Bookmark size={11} className="text-slate-400 shrink-0" />
//                           <span className="truncate">{heading.title}</span>
//                         </button>
//                       ))}
//                     </div>
//                   )}
//                 </div>
//               );
//             })}
//           </nav>
//         </aside>
//       </>

//       {/* SIDEBAR DRAG RESIZER */}
//       <div onMouseDown={handleSidebarResize} className="hidden lg:block w-1 h-full cursor-col-resize hover:bg-blue-500/40 bg-transparent shrink-0 z-50 relative" />

//       {/* --- 2. CENTER PANEL CANVAS --- */}
//       <main 
//         id="book-text-scroll-container" 
//         className="flex-1 h-full  overflow-y-auto px-1 py-4 flex flex-col items-center"
//       >
// {/* UTILITY PREFERENCES BAR */}

// {/* --- TOOLKIT HEADER BAR --- */}
// <div
//   className={`w-full ${canvasMaxWidth} rounded-2xl border border-slate-200/70 bg-white/95 backdrop-blur-sm px-4 py-3 mb-6 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_10px_28px_-8px_rgba(15,23,42,0.10)] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 relative z-30 transition-shadow`}
// >
//   {/* Left: title + status */}
//   <div className="flex items-center justify-between sm:justify-start gap-3 min-w-0">
//     <div className="flex items-center gap-2.5 min-w-0">
//       <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-indigo-50 shrink-0">
//         <Compass size={15} className="text-indigo-500" />
//       </span>
//       <span className="text-[14.5px] font-semibold text-slate-800 truncate max-w-[180px] xs:max-w-[240px] sm:max-w-xs tracking-[-0.01em]">
//         {book.title}
//       </span>
//     </div>

//     <span
//       className={`shrink-0 inline-flex items-center gap-1.5 pl-2 pr-2.5 py-1 rounded-full text-[11px] font-semibold ring-1 ring-inset ${
//         book.is_published
//           ? "bg-emerald-50 text-emerald-700 ring-emerald-600/20"
//           : "bg-amber-50 text-amber-700 ring-amber-600/20"
//       }`}
//     >
//       <span
//         className={`w-[6px] h-[6px] rounded-full ${
//           book.is_published
//             ? "bg-emerald-500 shadow-[0_0_0_3px_rgba(16,185,129,0.25)] animate-pulse"
//             : "bg-amber-500"
//         }`}
//       />
//       {book.is_published ? "Live" : "Draft"}
//     </span>
//   </div>

//   {/* Right: publish + display */}
//   <div className="flex items-center gap-2 w-full sm:w-auto">
//     {isOwner && (
//       <button
//         onClick={handlePublishToggle}
//         disabled={isUpdatingStatus}
//         className={`flex-1 sm:flex-initial px-3.5 py-1.5 rounded-xl text-[12.5px] font-semibold transition-all duration-200 flex items-center justify-center gap-1.5 active:scale-[0.97] disabled:opacity-60 disabled:active:scale-100 ${
//           book.is_published
//             ? "bg-white text-rose-600 ring-1 ring-inset ring-rose-200 hover:bg-rose-50 hover:ring-rose-300"
//             : "text-white bg-gradient-to-b from-emerald-500 to-emerald-600 shadow-sm shadow-emerald-600/30 hover:shadow-md hover:shadow-emerald-600/40 hover:from-emerald-500 hover:to-emerald-700"
//         }`}
//       >
//         {isUpdatingStatus ? (
//           <Loader2 size={13} className="animate-spin" />
//         ) : (
//           <span className={`w-[6px] h-[6px] rounded-full ${book.is_published ? "bg-rose-500" : "bg-white"}`} />
//         )}
//         <span className="whitespace-nowrap">
//           {isUpdatingStatus ? "Saving…" : book.is_published ? "Unpublish" : "Publish live"}
//         </span>
//       </button>
//     )}

//     {/* Display settings */}
//     <div className="relative flex-1 sm:flex-initial">
//       <button
//         onClick={() => setIsToolkitOpen((prev) => !prev)}
//         className={`w-full sm:w-auto justify-center px-3.5 py-1.5 rounded-xl text-[12.5px] font-medium flex items-center gap-1.5 transition-all duration-200 ring-1 ring-inset ${
//           isToolkitOpen
//             ? "bg-slate-50 ring-slate-300 text-slate-900"
//             : "bg-white ring-slate-200 text-slate-600 hover:bg-slate-50 hover:ring-slate-300"
//         }`}
//         title="Reading settings"
//       >
//         <Settings size={14} className="text-slate-400" />
//         <span>Display</span>
//         <ChevronDown
//           size={13}
//           className={`text-slate-400 transform transition-transform duration-200 ${isToolkitOpen ? "rotate-180" : ""}`}
//         />
//       </button>

//       {isToolkitOpen && (
//         <>
//           <div className="fixed inset-0 z-40" onClick={() => setIsToolkitOpen(false)} />

//           <div className="absolute right-0 mt-2.5 w-72 rounded-2xl bg-white/95 backdrop-blur-xl ring-1 ring-slate-200/80 shadow-2xl shadow-slate-900/10 p-4 z-50 space-y-5">
//             {/* pointer */}
//             <div className="absolute -top-[5px] right-6 w-2.5 h-2.5 bg-white rotate-45 ring-1 ring-slate-200/80 rounded-[2px]" />

//             {/* Theme */}
//             <div className="space-y-2">
//               <span className="text-[10.5px] font-semibold text-slate-400 uppercase tracking-wider">Theme</span>
//               <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl">
//                 <button
//                   onClick={() => setTheme("light")}
//                   className={`py-1.5 rounded-lg text-[12px] font-medium flex items-center justify-center gap-1 transition-all duration-150 ${
//                     theme === "light"
//                       ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-200/70"
//                       : "text-slate-500 hover:text-slate-700"
//                   }`}
//                 >
//                   <Sun size={12} /> Light
//                 </button>
//                 <button
//                   onClick={() => setTheme("sepia")}
//                   className={`py-1.5 rounded-lg text-[12px] font-medium transition-all duration-150 ${
//                     theme === "sepia"
//                       ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-200/70"
//                       : "text-slate-500 hover:text-slate-700"
//                   }`}
//                 >
//                   Sepia
//                 </button>
//                 <button
//                   onClick={() => setTheme("dark")}
//                   className={`py-1.5 rounded-lg text-[12px] font-medium flex items-center justify-center gap-1 transition-all duration-150 ${
//                     theme === "dark"
//                       ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-200/70"
//                       : "text-slate-500 hover:text-slate-700"
//                   }`}
//                 >
//                   <Moon size={12} /> Dark
//                 </button>
//               </div>
//             </div>

//             {/* Font size */}
//             <div className="space-y-2">
//               <div className="flex items-center justify-between">
//                 <span className="text-[10.5px] font-semibold text-slate-400 uppercase tracking-wider">Text size</span>
//                 <span className="font-semibold text-[11px] text-slate-600 bg-slate-100 rounded-md px-1.5 py-0.5 tabular-nums">
//                   {fontSize}px
//                 </span>
//               </div>
//               <div className="flex items-center gap-2">
//                 <button
//                   onClick={() => setFontSize((s) => Math.max(12, s - 1))}
//                   className="p-1.5 rounded-lg ring-1 ring-slate-200 hover:bg-slate-50 hover:ring-slate-300 transition-all"
//                 >
//                   <ZoomOut size={13} className="text-slate-500" />
//                 </button>
//                 <input
//                   type="range"
//                   min="12"
//                   max="24"
//                   value={fontSize}
//                   onChange={(e) => setFontSize(Number(e.target.value))}
//                   className="w-full accent-indigo-600 h-1.5 bg-slate-200 rounded-full cursor-pointer"
//                 />
//                 <button
//                   onClick={() => setFontSize((s) => Math.min(24, s + 1))}
//                   className="p-1.5 rounded-lg ring-1 ring-slate-200 hover:bg-slate-50 hover:ring-slate-300 transition-all"
//                 >
//                   <ZoomIn size={13} className="text-slate-500" />
//                 </button>
//               </div>
//             </div>

//             {/* Line height */}
//             <div className="space-y-2">
//               <span className="text-[10.5px] font-semibold text-slate-400 uppercase tracking-wider">Line spacing</span>
//               <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl">
//                 {(["normal", "relaxed", "loose"]).map((lh) => (
//                   <button
//                     key={lh}
//                     onClick={() => setLineHeight(lh)}
//                     className={`py-1.5 capitalize rounded-lg text-[12px] font-medium transition-all duration-150 ${
//                       lineHeight === lh
//                         ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-200/70"
//                         : "text-slate-500 hover:text-slate-700"
//                     }`}
//                   >
//                     {lh}
//                   </button>
//                 ))}
//               </div>
//             </div>

//             {/* Canvas width */}
//             <div className="space-y-2">
//               <span className="text-[10.5px] font-semibold text-slate-400 uppercase tracking-wider">Canvas width</span>
//               <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl">
//                 {[
//                   { label: "Narrow", val: "max-w-xl" },
//                   { label: "Default", val: "max-w-2xl" },
//                   { label: "Wide", val: "max-w-4xl" },
//                 ].map((w) => (
//                   <button
//                     key={w.val}
//                     onClick={() => setCanvasMaxWidth(w.val)}
//                     className={`py-1.5 rounded-lg text-[12px] font-medium transition-all duration-150 ${
//                       canvasMaxWidth === w.val
//                         ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-200/70"
//                         : "text-slate-500 hover:text-slate-700"
//                     }`}
//                   >
//                     {w.label}
//                   </button>
//                 ))}
//               </div>
//             </div>
//           </div>
//         </>
//       )}
//     </div>
//   </div>
// </div>

//         {/* Dynamic Canvas Container */}
//         <div className={`${canvasMaxWidth} w-full min-w-0 border shadow-sm rounded-xl p-4 sm:p-8 space-y-2 h-fit transition-all duration-300 ${"bg-[var(--color-surface-raised)]"} ${"border-[var(--color-border)]"}`}>
          
         
//          {/* 📖 RENDER ACTIVE SPLIT CHUNK EXCLUSIVELY */}
//           {activePageData?.sections.map(({ heading, blocks }: any) => (
//             <article key={heading.id} id={`heading-${heading.id}`} className="space-y-1 scroll-mt-24 w-full min-w-0 animate-in fade-in duration-200">
//               <header className={`border-b pb-1 ${"border-[var(--color-border)]"}`}>
//                 {/* <div className="text-[10px] font-bold uppercase tracking-widest text-blue-500/80 mb-1">
//                   {heading.parentChapterTitle}
//                 </div> */}
//                 <h3 dir="auto" className={`text-md sm:text-md font-extrabold tracking-tight flex items-center gap-2 ${"text-[var(--color-heading)]"}`}>
//                   <span className="w-1.5 h-5 bg-blue-600 rounded-full shrink-0"></span>
//                   {heading.title}
//                 </h3>
//               </header>

//               <div
//                 style={{ fontSize: `${fontSize}px` }}
//                 className={`space-y-4 select-text font-normal transition-all duration-150 break-words whitespace-normal text-left w-full overflow-hidden ${leadingMap[lineHeight]}`}
//               >
//                 {blocks?.map((block: any) => (
//                   <div
//                     key={block.id}
//                     className="public-reading-canvas-block clear-both break-words whitespace-normal"
//                     dangerouslySetInnerHTML={{ __html: block.content_text }}
//                   />
//                 ))}
//               </div>
//             </article>
//           ))}

          
// {/* 🧭 PREMIUM NAVIGATION CONTROL BAR */}
// {totalPagesCount > 1 && (
//   <div className={`mt-12 flex items-center justify-between border-t pt-6 ${"border-[var(--color-border)]"}`}>
//     <span className="text-xs font-semibold text-slate-400">
//       Page <strong className={`${"text-[var(--color-heading)]"}`}>{safePageIndex + 1}</strong> of {totalPagesCount}
//     </span>
    
//     <div className="flex items-center gap-2">
//       {/* Previous Page Button */}
//       <button
//         type="button"
//         disabled={safePageIndex === 0}
//         onClick={() => {
//           const newIndex = Math.max(0, safePageIndex - 1);
//           setCurrentPageIndex(newIndex);
//           setHasAutoScrolled(true);
          
//           const firstHeading = bookPagesLayout[newIndex]?.sections[0]?.heading;
//           if (firstHeading) {
//             const newUrl = `${window.location.pathname}?targetHeadingId=${firstHeading.id}`;
//             window.history.replaceState({ path: newUrl }, "", newUrl);
//           }
          
//           // 🎯 FIX: Wrapped in setTimeout so it waits for React to fully finish updating the DOM layout
//           setTimeout(() => {
//             const scrollContainer = document.getElementById("book-text-scroll-container");
//             if (scrollContainer) {
//               scrollContainer.scrollTo({ top: 0, behavior: "smooth" });
//             }
//           }, 0);
//         }}
//         className="px-3.5 py-1.5 text-xs font-bold bg-black/5 border rounded-lg hover:bg-black/10 disabled:opacity-30 transition-all"
//       >
//         ← Previous
//       </button>

//       {/* Next Page Button */}
//       <button
//         type="button"
//         disabled={safePageIndex === totalPagesCount - 1}
//         onClick={() => {
//           const newIndex = Math.min(totalPagesCount - 1, safePageIndex + 1);
//           setCurrentPageIndex(newIndex);
//           setHasAutoScrolled(true);
          
//           const firstHeading = bookPagesLayout[newIndex]?.sections[0]?.heading;
//           if (firstHeading) {
//             const newUrl = `${window.location.pathname}?targetHeadingId=${firstHeading.id}`;
//             window.history.replaceState({ path: newUrl }, "", newUrl);
//           }
          
//           // 🎯 FIX: Wrapped in setTimeout so it waits for React to fully finish updating the DOM layout
//           setTimeout(() => {
//             const scrollContainer = document.getElementById("book-text-scroll-container");
//             if (scrollContainer) {
//               scrollContainer.scrollTo({ top: 0, behavior: "smooth" });
//             }
//           }, 0);
//         }}
//         className="px-4 py-1.5 text-xs font-bold bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-30 transition-all"
//       >
//         Next →
//       </button>
//     </div>
//   </div>
// )}
//         </div>
//       </main>

//       {/* REFERENCE DRAG RESIZER */}
//       {selectedPin && <div onMouseDown={handleReferenceResize} className="hidden lg:block w-1 h-full cursor-col-resize hover:bg-blue-500/40 bg-transparent shrink-0 z-50 relative" />}

//       {/* --- 3. RIGHT PANEL REFERENCE DECK --- */}
//       <>
//         {selectedPin && (
//           <div onClick={() => setSelectedPin(null)} className="lg:hidden fixed inset-0 bg-black/40 backdrop-blur-sm z-40" />
//         )}
//         <aside
//           style={{ width: typeof window !== 'undefined' && window.innerWidth < 1024 ? '100%' : selectedPin ? `${referenceWidth}px` : "0px" }}
//           className={`flex flex-col overflow-hidden shrink-0 border-l fixed lg:static bottom-0 left-0 right-0 lg:top-0 z-50 lg:z-auto max-h-[75vh] lg:max-h-full rounded-t-3xl lg:rounded-none shadow-2xl lg:shadow-none transition-transform lg:transition-none duration-300 ${"bg-[var(--color-surface)]"} ${"border-[var(--color-border)]"} ${
//             selectedPin ? "translate-y-0" : "translate-y-full lg:translate-y-0"
//           }`}
//         >
//           {selectedPin && (
//             <div className={`flex flex-col h-full w-full overflow-hidden ${"bg-[var(--color-surface-raised)]"}`}>
//               <div className={`p-4 border-b flex items-center justify-between sticky top-0 z-10 ${"bg-[var(--color-surface)]"} ${"border-[var(--color-border)]"}`}>
//                 <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 truncate">
//                   <FileText size={14} className="text-blue-600 shrink-0" /> 
//                   <span className="truncate">Reference Deck</span>
//                 </span>
//                 <button onClick={() => setSelectedPin(null)} className="text-slate-400 hover:text-slate-600 transition-colors p-1.5 rounded-full hover:bg-black/5"><X size={18} /></button>
//               </div>

//               <div className="p-4 overflow-y-auto space-y-3 flex-1 pb-10 lg:pb-4 bg-black/[0.01]">
//                 {selectedPin.pin_categories?.map((cat: any) => {
//                   const isCatExpanded = !!expandedCategories[cat.id];
//                   return (
//                     <div key={cat.id} className={`border rounded-xl shadow-sm overflow-hidden ${"bg-[var(--color-card)] border-[var(--color-border-strong)]"}`}>
//                       <button
//                         onClick={() => setExpandedCategories(prev => ({ ...prev, [cat.id]: !isCatExpanded }))}
//                         className={`w-full flex items-center justify-between p-3 text-left font-bold text-xs border-b border-black/5 uppercase tracking-wide ${"bg-[var(--color-surface)]"}`}
//                       >
//                         <span className="truncate pr-2">{cat.title}</span>
//                         <ChevronDown size={14} className={`text-slate-400 shrink-0 transition-transform ${isCatExpanded ? "" : "-rotate-90"}`} />
//                       </button>
                      
//                       {isCatExpanded && (
//                         <div className="p-2 space-y-2">
//                           {cat.category_sources?.map((src: any) => {
//                             const isSrcExpanded = !!expandedSources[src.id];
//                             return (
//                               <div key={src.id} className="border rounded-lg overflow-hidden bg-black/[0.02] border-black/5">
//                                 <button
//                                   onClick={() => setExpandedSources(prev => ({ ...prev, [src.id]: !isSrcExpanded }))}
//                                   className="w-full flex items-center justify-between py-2 px-3 text-left text-xs font-semibold text-slate-500 hover:bg-black/5 transition-colors"
//                                 >
//                                   <span className="truncate pr-2">{src.title}</span>
//                                   <ChevronDown size={12} className={`text-slate-400 shrink-0 transition-transform ${isSrcExpanded ? "" : "-rotate-90"}`} />
//                                 </button>

//                                 {isSrcExpanded && src.source_citations?.[0] && (
//                                   <div className={`p-2.5 border-t border-black/5 space-y-3 text-[13px] select-text ${"bg-[var(--color-surface-raised)]"}`}>
//                                     <p className="text-xs italic leading-normal bg-black/[0.02] p-2 rounded border border-black/5 shadow-inner">
//                                       "{src.source_citations[0].title}"
//                                     </p>
                                    
//                                     {src.source_citations[0].image_paths?.length > 0 && (
//                                       <div className="grid grid-cols-2 gap-1.5 pt-1">
//                                         {src.source_citations[0].image_paths.map((img: string, idx: number) => (
//                                           // eslint-disable-next-line @next/next/no-img-element
//                                           <img 
//                                             key={idx} 
//                                             src={img} 
//                                             alt="Evidence Resource" 
//                                             className="rounded border object-cover w-full h-20 hover:scale-105 transition-transform cursor-zoom-in border-black/10"
//                                             onClick={() => setImageModal(img)}
//                                           />
//                                         ))}
//                                       </div>
//                                     )}

//                                     {src.source_citations[0].links && src.source_citations[0].links.length > 0 && (
//                                       <div className="space-y-1 pt-1 border-t border-slate-100/70">
//                                         <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wide">
//                                           Verified Verification Links
//                                         </span>
//                                         <div className="flex flex-col gap-1">
//                                           {src.source_citations[0].links.map((lnk: string, idx: number) => (
//                                             <a
//                                               key={idx}
//                                               href={lnk}
//                                               target="_blank"
//                                               rel="nofollow noopener noreferrer" 
//                                               className="flex items-center justify-between text-xs text-blue-600 bg-blue-50/40 hover:bg-blue-50 hover:text-blue-700 font-medium px-2.5 py-2 rounded-lg border border-blue-100/50 transition-all group/link"
//                                             >
//                                               <span className="truncate max-w-[220px]" title={lnk}>
//                                                 {lnk.replace(/^https?:\/\/(www\.)?/, '')}
//                                               </span>
//                                               <span className="text-[10px] text-blue-400 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5 transition-transform">
//                                                 ↗
//                                               </span>
//                                             </a>
//                                           ))}
//                                         </div>
//                                       </div>
//                                     )}
//                                   </div>
//                                 )}
//                               </div>
//                             );
//                           })}
//                         </div>
//                       )}
//                     </div>
//                   );
//                 })}
//               </div>
//             </div>
//           )}
//         </aside>
//       </>

//       {/* --- LIGHTBOX MODAL --- */}
//       {imageModal && (
//         <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4" onClick={() => setImageModal(null)}>
//           <button className="absolute top-6 right-6 text-white/70 hover:text-white bg-white/10 p-2.5 rounded-full backdrop-blur-sm transition-colors"><X size={20} /></button>
//           {/* eslint-disable-next-line @next/next/no-img-element */}
//           <img src={imageModal} alt="Expanded reference overview" className="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl animate-in zoom-in-95 duration-200" />
//         </div>
//       )}

//       {/* MOBILE TRIGGER BUTTON */}
//       <button 
//         onClick={() => setIsMobileSidebarOpen(true)}
//         className="lg:hidden fixed bottom-6 left-6 z-40 bg-blue-600 text-white p-3.5 rounded-full shadow-2xl hover:bg-blue-700 transition-all active:scale-95"
//       >
//         <Layers size={20} />
//       </button>

//     </div>
//   );

// }

// --------------------------------------------------------
