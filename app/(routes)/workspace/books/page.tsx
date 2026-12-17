"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Plus, Edit3, BookOpen, RefreshCw, X, Library, Trash2, Upload, Image, RotateCcw } from "lucide-react";

type Book = {
  id: number;
  title: string;
  author_name: string | null;
  status?: string | null;
  series_id?: number | null;
  sort_order?: number | null;
};

type SeriesItem = {
  id: number;
  title: string;
  status?: string | null;
};

export default function CreateBookPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewContainerRef = useRef<HTMLDivElement>(null); // Added to directly reset image container layer
  
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [books, setBooks] = useState<Book[]>([]);
  const [formData, setFormData] = useState({ title: "", author_name: "" });
  const [editingBookId, setEditingBookId] = useState<number | null>(null);
  const [activeUserId, setActiveUserId] = useState<number | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [cacheBuster, setCacheBuster] = useState<number>(Date.now());
  const [seriesList, setSeriesList] = useState<SeriesItem[]>([]);
const [selectedSeriesId, setSelectedSeriesId] = useState<string>("");
const [sortOrder, setSortOrder] = useState<string>("");
const [status, setStatus] = useState<"A" | "P" | "D">("A");
const [showRecycleBin, setShowRecycleBin] = useState(false);
const [deletedBooks, setDeletedBooks] = useState<Book[]>([]);
const [restoringBookId, setRestoringBookId] = useState<number | null>(null);

  // Input Focus / Blur Styles matching your Theme Tokens
  const fieldStyle: React.CSSProperties = {
    background: "var(--color-surface-raised)",
    border: "1.5px solid var(--color-border)",
    color: "var(--color-ink)",
  };

  const focusField = (e: React.FocusEvent<HTMLInputElement>) => {
    e.currentTarget.style.borderColor = "var(--color-primary)";
    e.currentTarget.style.boxShadow = "0 0 0 3px var(--color-primary-tint)";
  };

  const blurField = (e: React.FocusEvent<HTMLInputElement>) => {
    e.currentTarget.style.borderColor = "var(--color-border)";
    e.currentTarget.style.boxShadow = "none";
  };

  // Fetch the logged-in user's id from /api/me (reads JWT cookie)
  useEffect(() => {
    fetch("/api/me")
      .then((res) => {
        if (!res.ok) throw new Error("Not logged in");
        return res.json();
      })
      .then((data) => {
        if (data.user) setActiveUserId(data.user.userId);
      })
      .catch(() => {
        router.push("/login");
      });
  }, [router]);

  const fetchBooks = (userId: number) => {
    fetch(`/api/workspace/books?userId=${userId}`)
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load books");
        return res.json();
      })
      .then((data) => {
        setBooks(Array.isArray(data) ? data : []);
        setCacheBuster(Date.now());
      })
      .catch((err) => console.error("Error fetching books:", err));
  };

  

  const fetchSeries = (userId: number) => {
  fetch(`/api/workspace/series?userId=${userId}`)
    .then((res) => (res.ok ? res.json() : []))
    .then((data) => {
      if (!Array.isArray(data)) return setSeriesList([]);
      setSeriesList(
        data.filter((s) => !s.status || s.status === "A" || s.status === "P")
      );
    })
    .catch((err) => console.error("Error fetching series:", err));
};
const fetchDeletedBooks = (userId: number) => {
  fetch(`/api/workspace/books?userId=${userId}&deleted=true`)
    .then((res) => (res.ok ? res.json() : []))
    .then((data) => {
      setDeletedBooks(Array.isArray(data) ? data : []);
      setCacheBuster(Date.now());
    })
    .catch((err) => console.error("Error fetching deleted books:", err));
};

useEffect(() => {
  if (activeUserId) {
    fetchBooks(activeUserId);
    fetchSeries(activeUserId);
    fetchDeletedBooks(activeUserId);
  }
}, [activeUserId]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      
      // 🎯 FIX: Force the layout container layer to reset back to normal visibility instantly
      if (previewContainerRef.current) {
        previewContainerRef.current.style.zIndex = "10";
        previewContainerRef.current.style.display = "flex";
        const img = previewContainerRef.current.querySelector("img");
        if (img) img.style.opacity = "1";
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim()) return;
    if (!activeUserId) return;
    setLoading(true);

    const dataToSend = new FormData();
    dataToSend.append("title", formData.title.trim());
    dataToSend.append("author_name", formData.author_name.trim() || "");
    dataToSend.append("userId", String(activeUserId));
    dataToSend.append("status", editingBookId ? status : status === "P" ? "P" : "A");
if (selectedSeriesId) {
  dataToSend.append("series_id", selectedSeriesId);
}
if (sortOrder.trim() !== "") {
  dataToSend.append("sort_order", sortOrder.trim());
}
    if (selectedFile) {
      dataToSend.append("cover", selectedFile);
    }

    try {
     if (editingBookId) {
        dataToSend.append("id", String(editingBookId));

        const response = await fetch("/api/workspace/books", {
          method: "PUT",
          body: dataToSend,
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || "Failed to update book");
        }

const updatedBook = await response.json();
        setBooks((prev) =>
          prev.map((b) => (b.id === editingBookId ? updatedBook : b))
        );
        alert("Book updated successfully!");
      }else {
        const response = await fetch("/api/workspace/books", {
          method: "POST",
          body: dataToSend,
        });

        if (!response.ok) {
          const errorData = await response.text();
          console.error("Server says:", errorData);
          alert("Failed to save book.");
          return;
        }

        const newBook = await response.json();
        setBooks((prev) => [...prev, newBook]);
        setEditingBookId(newBook.id);
        
        alert("Book saved successfully! You can now add chapters.");
      }

      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      fetchBooks(activeUserId);
      router.refresh();
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "An error occurred";
      console.error("Request failed:", error);
      alert(message);
    } finally {
      setLoading(false);
    }
  };

  const handleEditClick = (book: Book) => {
    setEditingBookId(book.id);
    setFormData({ title: book.title, author_name: book.author_name || "" });
    setStatus(book.status === "P" ? "P" : "A");
setSelectedSeriesId(book.series_id ? String(book.series_id) : "");
setSortOrder(book.sort_order != null ? String(book.sort_order) : "");
    setSelectedFile(null);
    setPreviewUrl(`/uploads/books-cover/${book.id}.jpg?v=${Date.now()}`);
    
    // Reset container positions on new selections
    if (previewContainerRef.current) {
      previewContainerRef.current.style.zIndex = "10";
      previewContainerRef.current.style.display = "flex";
      const img = previewContainerRef.current.querySelector("img");
      if (img) img.style.opacity = "1";
    }
  };

const handleCancelEdit = () => {
    setEditingBookId(null);
    setFormData({ title: "", author_name: "" });
    setSelectedFile(null);
    setPreviewUrl(null);
    setStatus("A");
    setSelectedSeriesId("");
    setSortOrder("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleDelete = async () => {
    if (!editingBookId) return;
    if (!confirm("Move this book to deleted items? You can restore it later.")) return;

    setDeleting(true);
    try {
      const res = await fetch(`/api/workspace/books?id=${editingBookId}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Failed to delete book");
      }

      setBooks((prev) => prev.filter((b) => b.id !== editingBookId));
      handleCancelEdit();
      if (activeUserId) fetchDeletedBooks(activeUserId);
      alert("Book deleted successfully!");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to delete book";
      alert(message);
    } finally {
      setDeleting(false);
    }
  };

  const handleRestore = async (bookId: number) => {
  if (!activeUserId) return;
  setRestoringBookId(bookId);

  try {
    const res = await fetch("/api/workspace/books", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: bookId }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Failed to restore book");
    }

    setDeletedBooks((prev) => prev.filter((b) => b.id !== bookId));
    fetchBooks(activeUserId);
    alert(`"${data.title}" restored to your library!`);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to restore book";
    alert(message);
  } finally {
    setRestoringBookId(null);
  }
};

  const isEditing = editingBookId !== null;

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
                Book Library
              </h1>
            </div>
            <p
              className="text-sm ml-13 font-medium"
              style={{ color: "var(--color-ink-soft)" }}
            >
              Manage your personal reading collection and book cover artwork
            </p>
          </div>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">

          {/* LEFT: Library Shelf */}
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
              <div className="flex items-center gap-2">
                <BookOpen size={16} style={{ color: "var(--color-accent)" }} />
                <span className="text-sm font-bold" style={{ color: "var(--color-ink)" }}>
                  {showRecycleBin ? "Recycle Bin" : "Your shelf"}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span
                  className="text-xs font-bold rounded-[var(--radius-pill)] px-3 py-1"
                  style={{
                    background: "var(--color-surface-raised)",
                    color: "var(--color-ink-soft)",
                    border: "1px solid var(--color-border)",
                  }}
                >
                  {showRecycleBin
                    ? `${deletedBooks.length} deleted`
                    : `${books.length} ${books.length === 1 ? "book" : "books"}`}
                </span>

                <button
                  type="button"
                  onClick={() => {
                    const next = !showRecycleBin;
                    setShowRecycleBin(next);
                    if (next && activeUserId) fetchDeletedBooks(activeUserId);
                  }}
                  title={showRecycleBin ? "Back to active shelf" : "Open Recycle Bin"}
                  aria-label={showRecycleBin ? "Back to active shelf" : "Open Recycle Bin"}
                  className="w-8 h-8 rounded-[var(--radius-md)] flex items-center justify-center transition-all cursor-pointer relative"
                  style={{
                    background: showRecycleBin ? "var(--color-primary-tint)" : "var(--color-surface-raised)",
                    border: `1.5px solid ${showRecycleBin ? "var(--color-primary)" : "var(--color-border)"}`,
                    color: showRecycleBin ? "var(--color-primary-dark)" : "var(--color-ink-soft)",
                  }}
                >
                  <Trash2 size={14} />
                  {!showRecycleBin && deletedBooks.length > 0 && (
                    <span
                      className="w-2 h-2 rounded-full absolute -top-0.5 -right-0.5"
                      style={{ background: "#DC2626" }}
                    />
                  )}
                </button>
              </div>
            </div>

            <div
              className="max-h-[460px] overflow-y-auto"
              style={{
                borderColor: "var(--color-border)",
              }}
            >
               {showRecycleBin ? (
                deletedBooks.length === 0 ? (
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
                      Deleted books appear here so you can restore them anytime
                    </p>
                  </div>
                ) : (
                  deletedBooks.map((book) => {
                    const isRestoring = restoringBookId === book.id;
                    return (
                      <div
                        key={book.id}
                        className="flex items-center gap-4 px-5 py-3.5 transition-colors"
                        style={{ borderBottom: "1px solid var(--color-border)" }}
                      >
                        <div
                          className="w-10 h-14 rounded-[var(--radius-sm)] shrink-0 overflow-hidden relative flex items-center justify-center shadow-sm"
                          style={{
                            background: "var(--color-surface-raised)",
                            border: "1px solid var(--color-border)",
                          }}
                        >
                          <img
                            src={`/uploads/books-cover/${book.id}.jpg?v=${cacheBuster}`}
                            alt=""
                            onError={(e) => {
                              (e.target as HTMLElement).style.opacity = "0";
                            }}
                            className="w-full h-full object-cover absolute inset-0 transition-opacity duration-150"
                          />
                          <span
                            className="text-[9px] font-bold uppercase tracking-tighter select-none"
                            style={{ color: "var(--color-ink-faint)" }}
                          >
                            Cover
                          </span>
                        </div>

                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold truncate" style={{ color: "var(--color-ink)" }}>
                            {book.title}
                          </p>
                          <p
                            className="text-xs font-medium mt-0.5 truncate"
                            style={{ color: "var(--color-ink-faint)" }}
                          >
                            {book.author_name || "Unknown author"}
                          </p>
                        </div>

                        <button
                          type="button"
                          disabled={isRestoring}
                          onClick={() => handleRestore(book.id)}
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
              ) : books.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
                  <div
                    className="w-14 h-14 rounded-[var(--radius-lg)] flex items-center justify-center mb-3"
                    style={{ background: "var(--color-surface-raised)" }}
                  >
                    <BookOpen size={24} style={{ color: "var(--color-ink-faint)" }} />
                  </div>
                  <p className="text-sm font-semibold mb-1" style={{ color: "var(--color-ink-soft)" }}>
                    Your shelf is empty
                  </p>
                  <p className="text-xs font-medium" style={{ color: "var(--color-ink-faint)" }}>
                    Add your first book using the form →
                  </p>
                </div>
              ) : (
                books.map((book) => {
                  const isCurrent = editingBookId === book.id;
                  return (
                    <div
                      key={book.id}
                      className="flex items-center gap-4 px-5 py-3.5 group transition-colors"
                      style={{
                        background: isCurrent ? "var(--color-primary-tint)" : "transparent",
                        borderBottom: "1px solid var(--color-border)",
                      }}
                    >
                      <div
                        className="w-10 h-14 rounded-[var(--radius-sm)] shrink-0 overflow-hidden relative flex items-center justify-center shadow-sm"
                        style={{
                          background: "var(--color-surface-raised)",
                          border: "1px solid var(--color-border)",
                        }}
                      >
                        <img
                          src={`/uploads/books-cover/${book.id}.jpg?v=${cacheBuster}`}
                          alt=""
                          onError={(e) => {
                            (e.target as HTMLElement).style.opacity = "0";
                          }}
                          className="w-full h-full object-cover absolute inset-0 transition-opacity duration-150"
                        />
                        <span
                          className="text-[9px] font-bold uppercase tracking-tighter select-none"
                          style={{ color: "var(--color-ink-faint)" }}
                        >
                          Cover
                        </span>
                      </div>

                      <div className="flex-1 min-w-0">
                        <p
                          className="text-sm font-bold truncate"
                          style={{
                            color: isCurrent ? "var(--color-accent-dark)" : "var(--color-ink)",
                          }}
                        >
                          {book.title}
                        </p>
                        <p
                          className="text-xs font-medium mt-0.5 truncate"
                          style={{ color: "var(--color-ink-faint)" }}
                        >
                          {book.author_name || "Unknown author"}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleEditClick(book)}
                        aria-label={`Edit ${book.title}`}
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
                  {isEditing ? "Edit book details" : "Add new book"}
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
              <div>
                <label
                  htmlFor="book-title"
                  className="block text-xs font-bold uppercase tracking-wider mb-1.5"
                  style={{ color: "var(--color-ink-soft)" }}
                >
                  Title <span style={{ color: "var(--color-accent-dark)" }}>*</span>
                </label>
                <input
                  id="book-title"
                  required
                  type="text"
                  placeholder="e.g., The Pragmatic Programmer"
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
                  htmlFor="book-author"
                  className="block text-xs font-bold uppercase tracking-wider mb-1.5"
                  style={{ color: "var(--color-ink-soft)" }}
                >
                  Author
                </label>
                <input
                  id="book-author"
                  type="text"
                  placeholder="e.g., John Doe"
                  value={formData.author_name}
                  onChange={(e) => setFormData({ ...formData, author_name: e.target.value })}
                  className="w-full text-sm rounded-[var(--radius-md)] px-4 py-2.5 focus:outline-none transition-all"
                  style={fieldStyle}
                  onFocus={focusField}
                  onBlur={blurField}
                />
              </div>
              <div>
  <label
    htmlFor="book-status"
    className="block text-xs font-bold uppercase tracking-wider mb-1.5"
    style={{ color: "var(--color-ink-soft)" }}
  >
    Status
  </label>
  <select
    id="book-status"
    value={status}
    onChange={(e) => setStatus(e.target.value as "A" | "P" | "D")}
    className="w-full text-sm rounded-[var(--radius-md)] px-4 py-2.5 focus:outline-none transition-all"
    style={fieldStyle}
  >
    <option value="A">Active</option>
    <option value="P">Private</option>
    
  </select>
</div>

<div>
  <label
    htmlFor="book-series"
    className="block text-xs font-bold uppercase tracking-wider mb-1.5"
    style={{ color: "var(--color-ink-soft)" }}
  >
    Series (Optional)
  </label>
  <select
    id="book-series"
    value={selectedSeriesId}
    onChange={(e) => setSelectedSeriesId(e.target.value)}
    className="w-full text-sm rounded-[var(--radius-md)] px-4 py-2.5 focus:outline-none transition-all"
    style={fieldStyle}
  >
    <option value="">Standalone Book (No Series)</option>
    {seriesList.map((s) => (
      <option key={s.id} value={String(s.id)}>
        {s.title}
      </option>
    ))}
  </select>
</div>

{selectedSeriesId && (
  <div>
    <label
      htmlFor="book-sort-order"
      className="block text-xs font-bold uppercase tracking-wider mb-1.5"
      style={{ color: "var(--color-ink-soft)" }}
    >
      Book Order in Series (Optional)
    </label>
    <input
      id="book-sort-order"
      type="number"
      min={1}
      placeholder="Auto next number if blank (1, 2, 3...)"
      value={sortOrder}
      onChange={(e) => setSortOrder(e.target.value)}
      className="w-full text-sm rounded-[var(--radius-md)] px-4 py-2.5 focus:outline-none transition-all"
      style={fieldStyle}
      onFocus={focusField}
      onBlur={blurField}
    />
  </div>
)}

              {/* Dynamic Cover Image Upload Canvas Dropzone Box */}
              <div>
                <label
                  className="block text-xs font-bold uppercase tracking-wider mb-1.5"
                  style={{ color: "var(--color-ink-soft)" }}
                >
                  Book Cover Image
                </label>
                
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full h-32 border-2 border-dashed rounded-[var(--radius-md)] flex flex-col items-center justify-center cursor-pointer transition-all group overflow-hidden relative"
                  style={{
                    background: "var(--color-surface-raised)",
                    borderColor: "var(--color-border-strong)",
                  }}
                >
                  {/* Layer 1: Base Placeholder Label Content (Always rests on bottom layer) */}
                  <div className="text-center p-4 pointer-events-none absolute inset-0 flex flex-col items-center justify-center z-0">
                    <div
                      className="mx-auto w-8 h-8 rounded-[var(--radius-sm)] flex items-center justify-center mb-1.5 transition-colors"
                      style={{
                        background: "var(--color-primary-tint)",
                        color: "var(--color-primary-dark)",
                      }}
                    >
                      <Image size={16} />
                    </div>
                    <p className="text-xs font-bold" style={{ color: "var(--color-ink)" }}>
                      Upload cover image
                    </p>
                    <p className="text-[10px] font-medium mt-0.5" style={{ color: "var(--color-ink-faint)" }}>
                      Saves linked to book unique ID
                    </p>
                  </div>

                  {/* Layer 2: Real-time Live Image Layer Panel Cover */}
                  {previewUrl && (
                    <div 
                      ref={previewContainerRef}
                      className="absolute inset-0 w-full h-full p-2 flex items-center justify-center z-10"
                      style={{ background: "var(--color-surface-raised)" }}
                    >
                      <img 
                        src={previewUrl} 
                        alt="Preview" 
                        onError={(e) => {
                          // Hide this frame layer completely from site layout if file is missing on disk
                          (e.target as HTMLImageElement).style.opacity = "0";
                          if (previewContainerRef.current) {
                            previewContainerRef.current.style.display = "none";
                          }
                        }} 
                        className="h-full object-contain rounded-[var(--radius-sm)] shadow-sm transition-opacity duration-150" 
                      />
                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-bold gap-1 z-20">
                        <Upload size={14} /> Change Cover
                      </div>
                    </div>
                  )}
                </div>

                <input 
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept="image/*" 
                  className="hidden" 
                />
              </div>

              {/* Submit Main Primary Button */}
              <button
                type="submit"
                disabled={loading || deleting}
                className="w-full py-2.5 px-4 rounded-[var(--radius-pill)] text-sm font-bold transition-all cursor-pointer disabled:opacity-50 mt-1"
                style={{
                  background: isEditing ? "var(--color-accent-dark)" : "var(--color-ink)",
                  color: "var(--color-surface)",
                }}
                onMouseEnter={(e) => {
                  if (!loading && !deleting) {
                    e.currentTarget.style.background = "var(--color-primary-dark)";
                  }
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = isEditing ? "var(--color-accent-dark)" : "var(--color-ink)";
                }}
              >
                {loading ? "Saving..." : isEditing ? "Save Changes" : "Add to Library"}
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
                  {deleting ? "Deleting..." : "Delete Book"}
                </button>
              )}

              {/* Add Chapters Navigation Button */}
              {isEditing && (
                <button
                  type="button"
                  onClick={() => router.push(`/workspace/chapters?bookId=${editingBookId}`)}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-[var(--radius-pill)] text-sm font-bold transition-all cursor-pointer"
                  style={{
                    background: "var(--color-primary-tint)",
                    color: "var(--color-primary-dark)",
                    border: "1.5px solid var(--color-border)",
                  }}
                >
                  <Plus size={14} />
                  Add Chapters ➡️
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
                  Click the edit icon on any book to update its cover artwork or properties
                </p>
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}