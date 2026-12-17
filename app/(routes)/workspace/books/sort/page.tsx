"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowUp, ArrowDown, Save, Layers, BookOpen, CheckCircle2 } from "lucide-react";

type SeriesOption = {
  id: number;
  title: string;
};

type SortableBook = {
  id: number;
  title: string;
  sort_order: number;
  status?: string | null;
  series_id?: number | null;
};

export default function SortBooksPage() {
  const router = useRouter();
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeUserId, setActiveUserId] = useState<number | null>(null);

  const [seriesList, setSeriesList] = useState<SeriesOption[]>([]);
  const [selectedSeriesId, setSelectedSeriesId] = useState<string>("");

  const [books, setBooks] = useState<SortableBook[]>([]);
  const [selectedBookId, setSelectedBookId] = useState<number | null>(null);

  const [loadingSeries, setLoadingSeries] = useState(false);
  const [loadingBooks, setLoadingBooks] = useState(false);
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
    setLoadingSeries(true);

    fetch(`/api/workspace/series?userId=${activeUserId}`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        const list = Array.isArray(data) ? data : [];
        setSeriesList(list);
      })
      .catch((err) => console.error("Error fetching series:", err))
      .finally(() => setLoadingSeries(false));
  }, [activeUserId]);

  const fetchBooksForSeries = async (seriesId: string) => {
    if (!activeUserId || !seriesId) {
      setBooks([]);
      setSelectedBookId(null);
      setHasChanges(false);
      return;
    }

    setLoadingBooks(true);
    setHasChanges(false);
    try {
      const query =
        seriesId === "ALL"
          ? `/api/workspace/books?userId=${activeUserId}`
          : `/api/workspace/books?userId=${activeUserId}&seriesId=${seriesId}`;

      const res = await fetch(query);
      if (!res.ok) throw new Error("Failed to load books");
      const data = await res.json();
      const list: SortableBook[] = Array.isArray(data) ? data : [];

      const sorted = [...list].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
      setBooks(sorted);
      setSelectedBookId(sorted.length > 0 ? sorted[0].id : null);
    } catch (err) {
      console.error("Error fetching books for sort:", err);
      setBooks([]);
      setSelectedBookId(null);
    } finally {
      setLoadingBooks(false);
    }
  };

  useEffect(() => {
    fetchBooksForSeries(selectedSeriesId);
  }, [selectedSeriesId, activeUserId]);

  const selectedIndex = books.findIndex((b) => b.id === selectedBookId);

  const moveSelected = (direction: "up" | "down") => {
    if (selectedIndex === -1) return;
    const targetIndex = direction === "up" ? selectedIndex - 1 : selectedIndex + 1;
    if (targetIndex < 0 || targetIndex >= books.length) return;

    const updated = [...books];
    const [moved] = updated.splice(selectedIndex, 1);
    updated.splice(targetIndex, 0, moved);

    const reindexed = updated.map((item, idx) => ({
      ...item,
      sort_order: idx + 1,
    }));

    setBooks(reindexed);
    setHasChanges(true);
  };

  const handleSaveOrder = async () => {
    if (books.length === 0 || !hasChanges) return;
    setSaving(true);

    try {
      const payload = {
        items: books.map((item, index) => ({
          id: item.id,
          sort_order: index + 1,
        })),
      };

      const res = await fetch("/api/workspace/books/sort", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to save sort order");
      }

      setHasChanges(false);
      alert("Book order saved successfully!");
      await fetchBooksForSeries(selectedSeriesId);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to save sort order";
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

  const selectedSeriesObj = seriesList.find((s) => s.id.toString() === selectedSeriesId);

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
                <BookOpen size={20} />
              </div>
              <h1
                className="text-2xl font-black tracking-tight"
                style={{ color: "var(--color-ink)" }}
              >
                Sort Books
              </h1>
            </div>
            <p
              className="text-sm ml-13 font-medium"
              style={{ color: "var(--color-ink-soft)" }}
            >
              Select a series, arrange books with Up and Down, and save the order
            </p>
          </div>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">

          {/* LEFT: Ordered Books Box */}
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
                  {selectedSeriesId === "ALL"
                    ? "All Books"
                    : selectedSeriesObj
                    ? selectedSeriesObj.title
                    : "Select a series"}
                </span>
              </div>

              {selectedSeriesId && (
                <span
                  className="text-xs font-bold rounded-[var(--radius-pill)] px-3 py-1 shrink-0"
                  style={{
                    background: "var(--color-surface-raised)",
                    color: "var(--color-ink-soft)",
                    border: "1px solid var(--color-border)",
                  }}
                >
                  {books.length} {books.length === 1 ? "book" : "books"}
                </span>
              )}
            </div>

            <div className="max-h-[440px] overflow-y-auto">
              {!selectedSeriesId ? (
                <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
                  <div
                    className="w-14 h-14 rounded-[var(--radius-lg)] flex items-center justify-center mb-3"
                    style={{ background: "var(--color-surface-raised)" }}
                  >
                    <Layers size={24} style={{ color: "var(--color-ink-faint)" }} />
                  </div>
                  <p className="text-sm font-semibold mb-1" style={{ color: "var(--color-ink-soft)" }}>
                    No series selected
                  </p>
                  <p className="text-xs font-medium" style={{ color: "var(--color-ink-faint)" }}>
                    Choose a series on the right to load its books in order
                  </p>
                </div>
              ) : loadingBooks ? (
                <div
                  className="py-16 text-center text-sm font-medium"
                  style={{ color: "var(--color-ink-faint)" }}
                >
                  Loading books...
                </div>
              ) : books.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
                  <div
                    className="w-14 h-14 rounded-[var(--radius-lg)] flex items-center justify-center mb-3"
                    style={{ background: "var(--color-surface-raised)" }}
                  >
                    <BookOpen size={24} style={{ color: "var(--color-ink-faint)" }} />
                  </div>
                  <p className="text-sm font-semibold mb-1" style={{ color: "var(--color-ink-soft)" }}>
                    No books in this series
                  </p>
                  <p className="text-xs font-medium" style={{ color: "var(--color-ink-faint)" }}>
                    Select another series or add books first
                  </p>
                </div>
              ) : (
                books.map((book, index) => {
                  const isSelected = selectedBookId === book.id;
                  const displayOrder = index + 1;
                  return (
                    <button
                      key={book.id}
                      type="button"
                      onClick={() => setSelectedBookId(book.id)}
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
                          {book.title}
                        </p>
                        <p
                          className="text-xs font-medium mt-0.5"
                          style={{ color: "var(--color-ink-faint)" }}
                        >
                          Order #{displayOrder}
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

          {/* RIGHT: Series Selector + Up / Down + Save Panel */}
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
              {/* Series Select */}
              <div>
                <label
                  htmlFor="sort-series-select"
                  className="block text-xs font-bold uppercase tracking-wider mb-1.5"
                  style={{ color: "var(--color-ink-soft)" }}
                >
                  Series <span style={{ color: "var(--color-accent-dark)" }}>*</span>
                </label>
                <select
                  id="sort-series-select"
                  disabled={loadingSeries}
                  value={selectedSeriesId}
                  onChange={(e) => setSelectedSeriesId(e.target.value)}
                  className="w-full text-sm rounded-[var(--radius-md)] px-4 py-2.5 focus:outline-none transition-all disabled:opacity-50"
                  style={fieldStyle}
                  onFocus={focusField}
                  onBlur={blurField}
                >
                  <option value="">-- Choose a series --</option>
                  <option value="ALL">All Books</option>
                  {seriesList.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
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
                  Move Selected Book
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
                    disabled={saving || selectedIndex === -1 || selectedIndex >= books.length - 1}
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
                disabled={saving || !hasChanges || books.length === 0}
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
                Click a book on the left, move it up or down, then click Save order.
              </p>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}