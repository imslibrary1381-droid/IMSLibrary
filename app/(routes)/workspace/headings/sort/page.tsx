"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowUp, ArrowDown, Save, BookOpen, Hash, ListOrdered, CheckCircle2 } from "lucide-react";

type BookOption = {
  book_id: number;
  title: string;
};

type ChapterOption = {
  id: number;
  title: string;
  sort_order: number;
};

type SortableHeading = {
  id: number;
  chapter_id: number;
  title: string;
  sort_order: number;
  status?: string | null;
};

export default function SortHeadingsPage() {
  const router = useRouter();
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeUserId, setActiveUserId] = useState<number | null>(null);

  const [books, setBooks] = useState<BookOption[]>([]);
  const [selectedBookId, setSelectedBookId] = useState<string>("");

  const [chapters, setChapters] = useState<ChapterOption[]>([]);
  const [selectedChapterId, setSelectedChapterId] = useState<string>("");

  const [headings, setHeadings] = useState<SortableHeading[]>([]);
  const [selectedHeadingId, setSelectedHeadingId] = useState<number | null>(null);

  const [loadingBooks, setLoadingBooks] = useState(false);
  const [loadingChapters, setLoadingChapters] = useState(false);
  const [loadingHeadings, setLoadingHeadings] = useState(false);
  const [saving, setSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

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
    if (!activeUserId) return;
    setLoadingBooks(true);

    fetch(`/api/workspace/headings?userId=${activeUserId}`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        const list = Array.isArray(data) ? data : [];
        setBooks(list);
      })
      .catch((err) => console.error("Error fetching books:", err))
      .finally(() => setLoadingBooks(false));
  }, [activeUserId]);

  useEffect(() => {
    if (!selectedBookId || !activeUserId) {
      setChapters([]);
      setSelectedChapterId("");
      setHeadings([]);
      setSelectedHeadingId(null);
      setHasChanges(false);
      return;
    }

    setLoadingChapters(true);
    setChapters([]);
    setSelectedChapterId("");
    setHeadings([]);
    setSelectedHeadingId(null);
    setHasChanges(false);

    fetch(`/api/workspace/headings?bookId=${selectedBookId}&userId=${activeUserId}`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        const list = Array.isArray(data) ? data : [];
        setChapters(list);
      })
      .catch((err) => console.error("Error fetching chapters:", err))
      .finally(() => setLoadingChapters(false));
  }, [selectedBookId, activeUserId]);

  const fetchHeadingsForChapter = async (chapterId: string) => {
    if (!activeUserId || !chapterId) {
      setHeadings([]);
      setSelectedHeadingId(null);
      setHasChanges(false);
      return;
    }

    setLoadingHeadings(true);
    setHasChanges(false);
    try {
      const res = await fetch(
        `/api/workspace/headings?chapterId=${chapterId}&userId=${activeUserId}`
      );
      if (!res.ok) throw new Error("Failed to load headings");
      const data = await res.json();
      const list: SortableHeading[] = Array.isArray(data) ? data : [];

      const sorted = [...list].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
      setHeadings(sorted);
      setSelectedHeadingId(sorted.length > 0 ? sorted[0].id : null);
    } catch (err) {
      console.error("Error fetching headings for sort:", err);
      setHeadings([]);
      setSelectedHeadingId(null);
    } finally {
      setLoadingHeadings(false);
    }
  };

  useEffect(() => {
    fetchHeadingsForChapter(selectedChapterId);
  }, [selectedChapterId, activeUserId]);

  const selectedIndex = headings.findIndex((h) => h.id === selectedHeadingId);

  const moveSelected = (direction: "up" | "down") => {
    if (selectedIndex === -1) return;
    const targetIndex = direction === "up" ? selectedIndex - 1 : selectedIndex + 1;
    if (targetIndex < 0 || targetIndex >= headings.length) return;

    const updated = [...headings];
    const [moved] = updated.splice(selectedIndex, 1);
    updated.splice(targetIndex, 0, moved);

    const reindexed = updated.map((item, idx) => ({
      ...item,
      sort_order: idx + 1,
    }));

    setHeadings(reindexed);
    setHasChanges(true);
  };

  const handleSaveOrder = async () => {
    if (headings.length === 0 || !hasChanges) return;
    setSaving(true);

    try {
      const payload = {
        items: headings.map((item, index) => ({
          id: item.id,
          sort_order: index + 1,
        })),
      };

      const res = await fetch("/api/workspace/headings/sort", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to save heading order");
      }

      setHasChanges(false);
      alert("Heading order saved successfully!");
      await fetchHeadingsForChapter(selectedChapterId);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to save heading order";
      alert(message);
    } finally {
      setSaving(false);
    }
  };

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

  const fieldStyle: React.CSSProperties = {
    background: "var(--color-surface-raised)",
    border: "1.5px solid var(--color-border)",
    color: "var(--color-ink)",
  };

  const focusField = (e: React.FocusEvent<HTMLSelectElement>) => {
    e.currentTarget.style.borderColor = "var(--color-primary)";
    e.currentTarget.style.boxShadow = "0 0 0 3px var(--color-primary-tint)";
  };

  const blurField = (e: React.FocusEvent<HTMLSelectElement>) => {
    e.currentTarget.style.borderColor = "var(--color-border)";
    e.currentTarget.style.boxShadow = "none";
  };

  const selectedChapterObj = chapters.find((c) => c.id.toString() === selectedChapterId);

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
                <ListOrdered size={20} />
              </div>
              <h1
                className="text-2xl font-black tracking-tight"
                style={{ color: "var(--color-ink)" }}
              >
                Sort Headings
              </h1>
            </div>
            <p
              className="text-sm ml-13 font-medium"
              style={{ color: "var(--color-ink-soft)" }}
            >
              Select a book and chapter, arrange headings with Up and Down, and save the order
            </p>
          </div>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">

          {/* LEFT: Ordered Headings Box */}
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
                <Hash size={16} style={{ color: "var(--color-accent)" }} className="shrink-0" />
                <span className="text-sm font-bold truncate" style={{ color: "var(--color-ink)" }}>
                  {selectedChapterObj ? selectedChapterObj.title : "Select a chapter"}
                </span>
              </div>

              {selectedChapterId && (
                <span
                  className="text-xs font-bold rounded-[var(--radius-pill)] px-3 py-1 shrink-0"
                  style={{
                    background: "var(--color-surface-raised)",
                    color: "var(--color-ink-soft)",
                    border: "1px solid var(--color-border)",
                  }}
                >
                  {headings.length} {headings.length === 1 ? "heading" : "headings"}
                </span>
              )}
            </div>

            <div className="max-h-[440px] overflow-y-auto">
              {!selectedChapterId ? (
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
                    Choose a book then chapter on the right to load its headings in order
                  </p>
                </div>
              ) : loadingHeadings ? (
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
                    No headings in this chapter
                  </p>
                  <p className="text-xs font-medium" style={{ color: "var(--color-ink-faint)" }}>
                    Select another chapter or add headings first
                  </p>
                </div>
              ) : (
                headings.map((heading, index) => {
                  const isSelected = selectedHeadingId === heading.id;
                  const displayOrder = index + 1;
                  return (
                    <button
                      key={heading.id}
                      type="button"
                      onClick={() => setSelectedHeadingId(heading.id)}
                      className="w-full flex items-center gap-4 px-5 py-3.5 text-left transition-colors cursor-pointer"
                      style={{
                        background: isSelected ? "var(--color-primary-tint)" : "transparent",
                        borderBottom: "1px solid var(--color-border)",
                      }}
                    >
                      <div
                        className="w-8 h-8 rounded-[var(--radius-md)] flex items-center justify-center text-xs font-bold shrink-0 shadow-sm"
                        style={{
                          background: isSelected ? "var(--color-primary-dark)" : "var(--color-surface-raised)",
                          color: isSelected ? "#FFFFFF" : "var(--color-ink-soft)",
                          border: "1px solid var(--color-border)",
                        }}
                      >
                        {String(displayOrder).padStart(2, "0")}
                      </div>

                      <div className="flex-1 min-w-0">
                        <p
                          dir="auto"
                          className="text-sm font-bold truncate"
                          style={{
                            color: isSelected ? "var(--color-accent-dark)" : "var(--color-ink)",
                          }}
                        >
                          {heading.title}
                        </p>
                        <p
                          className="text-xs font-medium mt-0.5"
                          style={{ color: "var(--color-ink-faint)" }}
                        >
                          Heading #{displayOrder}
                        </p>
                      </div>

                      {isSelected && (
                        <CheckCircle2
                          size={16}
                          style={{ color: "var(--color-primary-dark)" }}
                          className="shrink-0"
                        />
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* RIGHT: Book + Chapter Selectors + Up / Down + Save Panel */}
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
              style={{ borderBottom: "1.5px solid var(--color-border)" }}
            >
              <span className="text-sm font-bold" style={{ color: "var(--color-ink)" }}>
                Order controls
              </span>
              {hasChanges && (
                <span
                  className="text-[11px] font-bold px-2.5 py-0.5 rounded-[var(--radius-pill)]"
                  style={{
                    background: "var(--color-primary-tint)",
                    color: "var(--color-primary-dark)",
                  }}
                >
                  Unsaved
                </span>
              )}
            </div>

            <div className="p-5 space-y-4">
              {/* Book Select */}
              <div>
                <label
                  htmlFor="sort-heading-book"
                  className="block text-xs font-bold uppercase tracking-wider mb-1.5"
                  style={{ color: "var(--color-ink-soft)" }}
                >
                  Book <span style={{ color: "var(--color-accent-dark)" }}>*</span>
                </label>
                <select
                  id="sort-heading-book"
                  disabled={loadingBooks}
                  value={selectedBookId}
                  onChange={(e) => setSelectedBookId(e.target.value)}
                  className="w-full text-sm rounded-[var(--radius-md)] px-4 py-2.5 focus:outline-none transition-all disabled:opacity-50"
                  style={fieldStyle}
                  onFocus={focusField}
                  onBlur={blurField}
                >
                  <option value="">-- Choose a book --</option>
                  {books.map((b) => (
                    <option key={b.book_id} value={b.book_id}>
                      {b.title}
                    </option>
                  ))}
                </select>
              </div>

              {/* Chapter Select */}
              <div>
                <label
                  htmlFor="sort-heading-chapter"
                  className="block text-xs font-bold uppercase tracking-wider mb-1.5"
                  style={{ color: "var(--color-ink-soft)" }}
                >
                  Chapter <span style={{ color: "var(--color-accent-dark)" }}>*</span>
                </label>
                <select
                  id="sort-heading-chapter"
                  disabled={!selectedBookId || loadingChapters}
                  value={selectedChapterId}
                  onChange={(e) => setSelectedChapterId(e.target.value)}
                  className="w-full text-sm rounded-[var(--radius-md)] px-4 py-2.5 focus:outline-none transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  style={fieldStyle}
                  onFocus={focusField}
                  onBlur={blurField}
                >
                  <option value="">-- Choose a chapter --</option>
                  {chapters.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>

              {/* Up / Down Buttons */}
              <div>
                <p
                  className="block text-xs font-bold uppercase tracking-wider mb-1.5"
                  style={{ color: "var(--color-ink-soft)" }}
                >
                  Move Selected Heading
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={saving || selectedIndex <= 0}
                    onClick={() => moveSelected("up")}
                    className="py-2.5 px-3 rounded-[var(--radius-md)] text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    style={{
                      background: "var(--color-surface-raised)",
                      border: "1.5px solid var(--color-border)",
                      color: "var(--color-ink)",
                    }}
                  >
                    <ArrowUp size={15} />
                    Move Up
                  </button>

                  <button
                    type="button"
                    disabled={saving || selectedIndex === -1 || selectedIndex >= headings.length - 1}
                    onClick={() => moveSelected("down")}
                    className="py-2.5 px-3 rounded-[var(--radius-md)] text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    style={{
                      background: "var(--color-surface-raised)",
                      border: "1.5px solid var(--color-border)",
                      color: "var(--color-ink)",
                    }}
                  >
                    <ArrowDown size={15} />
                    Move Down
                  </button>
                </div>
              </div>

              {/* Save Order Button */}
              <button
                type="button"
                disabled={saving || !hasChanges || headings.length === 0}
                onClick={handleSaveOrder}
                className="w-full py-2.5 px-4 rounded-[var(--radius-pill)] text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50 mt-1"
                style={{
                  background: "var(--color-ink)",
                  color: "var(--color-surface)",
                }}
              >
                <Save size={15} />
                {saving ? "Saving order..." : "Save order"}
              </button>

              <p className="text-xs text-center font-medium" style={{ color: "var(--color-ink-faint)" }}>
                Click a heading on the left, move it up or down, then click Save order.
              </p>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}