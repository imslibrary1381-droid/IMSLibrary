"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowUp, ArrowDown, Save, FileText, Hash, ListOrdered, CheckCircle2 } from "lucide-react";

type BookOption = {
  id?: number;
  book_id?: number;
  title: string;
};

type ChapterOption = {
  id?: number;
  chapter_id?: number;
  title: string;
  sort_order?: number;
};

type HeadingOption = {
  id?: number;
  heading_id?: number;
  title: string;
  sort_order?: number;
};

type SortableContentBlock = {
  id: number;
  heading_id: number;
  sub_heading?: string | null;
  content_text?: string | null;
  sort_order: number;
  status?: string | null;
};

function stripHtmlPreview(html?: string | null): string {
  if (!html) return "";
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\u200B/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export default function SortContentsPage() {
  const router = useRouter();
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeUserId, setActiveUserId] = useState<number | null>(null);

  const [books, setBooks] = useState<BookOption[]>([]);
  const [selectedBookId, setSelectedBookId] = useState<string>("");

  const [chapters, setChapters] = useState<ChapterOption[]>([]);
  const [selectedChapterId, setSelectedChapterId] = useState<string>("");

  const [headings, setHeadings] = useState<HeadingOption[]>([]);
  const [selectedHeadingId, setSelectedHeadingId] = useState<string>("");

  const [blocks, setBlocks] = useState<SortableContentBlock[]>([]);
  const [selectedBlockId, setSelectedBlockId] = useState<number | null>(null);

  const [loadingBooks, setLoadingBooks] = useState(false);
  const [loadingChapters, setLoadingChapters] = useState(false);
  const [loadingHeadings, setLoadingHeadings] = useState(false);
  const [loadingBlocks, setLoadingBlocks] = useState(false);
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

  // 1. Load user's books
  useEffect(() => {
    if (!activeUserId) return;
    setLoadingBooks(true);

    fetch(`/api/workspace/contents?userId=${activeUserId}`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        setBooks(Array.isArray(data) ? data : []);
      })
      .catch((err) => console.error("Error fetching books:", err))
      .finally(() => setLoadingBooks(false));
  }, [activeUserId]);

  // 2. Load chapters when book changes
  useEffect(() => {
    if (!selectedBookId || !activeUserId) {
      setChapters([]);
      setSelectedChapterId("");
      setHeadings([]);
      setSelectedHeadingId("");
      setBlocks([]);
      setSelectedBlockId(null);
      setHasChanges(false);
      return;
    }

    setLoadingChapters(true);
    setChapters([]);
    setSelectedChapterId("");
    setHeadings([]);
    setSelectedHeadingId("");
    setBlocks([]);
    setSelectedBlockId(null);
    setHasChanges(false);

    fetch(`/api/workspace/contents?bookId=${selectedBookId}&userId=${activeUserId}`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        setChapters(Array.isArray(data) ? data : []);
      })
      .catch((err) => console.error("Error fetching chapters:", err))
      .finally(() => setLoadingChapters(false));
  }, [selectedBookId, activeUserId]);

  // 3. Load headings when chapter changes
  useEffect(() => {
    if (!selectedChapterId || !activeUserId) {
      setHeadings([]);
      setSelectedHeadingId("");
      setBlocks([]);
      setSelectedBlockId(null);
      setHasChanges(false);
      return;
    }

    setLoadingHeadings(true);
    setHeadings([]);
    setSelectedHeadingId("");
    setBlocks([]);
    setSelectedBlockId(null);
    setHasChanges(false);

    fetch(`/api/workspace/contents?chapterId=${selectedChapterId}&userId=${activeUserId}`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        setHeadings(Array.isArray(data) ? data : []);
      })
      .catch((err) => console.error("Error fetching headings:", err))
      .finally(() => setLoadingHeadings(false));
  }, [selectedChapterId, activeUserId]);

  // 4. Load active content blocks when heading changes
  const fetchBlocksForHeading = async (headingId: string) => {
    if (!activeUserId || !headingId) {
      setBlocks([]);
      setSelectedBlockId(null);
      setHasChanges(false);
      return;
    }

    setLoadingBlocks(true);
    setHasChanges(false);
    try {
      const res = await fetch(
        `/api/workspace/contents?headingId=${headingId}&userId=${activeUserId}`
      );
      if (!res.ok) throw new Error("Failed to load content blocks");
      const data = await res.json();
      const list: SortableContentBlock[] = Array.isArray(data) ? data : [];

      const sorted = [...list].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
      setBlocks(sorted);
      setSelectedBlockId(sorted.length > 0 ? sorted[0].id : null);
    } catch (err) {
      console.error("Error fetching content blocks for sort:", err);
      setBlocks([]);
      setSelectedBlockId(null);
    } finally {
      setLoadingBlocks(false);
    }
  };

  useEffect(() => {
    fetchBlocksForHeading(selectedHeadingId);
  }, [selectedHeadingId, activeUserId]);

  const selectedIndex = blocks.findIndex((b) => b.id === selectedBlockId);

  const moveSelected = (direction: "up" | "down") => {
    if (selectedIndex === -1) return;
    const targetIndex = direction === "up" ? selectedIndex - 1 : selectedIndex + 1;
    if (targetIndex < 0 || targetIndex >= blocks.length) return;

    const updated = [...blocks];
    const [moved] = updated.splice(selectedIndex, 1);
    updated.splice(targetIndex, 0, moved);

    const reindexed = updated.map((item, idx) => ({
      ...item,
      sort_order: idx + 1,
    }));

    setBlocks(reindexed);
    setHasChanges(true);
  };

  const handleSaveOrder = async () => {
    if (blocks.length === 0 || !hasChanges) return;
    setSaving(true);

    try {
      const payload = {
        items: blocks.map((item, index) => ({
          id: item.id,
          sort_order: index + 1,
        })),
      };

      const res = await fetch("/api/workspace/contents/sort", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to save content order");
      }

      setHasChanges(false);
      alert("Content blocks order saved successfully!");
      await fetchBlocksForHeading(selectedHeadingId);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to save content order";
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

  const selectedHeadingObj = headings.find(
    (h) => (h.id ?? h.heading_id)?.toString() === selectedHeadingId
  );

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
                Sort Content Blocks
              </h1>
            </div>
            <p
              className="text-sm ml-13 font-medium"
              style={{ color: "var(--color-ink-soft)" }}
            >
              Select a book, chapter, and heading, arrange content blocks with Up and Down, and save the order
            </p>
          </div>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">

          {/* LEFT: Ordered Content Blocks Box */}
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
                <span
                  dir="auto"
                  className="text-sm font-bold truncate"
                  style={{ color: "var(--color-ink)" }}
                >
                  {selectedHeadingObj ? selectedHeadingObj.title : "Select a heading"}
                </span>
              </div>

              {selectedHeadingId && (
                <span
                  className="text-xs font-bold rounded-[var(--radius-pill)] px-3 py-1 shrink-0"
                  style={{
                    background: "var(--color-surface-raised)",
                    color: "var(--color-ink-soft)",
                    border: "1px solid var(--color-border)",
                  }}
                >
                  {blocks.length} {blocks.length === 1 ? "block" : "blocks"}
                </span>
              )}
            </div>

            <div className="max-h-[480px] overflow-y-auto">
              {!selectedHeadingId ? (
                <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
                  <div
                    className="w-14 h-14 rounded-[var(--radius-lg)] flex items-center justify-center mb-3"
                    style={{ background: "var(--color-surface-raised)" }}
                  >
                    <FileText size={24} style={{ color: "var(--color-ink-faint)" }} />
                  </div>
                  <p className="text-sm font-semibold mb-1" style={{ color: "var(--color-ink-soft)" }}>
                    No heading selected
                  </p>
                  <p className="text-xs font-medium" style={{ color: "var(--color-ink-faint)" }}>
                    Choose a book, chapter, and heading on the right to load its content blocks
                  </p>
                </div>
              ) : loadingBlocks ? (
                <div
                  className="py-16 text-center text-sm font-medium"
                  style={{ color: "var(--color-ink-faint)" }}
                >
                  Loading content blocks...
                </div>
              ) : blocks.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
                  <div
                    className="w-14 h-14 rounded-[var(--radius-lg)] flex items-center justify-center mb-3"
                    style={{ background: "var(--color-surface-raised)" }}
                  >
                    <FileText size={24} style={{ color: "var(--color-ink-faint)" }} />
                  </div>
                  <p className="text-sm font-semibold mb-1" style={{ color: "var(--color-ink-soft)" }}>
                    No content blocks in this heading
                  </p>
                  <p className="text-xs font-medium" style={{ color: "var(--color-ink-faint)" }}>
                    Select another heading or add blocks first
                  </p>
                </div>
              ) : (
                blocks.map((block, index) => {
                  const isSelected = selectedBlockId === block.id;
                  const displayOrder = index + 1;
                  const textSnippet = stripHtmlPreview(block.content_text);

                  return (
                    <button
                      key={block.id}
                      type="button"
                      onClick={() => setSelectedBlockId(block.id)}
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
                        {block.sub_heading ? (
                          <p
                            dir="auto"
                            className="text-sm font-bold truncate"
                            style={{
                              color: isSelected ? "var(--color-accent-dark)" : "var(--color-ink)",
                            }}
                          >
                            {block.sub_heading}
                          </p>
                        ) : (
                          <p
                            className="text-xs font-semibold uppercase tracking-wide"
                            style={{
                              color: isSelected ? "var(--color-accent-dark)" : "var(--color-ink-soft)",
                            }}
                          >
                            Paragraph Block #{displayOrder}
                          </p>
                        )}

                        <p
                          dir="auto"
                          className="text-xs font-medium mt-0.5 truncate"
                          style={{ color: "var(--color-ink-faint)" }}
                        >
                          {textSnippet || "(Image / empty block)"}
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

          {/* RIGHT: Book + Chapter + Heading Selectors + Up / Down + Save Panel */}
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
                  htmlFor="sort-content-book"
                  className="block text-xs font-bold uppercase tracking-wider mb-1.5"
                  style={{ color: "var(--color-ink-soft)" }}
                >
                  Book <span style={{ color: "var(--color-accent-dark)" }}>*</span>
                </label>
                <select
                  id="sort-content-book"
                  disabled={loadingBooks}
                  value={selectedBookId}
                  onChange={(e) => setSelectedBookId(e.target.value)}
                  className="w-full text-sm rounded-[var(--radius-md)] px-4 py-2.5 focus:outline-none transition-all disabled:opacity-50"
                  style={fieldStyle}
                  onFocus={focusField}
                  onBlur={blurField}
                >
                  <option value="">-- Choose a book --</option>
                  {books.map((b) => {
                    const id = b.book_id ?? b.id;
                    return (
                      <option key={id} value={id}>
                        {b.title}
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* Chapter Select */}
              <div>
                <label
                  htmlFor="sort-content-chapter"
                  className="block text-xs font-bold uppercase tracking-wider mb-1.5"
                  style={{ color: "var(--color-ink-soft)" }}
                >
                  Chapter <span style={{ color: "var(--color-accent-dark)" }}>*</span>
                </label>
                <select
                  id="sort-content-chapter"
                  disabled={!selectedBookId || loadingChapters}
                  value={selectedChapterId}
                  onChange={(e) => setSelectedChapterId(e.target.value)}
                  className="w-full text-sm rounded-[var(--radius-md)] px-4 py-2.5 focus:outline-none transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  style={fieldStyle}
                  onFocus={focusField}
                  onBlur={blurField}
                >
                  <option value="">-- Choose a chapter --</option>
                  {chapters.map((c) => {
                    const id = c.id ?? c.chapter_id;
                    return (
                      <option key={id} value={id}>
                        {c.title}
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* Heading Select */}
              <div>
                <label
                  htmlFor="sort-content-heading"
                  className="block text-xs font-bold uppercase tracking-wider mb-1.5"
                  style={{ color: "var(--color-ink-soft)" }}
                >
                  Heading <span style={{ color: "var(--color-accent-dark)" }}>*</span>
                </label>
                <select
                  id="sort-content-heading"
                  disabled={!selectedChapterId || loadingHeadings}
                  value={selectedHeadingId}
                  onChange={(e) => setSelectedHeadingId(e.target.value)}
                  className="w-full text-sm rounded-[var(--radius-md)] px-4 py-2.5 focus:outline-none transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  style={fieldStyle}
                  onFocus={focusField}
                  onBlur={blurField}
                >
                  <option value="">-- Choose a heading --</option>
                  {headings.map((h) => {
                    const id = h.id ?? h.heading_id;
                    return (
                      <option key={id} value={id}>
                        {h.title}
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* Up / Down Buttons */}
              <div>
                <p
                  className="block text-xs font-bold uppercase tracking-wider mb-1.5"
                  style={{ color: "var(--color-ink-soft)" }}
                >
                  Move Selected Block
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
                    disabled={saving || selectedIndex === -1 || selectedIndex >= blocks.length - 1}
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
                disabled={saving || !hasChanges || blocks.length === 0}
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
                Click a block on the left, move it up or down, then click Save order.
              </p>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}