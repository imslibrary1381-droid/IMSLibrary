"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Plus, Layers, Edit3, Trash2, RefreshCw, X, RotateCcw } from "lucide-react";

type SeriesItem = {
  id: number;
  title: string;
  description: string | null;
  status: string | null;
  user_id: number;
  deleted_at?: string | null;
};

export default function SeriesPage() {
  const router = useRouter();
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeUserId, setActiveUserId] = useState<number | null>(null);

  const [seriesList, setSeriesList] = useState<SeriesItem[]>([]);
  const [deletedSeries, setDeletedSeries] = useState<SeriesItem[]>([]);
  const [showRecycleBin, setShowRecycleBin] = useState(false);

  const [listLoading, setListLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [restoringId, setRestoringId] = useState<number | null>(null);
  const [editingSeriesId, setEditingSeriesId] = useState<number | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<"A" | "P">("A");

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

  const fetchSeries = async (userId: number) => {
    setListLoading(true);
    try {
      const res = await fetch(`/api/workspace/series?userId=${userId}`);
      if (!res.ok) throw new Error("Failed to load series");
      const data = await res.json();
      setSeriesList(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Error fetching series:", err);
    } finally {
      setListLoading(false);
    }
  };

  const fetchDeletedSeries = async (userId: number) => {
    try {
      const res = await fetch(`/api/workspace/series?userId=${userId}&deleted=true`);
      if (!res.ok) throw new Error("Failed to load deleted series");
      const data = await res.json();
      setDeletedSeries(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Error fetching deleted series:", err);
    }
  };

  useEffect(() => {
    if (activeUserId) {
      fetchSeries(activeUserId);
      fetchDeletedSeries(activeUserId);
    }
  }, [activeUserId]);

  const resetForm = () => {
    setEditingSeriesId(null);
    setTitle("");
    setDescription("");
    setStatus("A");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeUserId || !title.trim()) return;
    setLoading(true);

    try {
      if (editingSeriesId) {
        const res = await fetch("/api/workspace/series", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: editingSeriesId,
            title: title.trim(),
            description: description.trim(),
            status,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Failed to update series");
        }

        setSeriesList((prev) => prev.map((s) => (s.id === editingSeriesId ? data : s)));
        resetForm();
        alert("Series updated successfully!");
      } else {
        const res = await fetch("/api/workspace/series", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userId: activeUserId,
            title: title.trim(),
            description: description.trim(),
            status,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Failed to create series");
        }

        setSeriesList((prev) => [...prev, data]);
        resetForm();
        alert("Series added successfully!");
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "An error occurred";
      alert(message);
    } finally {
      setLoading(false);
    }
  };

  const handleEditClick = (item: SeriesItem) => {
    setShowRecycleBin(false);
    setEditingSeriesId(item.id);
    setTitle(item.title);
    setDescription(item.description || "");
    setStatus(item.status === "P" ? "P" : "A");
  };

  const handleCancelEdit = () => {
    resetForm();
  };

  const handleDelete = async () => {
    if (!editingSeriesId || !activeUserId) return;
    if (!confirm("Move this series to deleted items? You can restore it later.")) return;

    setDeleting(true);
    try {
      const res = await fetch(`/api/workspace/series?id=${editingSeriesId}`, {
        method: "DELETE",
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to delete series");
      }

      setSeriesList((prev) => prev.filter((s) => s.id !== editingSeriesId));
      resetForm();
      fetchDeletedSeries(activeUserId);
      alert("Series moved to deleted items!");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to delete series";
      alert(message);
    } finally {
      setDeleting(false);
    }
  };

  const handleRestore = async (seriesId: number) => {
    if (!activeUserId) return;
    setRestoringId(seriesId);
    try {
      const res = await fetch("/api/workspace/series", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: seriesId }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to restore series");
      }

      setDeletedSeries((prev) => prev.filter((s) => s.id !== seriesId));
      fetchSeries(activeUserId);
      alert(`"${data.title}" restored!`);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to restore series";
      alert(message);
    } finally {
      setRestoringId(null);
    }
  };

  const isEditing = editingSeriesId !== null;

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

  const focusField = (
    e: React.FocusEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    e.currentTarget.style.borderColor = "var(--color-primary)";
    e.currentTarget.style.boxShadow = "0 0 0 3px var(--color-primary-tint)";
  };

  const blurField = (
    e: React.FocusEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    e.currentTarget.style.borderColor = "var(--color-border)";
    e.currentTarget.style.boxShadow = "none";
  };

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
                <Layers size={20} />
              </div>
              <h1
                className="text-2xl font-black tracking-tight"
                style={{ color: "var(--color-ink)" }}
              >
                Series
              </h1>
            </div>
            <p
              className="text-sm ml-13 font-medium"
              style={{ color: "var(--color-ink-soft)" }}
            >
              Group and organize related books into series
            </p>
          </div>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">

          {/* LEFT: Series List or Recycle Bin */}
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
                  <Layers size={16} style={{ color: "var(--color-accent)" }} className="shrink-0" />
                )}
                <span className="text-sm font-bold truncate" style={{ color: "var(--color-ink)" }}>
                  {showRecycleBin ? "Recycle Bin" : "Your series"}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span
                  className="text-xs font-bold rounded-[var(--radius-pill)] px-3 py-1"
                  style={{
                    background: "var(--color-surface-raised)",
                    color: "var(--color-ink-soft)",
                    border: "1px solid var(--color-border)",
                  }}
                >
                  {showRecycleBin
                    ? `${deletedSeries.length} deleted`
                    : `${seriesList.length} ${seriesList.length === 1 ? "series" : "series"}`}
                </span>

                <button
                  type="button"
                  onClick={() => {
                    const next = !showRecycleBin;
                    setShowRecycleBin(next);
                    if (next && activeUserId) fetchDeletedSeries(activeUserId);
                  }}
                  title={showRecycleBin ? "Back to active series" : "Open Recycle Bin"}
                  aria-label={showRecycleBin ? "Back to active series" : "Open Recycle Bin"}
                  className="w-8 h-8 rounded-[var(--radius-md)] flex items-center justify-center transition-all cursor-pointer relative"
                  style={{
                    background: showRecycleBin ? "var(--color-primary-tint)" : "var(--color-surface-raised)",
                    border: `1.5px solid ${showRecycleBin ? "var(--color-primary)" : "var(--color-border)"}`,
                    color: showRecycleBin ? "var(--color-primary-dark)" : "var(--color-ink-soft)",
                  }}
                >
                  <Trash2 size={14} />
                  {!showRecycleBin && deletedSeries.length > 0 && (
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
                deletedSeries.length === 0 ? (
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
                      Deleted series appear here so you can restore them anytime
                    </p>
                  </div>
                ) : (
                  deletedSeries.map((item) => {
                    const isRestoring = restoringId === item.id;
                    return (
                      <div
                        key={item.id}
                        className="flex items-center gap-4 px-5 py-3.5 transition-colors"
                        style={{ borderBottom: "1px solid var(--color-border)" }}
                      >
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold truncate" style={{ color: "var(--color-ink)" }}>
                            {item.title}
                          </p>
                          {item.description && (
                            <p
                              className="text-xs font-medium mt-0.5 truncate"
                              style={{ color: "var(--color-ink-faint)" }}
                            >
                              {item.description}
                            </p>
                          )}
                        </div>

                        <button
                          type="button"
                          disabled={isRestoring}
                          onClick={() => handleRestore(item.id)}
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
              ) : listLoading ? (
                <div
                  className="py-16 text-center text-sm font-medium"
                  style={{ color: "var(--color-ink-faint)" }}
                >
                  Loading series...
                </div>
              ) : seriesList.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
                  <div
                    className="w-14 h-14 rounded-[var(--radius-lg)] flex items-center justify-center mb-3"
                    style={{ background: "var(--color-surface-raised)" }}
                  >
                    <Layers size={24} style={{ color: "var(--color-ink-faint)" }} />
                  </div>
                  <p className="text-sm font-semibold mb-1" style={{ color: "var(--color-ink-soft)" }}>
                    No series yet
                  </p>
                  <p className="text-xs font-medium" style={{ color: "var(--color-ink-faint)" }}>
                    Create your first series using the form →
                  </p>
                </div>
              ) : (
                seriesList.map((item) => {
                  const isCurrent = editingSeriesId === item.id;
                  return (
                    <div
                      key={item.id}
                      className="flex items-center gap-4 px-5 py-3.5 group transition-colors"
                      style={{
                        background: isCurrent ? "var(--color-primary-tint)" : "transparent",
                        borderBottom: "1px solid var(--color-border)",
                      }}
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p
                            className="text-sm font-bold truncate"
                            style={{
                              color: isCurrent ? "var(--color-accent-dark)" : "var(--color-ink)",
                            }}
                          >
                            {item.title}
                          </p>
                          <span
                            className="text-[10px] font-bold px-2 py-0.5 rounded-[var(--radius-sm)] shrink-0"
                            style={{
                              background: "var(--color-surface-raised)",
                              color: "var(--color-ink-soft)",
                              border: "1px solid var(--color-border)",
                            }}
                          >
                            {item.status === "P" ? "Private" : "Active"}
                          </span>
                        </div>
                        {item.description && (
                          <p
                            className="text-xs font-medium mt-0.5 truncate"
                            style={{ color: "var(--color-ink-faint)" }}
                          >
                            {item.description}
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleEditClick(item)}
                        aria-label={`Edit ${item.title}`}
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
                  {isEditing ? "Edit series" : "Add new series"}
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
              {/* Series Title */}
              <div>
                <label
                  htmlFor="series-title"
                  className="block text-xs font-bold uppercase tracking-wider mb-1.5"
                  style={{ color: "var(--color-ink-soft)" }}
                >
                  Series Title <span style={{ color: "var(--color-accent-dark)" }}>*</span>
                </label>
                <input
                  id="series-title"
                  required
                  type="text"
                  dir="auto"
                  placeholder="e.g., Prophets & History"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full text-sm rounded-[var(--radius-md)] px-4 py-2.5 focus:outline-none transition-all"
                  style={fieldStyle}
                  onFocus={focusField}
                  onBlur={blurField}
                />
              </div>

              {/* Description */}
              <div>
                <label
                  htmlFor="series-description"
                  className="block text-xs font-bold uppercase tracking-wider mb-1.5"
                  style={{ color: "var(--color-ink-soft)" }}
                >
                  Description
                </label>
                <textarea
                  id="series-description"
                  rows={3}
                  dir="auto"
                  placeholder="Optional summary of this series..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full text-sm rounded-[var(--radius-md)] px-4 py-2.5 focus:outline-none transition-all resize-none"
                  style={fieldStyle}
                  onFocus={focusField}
                  onBlur={blurField}
                />
              </div>

              {/* Status LOV */}
              <div>
                <label
                  htmlFor="series-status"
                  className="block text-xs font-bold uppercase tracking-wider mb-1.5"
                  style={{ color: "var(--color-ink-soft)" }}
                >
                  Status
                </label>
                <select
                  id="series-status"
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
                disabled={loading || deleting || !title.trim()}
                className="w-full py-2.5 px-4 rounded-[var(--radius-pill)] text-sm font-bold transition-all cursor-pointer disabled:opacity-50 mt-1"
                style={{
                  background: isEditing ? "var(--color-accent-dark)" : "var(--color-ink)",
                  color: "var(--color-surface)",
                }}
                onMouseEnter={(e) => {
                  if (!loading && !deleting && title.trim()) {
                    e.currentTarget.style.background = "var(--color-primary-dark)";
                  }
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = isEditing ? "var(--color-accent-dark)" : "var(--color-ink)";
                }}
              >
                {loading ? "Saving..." : isEditing ? "Save changes" : "Add series"}
              </button>

              {/* Soft Delete Button */}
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
                  {deleting ? "Deleting..." : "Delete series"}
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
          </div>

        </div>
      </div>
    </div>
  );
}