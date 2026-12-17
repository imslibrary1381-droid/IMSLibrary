"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams, notFound } from "next/navigation";
import { Plus, BookOpen, Hash, Edit3, Trash2, Library, RefreshCw, X, RotateCcw, ChevronRight } from "lucide-react";

type BookOption = { book_id: number; title: string };
type ChapterOption = { id: number; title: string; sort_order: number };
type Heading = {
  id: number;
  chapter_id: number;
  title: string;
  sort_order: number;
  status?: string | null;
};

type DeletedHeadingItem = {
  id: number;
  chapter_id: number;
  title: string;
  sort_order: number;
  status: string | null;
  deleted_at: string | null;
};

type DeletedChapterGroup = {
  chapter_id: number;
  chapter_title: string;
  chapter_order: number;
  deleted_count: number;
  headings: DeletedHeadingItem[];
};

type DeletedBookGroup = {
  book_id: number;
  book_title: string;
  deleted_count: number;
  chapters: DeletedChapterGroup[];
};

function HeadingsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [books, setBooks] = useState<BookOption[]>([]);
  const [chapters, setChapters] = useState<ChapterOption[]>([]);
  const [headings, setHeadings] = useState<Heading[]>([]);
  const [deletedGroups, setDeletedGroups] = useState<DeletedBookGroup[]>([]);
  const [deletedLoading, setDeletedLoading] = useState(false);
  const [showRecycleBin, setShowRecycleBin] = useState(false);
  const [expandedBooks, setExpandedBooks] = useState<Record<number, boolean>>({});
  const [expandedChapters, setExpandedChapters] = useState<Record<number, boolean>>({});
  const [restoringHeadingId, setRestoringHeadingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [headingsLoading, setHeadingsLoading] = useState(false);
  const [editingHeadingId, setEditingHeadingId] = useState<number | null>(null);
  const [editingSortOrder, setEditingSortOrder] = useState<number | null>(null);
  const [activeUserId, setActiveUserId] = useState<number | null>(null);
  const [isNotFound, setIsNotFound] = useState(false);
  const [status, setStatus] = useState<"A" | "P">("A");

  const [formData, setFormData] = useState({
    book_id: "",
    chapter_id: "",
    title: "",
  });


  const queryBookId = searchParams.get("bookId") || "";
  const queryChapterId = searchParams.get("chapterId") || "";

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
    const allowedKeys = ["bookId", "chapterId"];
    
    // Check if there is any key in the URL that is NOT allowed
    const hasInvalidKey = currentKeys.some(key => !allowedKeys.includes(key));

    if (hasInvalidKey) {
      // Instantly wipe the broken URL and replace it with a clean base route
      router.replace("/workspace/headings");
      return;
    }
  }
    // Explicitly appending the active userId context validation flag
    fetch(`/api/workspace/headings?userId=${activeUserId}`)
      .then((res) => {
        if (res.status === 403) setIsNotFound(true);
        return res.json();
      })
      .then((data) => {
        const booksArray = Array.isArray(data) ? data : [];
        setBooks(booksArray);

        if (queryBookId) {
          // Confirm current user actually owns the book requested via query variables
          const isOwnedByMe = booksArray.some((b) => b.book_id.toString() === queryBookId);
          
          if (isOwnedByMe) {
            setFormData((prev) => ({
              ...prev,
              book_id: queryBookId,
            }));
          } else {
            // Trigger 404 immediately if unauthorized manual injection detected
            setIsNotFound(true);
          }
        }
      })
      .catch((err) => console.error("Error fetching books:", err));
  }, [checkingAuth, activeUserId, queryBookId]);


// 🎯 CHANGE 4: Modified Chapter collection engine to inherit context state parameter validations
useEffect(() => {
    if (!formData.book_id || !activeUserId) {
      setChapters([]);
      return;
    }

    fetch(`/api/workspace/headings?bookId=${formData.book_id}&userId=${activeUserId}`)
      .then((res) => {
        if (res.status === 403) setIsNotFound(true);
        return res.json();
      })
      .then((data) => {
        const chaptersArray = Array.isArray(data) ? data : [];
        setChapters(chaptersArray);

        if (queryChapterId) {
          const isChapterValid = chaptersArray.some((c) => c.id.toString() === queryChapterId);
          if (isChapterValid) {
            setFormData((prev) => ({
              ...prev,
              chapter_id: queryChapterId,
            }));
          } else {
            setIsNotFound(true);
          }
        }
      })
      .catch((err) => console.error("Error fetching chapters:", err));
  }, [formData.book_id, activeUserId, queryChapterId]);

  const fetchHeadings = (chapterId: string) => {
    if (!chapterId || !activeUserId) {
      setHeadings([]);
      return;
    }
    setHeadingsLoading(true);

    fetch(`/api/workspace/headings?chapterId=${chapterId}&userId=${activeUserId}`)
      .then((res) => {
        if (res.status === 403) setIsNotFound(true);
        if (!res.ok) throw new Error("Failed to load headings");
        return res.json();
      })
      .then((data) => setHeadings(Array.isArray(data) ? data : []))
      .catch((err) => console.error("Error fetching headings:", err))
      .finally(() => setHeadingsLoading(false));
  };

  useEffect(() => {
    fetchHeadings(formData.chapter_id);
  }, [formData.chapter_id, activeUserId]);

  const fetchRecycleBin = async () => {
    if (!activeUserId) return;
    setDeletedLoading(true);
    try {
      const res = await fetch(`/api/workspace/headings?userId=${activeUserId}&recycleBin=true`);
      if (!res.ok) throw new Error("Failed to load deleted headings");
      const data = await res.json();
      setDeletedGroups(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Error fetching recycle bin:", err);
    } finally {
      setDeletedLoading(false);
    }
  };

  useEffect(() => {
    if (activeUserId) {
      fetchRecycleBin();
    }
  }, [activeUserId]);

  const toggleBookExpand = (bookId: number) => {
    setExpandedBooks((prev) => ({ ...prev, [bookId]: !prev[bookId] }));
  };

  const toggleChapterExpand = (chapterId: number) => {
    setExpandedChapters((prev) => ({ ...prev, [chapterId]: !prev[chapterId] }));
  };

  const formatDeletedDate = (iso: string | null) => {
    if (!iso) return "Deleted";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "Deleted";
    return `Deleted ${d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    })}`;
  };

const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.chapter_id || !formData.title.trim()) return;
    setLoading(true);

    try {
      if (editingHeadingId) {
        const response = await fetch("/api/workspace/headings", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: editingHeadingId,
            title: formData.title.trim(),
            ...(editingSortOrder != null ? { sort_order: editingSortOrder } : {}),
            status,
          }),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || "Failed to update heading");
        }

        const updatedHeading = await response.json();
        setHeadings((prev) =>
          prev.map((h) => (h.id === editingHeadingId ? updatedHeading : h))
        );
        setEditingHeadingId(null);
        setEditingSortOrder(null);
        setStatus("A");
        setFormData({ ...formData, title: "" });
        alert("Heading updated successfully!");
      } else {
        const response = await fetch("/api/workspace/headings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chapter_id: formData.chapter_id,
            title: formData.title.trim(),
            status,
          }),
        });

        if (response.ok) {
          const newHeading = await response.json();
          setHeadings((prev) => [...prev, newHeading]);
          setEditingHeadingId(newHeading.id);
          setEditingSortOrder(newHeading.sort_order);
          setFormData({
            ...formData,
            chapter_id: newHeading.chapter_id.toString(),
            title: newHeading.title,
          });
          alert("Heading saved successfully! You can now edit it or manage details.");
          fetchHeadings(formData.chapter_id);
        } else {
          const errorData = await response.json();
          alert(errorData.error || "Error adding heading");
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

  const handleEditClick = (heading: Heading) => {
    setEditingHeadingId(heading.id);
    setEditingSortOrder(heading.sort_order);
    setStatus(heading.status === "P" ? "P" : "A");
    setFormData({
      ...formData,
      chapter_id: heading.chapter_id.toString(),
      title: heading.title,
    });
  };

  const handleCancelEdit = () => {
    setEditingHeadingId(null);
    setEditingSortOrder(null);
    setStatus("A");
    setFormData({ ...formData, title: "" });
  };

  const handleDelete = async () => {
    if (!editingHeadingId) return;
    if (!confirm("Move this heading to deleted items? You can restore it later.")) return;

    setDeleting(true);
    try {
      const res = await fetch(`/api/workspace/headings?id=${editingHeadingId}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Failed to delete heading");
      }

      setHeadings((prev) => prev.filter((h) => h.id !== editingHeadingId));
      setEditingHeadingId(null);
      setEditingSortOrder(null);
      setStatus("A");
      setFormData({ ...formData, title: "" });
      fetchRecycleBin();
      alert("Heading moved to deleted items!");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to delete heading";
      alert(message);
    } finally {
      setDeleting(false);
    }
  };

  const handleRestore = async (headingId: number, targetChapterId: number) => {
    setRestoringHeadingId(headingId);
    try {
      const res = await fetch("/api/workspace/headings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: headingId }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to restore heading");
      }

      await fetchRecycleBin();
      if (formData.chapter_id && parseInt(formData.chapter_id) === targetChapterId) {
        fetchHeadings(formData.chapter_id);
      }
      alert(`"${data.title}" restored!`);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to restore heading";
      alert(message);
    } finally {
      setRestoringHeadingId(null);
    }
  };



  const selectedChapter = chapters.find((c) => c.id.toString() === formData.chapter_id);
  const isEditing = editingHeadingId !== null;
  const totalDeletedHeadings = deletedGroups.reduce((sum, b) => sum + b.deleted_count, 0);

if (checkingAuth) {
    return (
      <div
        className="min-h-screen flex items-center justify-center"
        style={{ background: "var(--color-paper)" }}
      >
        <p className="text-sm font-medium" style={{ color: "var(--color-ink-faint)" }}>
          Checking login...
        </p>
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
if (checkingAuth) {
    return (
      <div
        className="min-h-screen flex items-center justify-center"
        style={{ background: "var(--color-paper)" }}
      >
        <p className="text-sm font-medium" style={{ color: "var(--color-ink-faint)" }}>
          Checking login...
        </p>
      </div>
    );
  }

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
                Headings
              </h1>
            </div>
            <p
              className="text-sm ml-13 font-medium"
              style={{ color: "var(--color-ink-soft)" }}
            >
              Add and organize headings for your chapters
            </p>
          </div>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">

          {/* LEFT: Heading List or Recycle Bin */}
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
                {showRecycleBin ? (
                  <Trash2 size={16} style={{ color: "var(--color-accent)" }} className="shrink-0" />
                ) : (
                  <BookOpen size={16} style={{ color: "var(--color-accent)" }} className="shrink-0" />
                )}
                <span className="text-sm font-bold truncate" style={{ color: "var(--color-ink)" }}>
                  {showRecycleBin
                    ? "Recycle Bin"
                    : selectedChapter
                    ? selectedChapter.title
                    : "Select a chapter"}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {showRecycleBin ? (
                  <span
                    className="text-xs font-bold rounded-[var(--radius-pill)] px-3 py-1"
                    style={{
                      background: "var(--color-surface-raised)",
                      color: "var(--color-ink-soft)",
                      border: "1px solid var(--color-border)",
                    }}
                  >
                    {totalDeletedHeadings} {totalDeletedHeadings === 1 ? "deleted" : "deleted"}
                  </span>
                ) : (
                  formData.chapter_id && (
                    <span
                      className="text-xs font-bold rounded-[var(--radius-pill)] px-3 py-1"
                      style={{
                        background: "var(--color-surface-raised)",
                        color: "var(--color-ink-soft)",
                        border: "1px solid var(--color-border)",
                      }}
                    >
                      {headings.length} {headings.length === 1 ? "heading" : "headings"}
                    </span>
                  )
                )}

                <button
                  type="button"
                  onClick={() => {
                    const next = !showRecycleBin;
                    setShowRecycleBin(next);
                    if (next) fetchRecycleBin();
                  }}
                  title={showRecycleBin ? "Back to headings" : "Open Recycle Bin"}
                  aria-label={showRecycleBin ? "Back to headings" : "Open Recycle Bin"}
                  className="w-8 h-8 rounded-[var(--radius-md)] flex items-center justify-center transition-all cursor-pointer relative"
                  style={{
                    background: showRecycleBin ? "var(--color-primary-tint)" : "var(--color-surface-raised)",
                    border: `1.5px solid ${showRecycleBin ? "var(--color-primary)" : "var(--color-border)"}`,
                    color: showRecycleBin ? "var(--color-primary-dark)" : "var(--color-ink-soft)",
                  }}
                >
                  <Trash2 size={14} />
                  {!showRecycleBin && totalDeletedHeadings > 0 && (
                    <span
                      className="w-2 h-2 rounded-full absolute -top-0.5 -right-0.5"
                      style={{ background: "#DC2626" }}
                    />
                  )}
                </button>
              </div>
            </div>

            <div className="max-h-[460px] overflow-y-auto">
              {showRecycleBin ? (
                deletedLoading ? (
                  <div
                    className="py-16 text-center text-sm font-medium"
                    style={{ color: "var(--color-ink-faint)" }}
                  >
                    Loading deleted headings...
                  </div>
                ) : deletedGroups.length === 0 ? (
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
                      Deleted headings across all books and chapters appear here
                    </p>
                  </div>
                ) : (
                  <div>
                    {deletedGroups.map((bookGroup) => {
                      const isBookOpen = !!expandedBooks[bookGroup.book_id];
                      return (
                        <div
                          key={bookGroup.book_id}
                          style={{ borderBottom: "1px solid var(--color-border)" }}
                        >
                          {/* Level 1: Book Row with > toggle on right */}
                          <button
                            type="button"
                            onClick={() => toggleBookExpand(bookGroup.book_id)}
                            className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                            style={{
                              background: isBookOpen ? "var(--color-surface-raised)" : "transparent",
                            }}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <BookOpen
                                size={15}
                                style={{ color: "var(--color-primary-dark)" }}
                                className="shrink-0"
                              />
                              <span
                                className="text-sm font-bold truncate"
                                style={{ color: "var(--color-ink)" }}
                              >
                                {bookGroup.book_title}
                              </span>
                            </div>

                            <div className="flex items-center gap-2.5 shrink-0">
                              <span
                                className="text-[11px] font-bold rounded-[var(--radius-pill)] px-2.5 py-0.5"
                                style={{
                                  background: "var(--color-surface)",
                                  color: "var(--color-ink-soft)",
                                  border: "1px solid var(--color-border)",
                                }}
                              >
                                {bookGroup.deleted_count} deleted
                              </span>
                              <ChevronRight
                                size={16}
                                style={{
                                  color: "var(--color-ink-soft)",
                                  transform: isBookOpen ? "rotate(90deg)" : "rotate(0deg)",
                                  transition: "transform 150ms ease",
                                }}
                              />
                            </div>
                          </button>

                          {/* Level 2: Chapters inside expanded Book */}
                          {isBookOpen && (
                            <div
                              className="pl-6 pr-4 pb-3 pt-1 space-y-2"
                              style={{ background: "var(--color-surface)" }}
                            >
                              {bookGroup.chapters.map((chapGroup) => {
                                const isChapOpen = !!expandedChapters[chapGroup.chapter_id];
                                return (
                                  <div
                                    key={chapGroup.chapter_id}
                                    className="rounded-[var(--radius-md)] overflow-hidden"
                                    style={{
                                      border: "1px solid var(--color-border)",
                                      background: "var(--color-surface-raised)",
                                    }}
                                  >
                                    <button
                                      type="button"
                                      onClick={() => toggleChapterExpand(chapGroup.chapter_id)}
                                      className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer"
                                    >
                                      <div className="flex items-center gap-2 min-w-0">
                                        <Hash
                                          size={13}
                                          style={{ color: "var(--color-accent)" }}
                                          className="shrink-0"
                                        />
                                        <span
                                          className="text-xs font-bold truncate"
                                          style={{ color: "var(--color-ink)" }}
                                        >
                                          {chapGroup.chapter_title}
                                        </span>
                                      </div>

                                      <div className="flex items-center gap-2 shrink-0">
                                        <span
                                          className="text-[10px] font-bold rounded-[var(--radius-pill)] px-2 py-0.5"
                                          style={{
                                            background: "var(--color-surface)",
                                            color: "var(--color-ink-faint)",
                                            border: "1px solid var(--color-border)",
                                          }}
                                        >
                                          {chapGroup.deleted_count} deleted
                                        </span>
                                        <ChevronRight
                                          size={15}
                                          style={{
                                            color: "var(--color-ink-soft)",
                                            transform: isChapOpen ? "rotate(90deg)" : "rotate(0deg)",
                                            transition: "transform 150ms ease",
                                          }}
                                        />
                                      </div>
                                    </button>

                                    {/* Level 3: Deleted Headings inside expanded Chapter */}
                                    {isChapOpen && (
                                      <div
                                        className="p-2.5 space-y-2"
                                        style={{
                                          background: "var(--color-surface)",
                                          borderTop: "1px solid var(--color-border)",
                                        }}
                                      >
                                        {chapGroup.headings.map((h) => {
                                          const isRestoring = restoringHeadingId === h.id;
                                          return (
                                            <div
                                              key={h.id}
                                              className="p-3 rounded-[var(--radius-md)]"
                                              style={{
                                                background: "var(--color-surface-raised)",
                                                border: "1px solid var(--color-border)",
                                              }}
                                            >
                                              {/* Top corner: Deleted date */}
                                              <div className="flex items-center justify-between gap-2 mb-1.5">
                                                <span
                                                  className="text-[11px] font-semibold"
                                                  style={{ color: "var(--color-ink-faint)" }}
                                                >
                                                  {chapGroup.chapter_title}
                                                </span>
                                                <span
                                                  className="text-[10px] font-bold px-2 py-0.5 rounded-[var(--radius-sm)] shrink-0"
                                                  style={{
                                                    background: "var(--color-surface)",
                                                    color: "var(--color-ink-faint)",
                                                    border: "1px solid var(--color-border)",
                                                  }}
                                                >
                                                  {formatDeletedDate(h.deleted_at)}
                                                </span>
                                              </div>

                                              {/* Heading title + Restore */}
                                              <div className="flex items-center justify-between gap-3">
                                                <p
                                                  dir="auto"
                                                  className="text-sm font-bold truncate"
                                                  style={{ color: "var(--color-ink)" }}
                                                >
                                                  {h.title}
                                                </p>

                                                <button
                                                  type="button"
                                                  disabled={isRestoring}
                                                  onClick={() => handleRestore(h.id, h.chapter_id)}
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
                                            </div>
                                          );
                                        })}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )
              ) : !formData.chapter_id ? (
                <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
                  <div
                    className="w-14 h-14 rounded-[var(--radius-lg)] flex items-center justify-center mb-3"
                    style={{ background: "var(--color-surface-raised)" }}
                  >
                    <BookOpen size={24} style={{ color: "var(--color-ink-faint)" }} />
                  </div>
                  <p className="text-sm font-semibold mb-1" style={{ color: "var(--color-ink-soft)" }}>
                    No chapter selected
                  </p>
                  <p className="text-xs font-medium" style={{ color: "var(--color-ink-faint)" }}>
                    Choose a book then chapter on the right to see its headings
                  </p>
                </div>
              ) : headingsLoading ? (
                <div
                  className="py-16 text-center text-sm font-medium"
                  style={{ color: "var(--color-ink-faint)" }}
                >
                  Loading headings...
                </div>
              ) : headings.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
                  <div
                    className="w-14 h-14 rounded-[var(--radius-lg)] flex items-center justify-center mb-3"
                    style={{ background: "var(--color-surface-raised)" }}
                  >
                    <Hash size={24} style={{ color: "var(--color-ink-faint)" }} />
                  </div>
                  <p className="text-sm font-semibold mb-1" style={{ color: "var(--color-ink-soft)" }}>
                    No headings yet
                  </p>
                  <p className="text-xs font-medium" style={{ color: "var(--color-ink-faint)" }}>
                    Add the first heading using the form →
                  </p>
                </div>
              ) : (
                headings.map((heading) => {
                  const isCurrent = editingHeadingId === heading.id;
                  return (
                    <div
                      key={heading.id}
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
                        {String(heading.sort_order).padStart(2, "0")}
                      </div>

                      <div className="flex-1 min-w-0">
                        <p
                          dir="auto"
                          className="text-sm font-bold truncate"
                          style={{
                            color: isCurrent ? "var(--color-accent-dark)" : "var(--color-ink)",
                          }}
                        >
                          {heading.title}
                        </p>
                        <p
                          className="text-xs font-medium mt-0.5"
                          style={{ color: "var(--color-ink-faint)" }}
                        >
                          Heading {heading.sort_order}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleEditClick(heading)}
                        aria-label={`Edit ${heading.title}`}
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
                  {isEditing ? "Edit heading" : "Add new heading"}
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
                    setFormData({ ...formData, book_id: e.target.value, chapter_id: "" })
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

              {/* Chapter Select + Add Chapter Button */}
              <div className="flex flex-col gap-1.5">
                <label
                  className="block text-xs font-bold uppercase tracking-wider"
                  style={{ color: "var(--color-ink-soft)" }}
                >
                  Chapter <span style={{ color: "var(--color-accent-dark)" }}>*</span>
                </label>
                <div className="flex items-center gap-2">
                  <select
                    required
                    disabled={isEditing || !formData.book_id}
                    value={formData.chapter_id}
                    onChange={(e) =>
                      setFormData({ ...formData, chapter_id: e.target.value })
                    }
                    className="w-full text-sm rounded-[var(--radius-md)] px-4 py-2.5 focus:outline-none transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    style={fieldStyle}
                    onFocus={focusField}
                    onBlur={blurField}
                  >
                    <option value="">-- Choose a chapter --</option>
                    {chapters.map((chapter) => (
                      <option key={chapter.id} value={chapter.id}>
                        {chapter.title}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => {
                      const basePath = "/workspace/chapters";
                      const targetUrl = formData.book_id
                        ? `${basePath}?bookId=${formData.book_id}`
                        : basePath;
                      window.location.href = targetUrl;
                    }}
                    className="p-2.5 rounded-[var(--radius-md)] transition-all cursor-pointer flex items-center justify-center shrink-0"
                    style={{
                      background: "var(--color-surface-raised)",
                      border: "1.5px solid var(--color-border)",
                      color: "var(--color-ink)",
                    }}
                    title="Add New Chapters"
                  >
                    <Plus size={18} />
                  </button>
                </div>
              </div>

              {/* Heading Title Input */}
              <div>
                <label
                  className="block text-xs font-bold uppercase tracking-wider mb-1.5"
                  style={{ color: "var(--color-ink-soft)" }}
                >
                  Heading Title <span style={{ color: "var(--color-accent-dark)" }}>*</span>
                </label>
                <input
                  required
                  type="text"
                  dir="auto"
                  placeholder="e.g., Introduction"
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
                htmlFor="heading-status"
                className="block text-xs font-bold uppercase tracking-wider mb-1.5"
                style={{ color: "var(--color-ink-soft)" }}
              >
                Status
              </label>
              <select
                id="heading-status"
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
                disabled={loading || deleting || !formData.chapter_id}
                className="w-full py-2.5 px-4 rounded-[var(--radius-pill)] text-sm font-bold transition-all cursor-pointer disabled:opacity-50 mt-1"
                style={{
                  background: isEditing ? "var(--color-accent-dark)" : "var(--color-ink)",
                  color: "var(--color-surface)",
                }}
                onMouseEnter={(e) => {
                  if (!loading && !deleting && formData.chapter_id) {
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
                  : "Add heading"}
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
                  {deleting ? "Deleting..." : "Delete heading"}
                </button>
              )}

              {/* Write Content Navigation Button */}
              {isEditing && (
                <button
                  type="button"
                  onClick={() =>
                    router.push(
                      `/workspace/contents?bookId=${formData.book_id}&chapterId=${formData.chapter_id}&headingId=${editingHeadingId}`
                    )
                  }
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-[var(--radius-pill)] text-sm font-bold transition-all cursor-pointer"
                  style={{
                    background: "var(--color-primary-tint)",
                    color: "var(--color-primary-dark)",
                    border: "1.5px solid var(--color-border)",
                  }}
                >
                  <Plus size={14} />
                  Write Content ➡️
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
                  Select a book then a chapter to see and add its headings
                </p>
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
export default function HeadingsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <p className="text-sm opacity-60">Loading headings...</p>
        </div>
      }
    >
      <HeadingsContent />
    </Suspense>
  );
}