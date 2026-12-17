


"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams, notFound } from "next/navigation";
import { Plus, BookOpen, Hash, Edit3, Trash2, Library, RefreshCw, X , RotateCcw} from "lucide-react";

type BookOption = { book_id: number; title: string };
type Chapter = {
  id: number;
  book_id: number;
  title: string;
  sort_order: number;
  status?: string | null;
};


function ChaptersContent() 
{
  const router = useRouter();
  const searchParams = useSearchParams();
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [books, setBooks] = useState<BookOption[]>([]);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [deletedChapters, setDeletedChapters] = useState<Chapter[]>([]);
  const [showRecycleBin, setShowRecycleBin] = useState(false);
  const [restoringChapterId, setRestoringChapterId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [chaptersLoading, setChaptersLoading] = useState(false);
  const [editingChapterId, setEditingChapterId] = useState<number | null>(null);
  const [activeUserId, setActiveUserId] = useState<number | null>(null);
  const [isNotFound, setIsNotFound] = useState(false);
  const [status, setStatus] = useState<"A" | "P">("A");
  const [editingSortOrder, setEditingSortOrder] = useState<number | null>(null);
const [formData, setFormData] = useState({
    book_id: "",
    title: "",
  });

const queryBookId = searchParams.get("bookId") || "";

if (isNotFound) {
    notFound();
  }

  // Check login first
  useEffect(() => {
    fetch("/api/me")
      .then((res) => {
        if (!res.ok) throw new Error("Not logged in");
        return res.json();
      })
      .then((data) => {
        if (data.user) setActiveUserId(data.user.userId);
      })
      .then(() => setCheckingAuth(false))
      .catch(() => router.push("/login"));
  }, [router]);



 
useEffect(() => {
  if (checkingAuth || !activeUserId) return;
  
  if (searchParams.toString().length > 0) {
    // Get an array of all parameter keys currently in the URL bar
    const currentKeys = Array.from(searchParams.keys());
    
    // Define the ONLY allowed keys for this page
    const allowedKeys = ["bookId"];
    
    // Check if there is any key in the URL that is NOT allowed
    const hasInvalidKey = currentKeys.some(key => !allowedKeys.includes(key));

    if (hasInvalidKey) {
      // Instantly wipe the broken URL and replace it with a clean base route
      router.replace("/workspace/chapters");
      return;
    }
  }

  fetch(`/api/workspace/chapters?userId=${activeUserId}`)
    .then((res) => res.json())
    .then(async (data) => {
      const booksArray = Array.isArray(data) ? data : [];
      setBooks(booksArray);
      
      if (queryBookId) {
        const isOwnedByMe = booksArray.some(b => b.book_id.toString() === queryBookId);
        
        if (isOwnedByMe) {
          setFormData((prev) => ({
            ...prev,
            book_id: queryBookId,
           
          }));

          // 🚀 FIX: Fetch chapters directly here instead of calling fetchChapters!
          setChaptersLoading(true);
          try {
            const res = await fetch(`/api/workspace/chapters?bookId=${queryBookId}&userId=${activeUserId}`);
            if (res.status === 403) setIsNotFound(true);
            if (res.ok) {
              const chapData = await res.json();
              setChapters(Array.isArray(chapData) ? chapData : []);
            }
          } catch (err) {
            console.error("Error inline fetching chapters:", err);
          } finally {
            setChaptersLoading(false);
          }

        } else {
          setIsNotFound(true);
        }
      }
    })
    .catch((err) => console.error("Error fetching books:", err));
// removed fetchChapters from here to completely delete the orange error line!
}, [checkingAuth, activeUserId, queryBookId, router]);
 






  const fetchChapters = (bookId: string) => {
    // 🎯 FIX 4: Secure against missing user context sessions
    if (!bookId || !activeUserId) {
      setChapters([]);
      return;
    }
    setChaptersLoading(true);
    // 🎯 FIX 5: Append the required userId parameter so route.ts doesn't return a 400 or 403 error
    fetch(`/api/workspace/chapters?bookId=${bookId}&userId=${activeUserId}`)
      .then((res) => {
        if (res.status === 403) {
          // alert("Security Error: Access Denied.");
          // router.push("/workspace/books");
          // throw new Error("Access Denied");
          setIsNotFound(true);
        }
        if (!res.ok) throw new Error("Failed to load chapters");
        return res.json();
      })
      .then((data) => setChapters(Array.isArray(data) ? data : []))
      .catch((err) => console.error("Error fetching chapters:", err))
      .finally(() => setChaptersLoading(false));
  };
  const fetchDeletedChapters = (bookId: string) => {
    if (!bookId || !activeUserId) {
      setDeletedChapters([]);
      return;
    }
    fetch(`/api/workspace/chapters?bookId=${bookId}&userId=${activeUserId}&deleted=true`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => setDeletedChapters(Array.isArray(data) ? data : []))
      .catch((err) => console.error("Error fetching deleted chapters:", err));
  };

  useEffect(() => {
    if (!formData.book_id) return;
    const timer = setTimeout(() => {
      fetchChapters(formData.book_id);
      fetchDeletedChapters(formData.book_id);
    }, 0);
    return () => clearTimeout(timer);
 }, [formData.book_id]);

const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.book_id || !formData.title.trim()) return;
    setLoading(true);

    try {
      if (editingChapterId) {
        const response = await fetch("/api/workspace/chapters", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
          id: editingChapterId,
       title: formData.title.trim(),
       ...(editingSortOrder != null ? { sort_order: editingSortOrder } : {}),
       status,
       }),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || "Failed to update chapter");
        }

        const updatedChapter = await response.json();
        setChapters((prev) =>
          prev.map((c) => (c.id === editingChapterId ? updatedChapter : c))
        );
        setEditingChapterId(null);
        setEditingSortOrder(null);
        setStatus("A");
        setFormData({ ...formData, title: "" });
        alert("Chapter updated successfully!");
      } else {
        // Create new chapter (sort_order is calculated automatically on the server)
        const response = await fetch("/api/workspace/chapters", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            book_id: formData.book_id,
            title: formData.title.trim(),
            status,
          }),
        });

        if (response.ok) {
          const newChapter = await response.json();
          setChapters((prev) => [...prev, newChapter]);
          setEditingChapterId(newChapter.id);
          setEditingSortOrder(newChapter.sort_order);
          alert("Chapter saved successfully! You can now add Headings.");
          fetchChapters(formData.book_id);
        } else {
          const errorData = await response.json();
          alert(errorData.error || "Error adding chapter");
        }
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "An error occurred";
      console.error("Request failed:", err);
      alert(message);
    } finally {
      setLoading(false);
    }
  };

  const handleEditClick = (chapter: Chapter) => {
    setEditingChapterId(chapter.id);
    setStatus(chapter.status === "P" ? "P" : "A");
    setFormData({
      book_id: chapter.book_id.toString(),
      title: chapter.title,
          });
  };

  const handleCancelEdit = () => {
    setEditingChapterId(null);
    setEditingSortOrder(null);
    setStatus("A");
    setFormData({ ...formData, title: "" });
  };

  const handleDelete = async () => {
    if (!editingChapterId) return;
    if (!confirm("Move this chapter to deleted items? You can restore it later.")) return;

    setDeleting(true);
    try {
      const res = await fetch(`/api/workspace/chapters?id=${editingChapterId}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Failed to delete chapter");
      }

      const currentBookId = formData.book_id;
      setChapters((prev) => prev.filter((c) => c.id !== editingChapterId));
      setEditingChapterId(null);
      setEditingSortOrder(null);
      setStatus("A");
      setFormData({ ...formData, title: "" });
      if (currentBookId) fetchDeletedChapters(currentBookId);
      alert("Chapter moved to deleted items!");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to delete chapter";
      alert(message);
    } finally {
      setDeleting(false);
    }
  };

  const handleRestore = async (chapterId: number) => {
    setRestoringChapterId(chapterId);
    try {
      const res = await fetch("/api/workspace/chapters", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: chapterId }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to restore chapter");
      }

      setDeletedChapters((prev) => prev.filter((c) => c.id !== chapterId));
      if (formData.book_id) fetchChapters(formData.book_id);
      alert(`"${data.title}" restored!`);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to restore chapter";
      alert(message);
    } finally {
      setRestoringChapterId(null);
    }
  };

  const selectedBook = books.find((b) => b.book_id.toString() === formData.book_id);
  const isEditing = editingChapterId !== null;

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <p className="text-sm text-slate-400">Checking login...</p>
      </div>
    );
  }

// --- ADD THIS BLOCK RIGHT BEFORE "return (" ---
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
  // ----------------------------------------------

return (
    <div
      className="min-h-[calc(100vh-74px)] p-4 md:p-6 transition-colors duration-200"
      style={{ background: "var(--color-paper)" }}
    >
      <div className="max-w-5xl mx-auto">

        {/* Page Header */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <div
                className="w-10 h-10 rounded-[var(--radius-md)] flex items-center justify-center transition-colors"
                style={{
                  background: "var(--color-primary-tint)",
                  color: "var(--color-primary-dark)",
                }}
              >
                <Library size={20} />
              </div>
              <h1
                className="text-2xl font-black tracking-tight"
                style={{ color: "var(--color-ink)" }}
              >
                Chapters
              </h1>
            </div>
            <p
              className="text-sm ml-13 font-medium"
              style={{ color: "var(--color-ink-soft)" }}
            >
              Add and organize chapters for your books
            </p>
          </div>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">

          {/* LEFT: Chapter List */}
          <aside
            className="lg:col-span-3 rounded-[var(--radius-lg)] overflow-hidden transition-all"
            style={{
              background: "var(--color-surface)",
              border: "1.5px solid var(--color-border)",
              boxShadow: "var(--shadow-md)",
            }}
          >
            <div
              className="px-5 py-4 flex items-center justify-between"
              style={{ borderBottom: "1.5px solid var(--color-border)" }}
            >
              <div className="flex items-center gap-2 min-w-0">
                <BookOpen size={16} style={{ color: "var(--color-accent)" }} className="shrink-0" />
                <span className="text-sm font-bold truncate" style={{ color: "var(--color-ink)" }}>
                  {selectedBook
                    ? showRecycleBin
                      ? `${selectedBook.title} · Recycle Bin`
                      : selectedBook.title
                    : "Select a book"}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {formData.book_id && (
                  <span
                    className="text-xs font-bold rounded-[var(--radius-pill)] px-3 py-1"
                    style={{
                      background: "var(--color-surface-raised)",
                      color: "var(--color-ink-soft)",
                      border: "1px solid var(--color-border)",
                    }}
                  >
                    {showRecycleBin
                      ? `${deletedChapters.length} deleted`
                      : `${chapters.length} ${chapters.length === 1 ? "chapter" : "chapters"}`}
                  </span>
                )}

                {formData.book_id && (
                  <button
                    type="button"
                    onClick={() => {
                      const next = !showRecycleBin;
                      setShowRecycleBin(next);
                      if (next) fetchDeletedChapters(formData.book_id);
                    }}
                    title={showRecycleBin ? "Back to active chapters" : "Open Recycle Bin"}
                    aria-label={showRecycleBin ? "Back to active chapters" : "Open Recycle Bin"}
                    className="w-8 h-8 rounded-[var(--radius-md)] flex items-center justify-center transition-all cursor-pointer relative"
                    style={{
                      background: showRecycleBin ? "var(--color-primary-tint)" : "var(--color-surface-raised)",
                      border: `1.5px solid ${showRecycleBin ? "var(--color-primary)" : "var(--color-border)"}`,
                      color: showRecycleBin ? "var(--color-primary-dark)" : "var(--color-ink-soft)",
                    }}
                  >
                    <Trash2 size={14} />
                    {!showRecycleBin && deletedChapters.length > 0 && (
                      <span
                        className="w-2 h-2 rounded-full absolute -top-0.5 -right-0.5"
                        style={{ background: "#DC2626" }}
                      />
                    )}
                  </button>
                )}
              </div>
            </div>

            <div className="max-h-[440px] overflow-y-auto">
              {!formData.book_id ? (
                <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
                  <div
                    className="w-14 h-14 rounded-[var(--radius-lg)] flex items-center justify-center mb-3"
                    style={{ background: "var(--color-surface-raised)" }}
                  >
                    <BookOpen size={24} style={{ color: "var(--color-ink-faint)" }} />
                  </div>
                  <p className="text-sm font-semibold mb-1" style={{ color: "var(--color-ink-soft)" }}>
                    No book selected
                  </p>
                  <p className="text-xs font-medium" style={{ color: "var(--color-ink-faint)" }}>
                    Choose a book on the right to see its chapters
                  </p>
                </div>
              ) : showRecycleBin ? (
                deletedChapters.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
                    <div
                      className="w-14 h-14 rounded-[var(--radius-lg)] flex items-center justify-center mb-3"
                      style={{ background: "var(--color-surface-raised)" }}
                    >
                      <Trash2 size={24} style={{ color: "var(--color-ink-faint)" }} />
                    </div>
                    <p className="text-sm font-semibold mb-1" style={{ color: "var(--color-ink-soft)" }}>
                      Recycle Bin is empty
                    </p>
                    <p className="text-xs font-medium" style={{ color: "var(--color-ink-faint)" }}>
                      Deleted chapters for this book appear here for one-click restore
                    </p>
                  </div>
                ) : (
                  deletedChapters.map((chapter) => {
                    const isRestoring = restoringChapterId === chapter.id;
                    return (
                      <div
                        key={chapter.id}
                        className="flex items-center gap-4 px-5 py-3.5 transition-colors"
                        style={{ borderBottom: "1px solid var(--color-border)" }}
                      >
                        <div
                          className="w-8 h-8 rounded-[var(--radius-md)] flex items-center justify-center text-xs font-bold shrink-0"
                          style={{
                            background: "var(--color-surface-raised)",
                            color: "var(--color-ink-faint)",
                            border: "1px solid var(--color-border)",
                          }}
                        >
                          {String(chapter.sort_order).padStart(2, "0")}
                        </div>

                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold truncate" style={{ color: "var(--color-ink)" }}>
                            {chapter.title}
                          </p>
                          <p
                            className="text-xs font-medium mt-0.5"
                            style={{ color: "var(--color-ink-faint)" }}
                          >
                            Chapter {chapter.sort_order}
                          </p>
                        </div>

                        <button
                          type="button"
                          disabled={isRestoring}
                          onClick={() => handleRestore(chapter.id)}
                          className="px-3 py-1.5 rounded-[var(--radius-md)] text-xs font-bold flex items-center gap-1.5 shrink-0 transition-all cursor-pointer disabled:opacity-50"
                          style={{
                            background: "var(--color-primary-tint)",
                            color: "var(--color-primary-dark)",
                            border: "1.5px solid var(--color-border)",
                          }}
                        >
                          <RotateCcw size={13} />
                          {isRestoring ? "Restoring..." : "Restore"}
                        </button>
                      </div>
                    );
                  })
                )
              ) : chaptersLoading ? (
                <div
                  className="py-16 text-center text-sm font-medium"
                  style={{ color: "var(--color-ink-faint)" }}
                >
                  Loading chapters...
                </div>
              ) : chapters.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
                  <div
                    className="w-14 h-14 rounded-[var(--radius-lg)] flex items-center justify-center mb-3"
                    style={{ background: "var(--color-surface-raised)" }}
                  >
                    <Hash size={24} style={{ color: "var(--color-ink-faint)" }} />
                  </div>
                  <p className="text-sm font-semibold mb-1" style={{ color: "var(--color-ink-soft)" }}>
                    No chapters yet
                  </p>
                  <p className="text-xs font-medium" style={{ color: "var(--color-ink-faint)" }}>
                    Add the first chapter using the form →
                  </p>
                </div>
              ) : (
                chapters.map((chapter) => {
                  const isCurrent = editingChapterId === chapter.id;
                  return (
                    <div
                      key={chapter.id}
                      className="flex items-center gap-4 px-5 py-3.5 group transition-colors"
                      style={{
                        background: isCurrent ? "var(--color-primary-tint)" : "transparent",
                        borderBottom: "1px solid var(--color-border)",
                      }}
                    >
                      <div
                        className="w-8 h-8 rounded-[var(--radius-md)] flex items-center justify-center text-xs font-bold shrink-0 transition-colors shadow-sm"
                        style={{
                          background: isCurrent ? "var(--color-primary-dark)" : "var(--color-surface-raised)",
                          color: isCurrent ? "#FFFFFF" : "var(--color-ink-soft)",
                          border: "1px solid var(--color-border)",
                        }}
                      >
                        {String(chapter.sort_order).padStart(2, "0")}
                      </div>

                      <div className="flex-1 min-w-0">
                        <p
                          className="text-sm font-bold truncate"
                          style={{
                            color: isCurrent ? "var(--color-accent-dark)" : "var(--color-ink)",
                          }}
                        >
                          {chapter.title}
                        </p>
                        <p
                          className="text-xs font-medium mt-0.5"
                          style={{ color: "var(--color-ink-faint)" }}
                        >
                          Chapter {chapter.sort_order}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleEditClick(chapter)}
                        aria-label={`Edit ${chapter.title}`}
                        className="w-8 h-8 rounded-[var(--radius-md)] flex items-center justify-center shrink-0 transition-all cursor-pointer"
                        style={{
                          background: isCurrent ? "var(--color-ink)" : "var(--color-surface-raised)",
                          border: `1.5px solid ${isCurrent ? "var(--color-ink)" : "var(--color-border)"}`,
                          color: isCurrent ? "var(--color-surface)" : "var(--color-ink-soft)",
                        }}
                      >
                        <Edit3 size={14} />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </aside>

          {/* RIGHT: Form Panel */}
          <div
            className="lg:col-span-2 rounded-[var(--radius-lg)] overflow-hidden transition-all"
            style={{
              background: "var(--color-surface)",
              border: "1.5px solid var(--color-border)",
              boxShadow: "var(--shadow-md)",
            }}
          >
            <div
              className="px-5 py-4 flex items-center justify-between"
              style={{
                background: isEditing ? "var(--color-primary-tint)" : "var(--color-surface)",
                borderBottom: "1.5px solid var(--color-border)",
              }}
            >
              <div className="flex items-center gap-2">
                {isEditing ? (
                  <RefreshCw size={16} style={{ color: "var(--color-accent)" }} />
                ) : (
                  <Plus size={16} style={{ color: "var(--color-primary)" }} />
                )}
                <span className="text-sm font-bold" style={{ color: "var(--color-ink)" }}>
                  {isEditing ? "Edit chapter" : "Add new chapter"}
                </span>
              </div>

              {isEditing && (
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="w-7 h-7 rounded-[var(--radius-md)] flex items-center justify-center transition-colors cursor-pointer"
                  style={{
                    background: "var(--color-surface-raised)",
                    color: "var(--color-ink-soft)",
                    border: "1px solid var(--color-border)",
                  }}
                  aria-label="Cancel editing"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              {/* Book Select */}
              <div>
                <label
                  className="block text-xs font-bold uppercase tracking-wider mb-1.5"
                  style={{ color: "var(--color-ink-soft)" }}
                >
                  Book <span style={{ color: "var(--color-accent-dark)" }}>*</span>
                </label>
                <select
                  required
                  disabled={isEditing}
                  value={formData.book_id}
                  onChange={(e) =>
                    setFormData({ ...formData, book_id: e.target.value})
                  }
                  className="w-full text-sm rounded-[var(--radius-md)] px-4 py-2.5 focus:outline-none transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  style={fieldStyle}
                  onFocus={focusField}
                  onBlur={blurField}
                >
                  <option value="">-- Choose a book --</option>
                  {books.map((book) => (
                    <option key={book.book_id} value={book.book_id}>
                      {book.title}
                    </option>
                  ))}
                </select>
              </div>

              {/* Chapter Title Input */}
              <div>
                <label
                  className="block text-xs font-bold uppercase tracking-wider mb-1.5"
                  style={{ color: "var(--color-ink-soft)" }}
                >
                  Chapter Title <span style={{ color: "var(--color-accent-dark)" }}>*</span>
                </label>
                <input
                  required
                  type="text"
                  placeholder="e.g., The Beginning"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full text-sm rounded-[var(--radius-md)] px-4 py-2.5 focus:outline-none transition-all"
                  style={fieldStyle}
                  onFocus={focusField}
                  onBlur={blurField}
                />
              </div>
              <div>
                <label
                  htmlFor="chapter-status"
                  className="block text-xs font-bold uppercase tracking-wider mb-1.5"
                  style={{ color: "var(--color-ink-soft)" }}
                >
                  Status
                </label>
                <select
                  id="chapter-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as "A" | "P")}
                  className="w-full text-sm rounded-[var(--radius-md)] px-4 py-2.5 focus:outline-none transition-all"
                  style={fieldStyle}
                  onFocus={focusField}
                  onBlur={blurField}
                >
                  <option value="A">Active</option>
                  <option value="P">Private</option>
                </select>
              </div>

           

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading || deleting || !formData.book_id}
                className="w-full py-2.5 px-4 rounded-[var(--radius-pill)] text-sm font-bold transition-all cursor-pointer disabled:opacity-50 mt-1"
                style={{
                  background: isEditing ? "var(--color-accent-dark)" : "var(--color-ink)",
                  color: "var(--color-surface)",
                }}
                onMouseEnter={(e) => {
                  if (!loading && !deleting && formData.book_id) {
                    e.currentTarget.style.background = "var(--color-primary-dark)";
                  }
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = isEditing ? "var(--color-accent-dark)" : "var(--color-ink)";
                }}
              >
                {loading
                  ? "Saving..."
                  : isEditing
                  ? "Save changes"
                  : "Add chapter"}
              </button>

              {/* Delete Button */}
              {isEditing && (
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={deleting || loading}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-[var(--radius-pill)] text-sm font-bold transition-all cursor-pointer disabled:opacity-50"
                  style={{
                    background: "rgba(220, 38, 38, 0.1)",
                    color: "#DC2626",
                    border: "1.5px solid rgba(220, 38, 38, 0.2)",
                  }}
                >
                  <Trash2 size={14} />
                  {deleting ? "Deleting..." : "Delete chapter"}
                </button>
              )}

              {/* Add Heading Navigation Button */}
              {isEditing && (
                <button
                  type="button"
                  onClick={() => router.push(`/workspace/headings?bookId=${formData.book_id}&chapterId=${editingChapterId}`)}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-[var(--radius-pill)] text-sm font-bold transition-all cursor-pointer"
                  style={{
                    background: "var(--color-primary-tint)",
                    color: "var(--color-primary-dark)",
                    border: "1.5px solid var(--color-border)",
                  }}
                >
                  <Plus size={14} />
                  Add Heading ➡️
                </button>
              )}

              {/* Discard Changes Button */}
              {isEditing && (
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="w-full py-2 px-4 rounded-[var(--radius-pill)] text-xs font-semibold transition-colors cursor-pointer"
                  style={{
                    background: "var(--color-surface-raised)",
                    color: "var(--color-ink-soft)",
                    border: "1px solid var(--color-border)",
                  }}
                >
                  Discard changes
                </button>
              )}
            </form>

            {!isEditing && (
              <div className="px-5 pb-5">
                <p className="text-xs text-center font-medium" style={{ color: "var(--color-ink-faint)" }}>
                  Select a book first to see and add its chapters
                </p>
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );

}

export default function AddChapterPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center">
          <p className="text-sm text-slate-400">Loading chapters...</p>
        </div>
      }
    >
      <ChaptersContent />
    </Suspense>
  );
}
