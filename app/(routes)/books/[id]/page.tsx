"use client";

import { useEffect, useState, use, useMemo, useRef } from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import { useSearchParams } from "next/navigation"; // 🎯 Added to securely extract deep-linked parameters
import { 
  BookOpen, Bookmark, Layers, X, FileText, ChevronDown, ChevronUp, ChevronRight, 
  ZoomIn, ZoomOut, Maximize2, Type, AlignLeft, Sun, Moon, Compass, Loader2 ,Settings, Check
} from "lucide-react";

interface PageProps {
  params: Promise<{ id: string }>;
}

// ═══════════════════════════════════════════════════════════════════════════
// 📖 A4 PAGINATION ENGINE
// Every page is a FIXED logical A4 sheet (794 x 1123 px = A4 @ 96dpi).
// Text/images are measured in a hidden sandbox of the exact same width, and a
// page is filled until the next piece would overflow. A paragraph that does not
// fit is cut at a word boundary, so its remaining lines continue on the next
// page - exactly like a printed book. Page numbers are therefore identical on
// every device because the logical page never changes (only its zoom does).
// ═══════════════════════════════════════════════════════════════════════════
const PAGE_W = 794;
const PAGE_H = 1123;
const PAD_X = 30;
const PAD_TOP = 96;
const PAD_BOTTOM = 72;
const CONTENT_W = PAGE_W - PAD_X * 2; // 650
const CONTENT_H = PAGE_H - PAD_TOP - PAD_BOTTOM; // 947
const BODY_FONT_PX = 18;
const BODY_LINE_HEIGHT = 1.9;
const LINE_PX = BODY_FONT_PX * BODY_LINE_HEIGHT;

// Reader-comfort settings. They only change how the SAME page is displayed (size / spacing / width);
// they never change which words sit on which page.
const LINE_HEIGHT_MAP = { normal: 1.6, relaxed: 1.9, loose: 2.2 } as const;
const WIDTH_FACTOR = { narrow: 0.85, default: 1, wide: 1.2 } as const;
const REF_LH = { tight: 1.35, normal: 1.6, loose: 1.9 } as const;

const BOOK_CSS = `
.bk-sheet{position:relative;box-sizing:border-box;overflow:hidden;background:var(--color-surface-raised);border:1px solid var(--color-border);border-radius:8px;box-shadow:0 10px 30px -12px rgba(15,23,42,.28)}
.bk-header{position:absolute;top:22px;left:${PAD_X}px;right:${PAD_X}px;display:flex;align-items:center;justify-content:space-between;gap:16px;font-size:12px;line-height:1.4;color:#94a3b8}
.bk-header-side{flex:1 1 0;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:600;letter-spacing:.02em;text-align:left}
.bk-header-side.end{text-align:right}
.bk-pagebox{display:flex;align-items:center;gap:6px;flex:0 0 auto;font-size:13px;color:#64748b;font-variant-numeric:tabular-nums}
.bk-pagebox input{width:48px;height:26px;text-align:center;border:1px solid #cbd5e1;border-radius:6px;background:transparent;color:inherit;font:inherit;outline:none}
.bk-pagebox input:focus{border-color:#2563eb;box-shadow:0 0 0 2px rgba(37,99,235,.22)}
.bk-chapter{position:absolute;top:60px;left:${PAD_X}px;right:${PAD_X}px;text-align:center;font-size:11.5px;letter-spacing:.14em;text-transform:uppercase;color:#94a3b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bk-rule{position:absolute;top:86px;left:${PAD_X}px;right:${PAD_X}px;border-top:1px solid var(--color-border)}
.bk-content{box-sizing:border-box;font-size:${BODY_FONT_PX}px;line-height:${BODY_LINE_HEIGHT};display:flow-root;overflow-wrap:anywhere;word-break:break-word}
.bk-content *{box-sizing:border-box}
.bk-article{margin:0 0 22px 0;scroll-margin-top:16px}
.bk-content > .bk-article:last-child{margin-bottom:0}
.bk-head{border-bottom:1px solid var(--color-border);padding-bottom:6px;margin-bottom:14px}
.bk-title{display:flex;align-items:center;gap:8px;margin:0;font-size:20px;line-height:1.5;font-weight:800;letter-spacing:-.01em;color:var(--color-heading)}
.bk-head-bar{display:inline-block;width:6px;height:20px;border-radius:9999px;background:#2563eb;flex-shrink:0}
.bk-flow > *{margin:0 0 14px 0}
.bk-flow > :last-child{margin-bottom:0}
.bk-flow p{text-align:justify}
.bk-flow > .bk-sub{margin:8px 0 10px 0;font-size:19px;font-weight:700;line-height:1.6;color:var(--color-heading);scroll-margin-top:16px}
 .ref-deck,.ref-deck *{line-height:var(--ref-lh,1.6) !important}
 .ref-deck [class~="text-xs"]{font-size:calc(12px * var(--ref-fs,1)) !important}
 .ref-deck [class~="text-[13px]"]{font-size:calc(13px * var(--ref-fs,1)) !important}
 .ref-deck [class~="text-[10px]"]{font-size:calc(10px * var(--ref-fs,1)) !important}
.bk-flow img{max-width:100%;max-height:640px;width:auto;height:auto;object-fit:contain;display:block;margin-left:auto;margin-right:auto}
.bk-flow table{max-width:100%}
.bk-flow pre{white-space:pre-wrap}
.no-scrollbar{-ms-overflow-style:none;scrollbar-width:none}
.no-scrollbar::-webkit-scrollbar{display:none}
`;

const ensureBookStyles = () => {
  let tag = document.getElementById("bk-styles") as HTMLStyleElement | null;
  if (!tag) {
    tag = document.createElement("style");
    tag.id = "bk-styles";
    document.head.appendChild(tag);
  }
  if (tag.textContent !== BOOK_CSS) tag.textContent = BOOK_CSS;
};

type ImgDims = Map<string, { w: number; h: number }>;
type PageSection = { heading: any; continuation: boolean; pieces: string[] };
type BookPage = { pageIndex: number; chapterTitle: string; sections: PageSection[] };

// Images must have known sizes BEFORE measuring, otherwise they measure 0px tall.
const IMG_DIM_CACHE = new Map<string, { w: number; h: number }>();

const preloadImageDims = async (chapters: any[]): Promise<ImgDims> => {
  const srcs = new Set<string>();
  chapters.forEach((ch: any) =>
    (ch.headings || []).forEach((hd: any) =>
      (hd.contents || []).forEach((b: any) => {
        const html: string = b.content_text || "";
        if (!html.includes("<img")) return;
        new DOMParser()
          .parseFromString(html, "text/html")
          .querySelectorAll("img")
          .forEach((i) => {
            const s = i.getAttribute("src");
            if (s) srcs.add(s);
          });
      })
    )
  );

  await Promise.all(
    Array.from(srcs)
      .filter((s) => !IMG_DIM_CACHE.has(s))
      .map(
        (src) =>
          new Promise<void>((resolve) => {
            const img = new Image();
            let done = false;
            const finish = (ok: boolean) => {
              if (done) return;
              done = true;
              if (ok && img.naturalWidth) IMG_DIM_CACHE.set(src, { w: img.naturalWidth, h: img.naturalHeight });
              resolve();
            };
            img.onload = () => finish(true);
            img.onerror = () => finish(false);
            setTimeout(() => finish(false), 8000);
            img.src = src;
          })
      )
  );

  const out: ImgDims = new Map();
  IMG_DIM_CACHE.forEach((v, k) => out.set(k, v));
  return out;
};

const DIR_TARGETS = "p,h1,h2,h3,h4,h5,h6,li,blockquote,div";
const INLINE_TAGS = new Set(["A", "B", "I", "U", "EM", "STRONG", "SPAN", "SMALL", "SUP", "SUB", "MARK", "CODE", "BR", "FONT", "ABBR", "S", "DEL", "INS"]);

const normalizePiece = (el: HTMLElement, dims: ImgDims) => {
  // Urdu/Arabic paragraphs must be RTL, English LTR → let the browser detect per paragraph
  [el, ...Array.from(el.querySelectorAll<HTMLElement>(DIR_TARGETS))].forEach((t) => {
    if (t.matches(DIR_TARGETS) && !t.hasAttribute("dir")) t.setAttribute("dir", "auto");
  });
  // Give every <img> its natural width/height so layout is stable before it loads
  const imgs: HTMLImageElement[] = el.tagName === "IMG" ? [el as HTMLImageElement] : [];
  el.querySelectorAll("img").forEach((i) => imgs.push(i));
  imgs.forEach((img) => {
    const d = dims.get(img.getAttribute("src") || "");
    if (d && !img.getAttribute("width") && !img.getAttribute("height")) {
      img.setAttribute("width", String(d.w));
      img.setAttribute("height", String(d.h));
    }
  });
};

const BLOCK_WRAPPERS = new Set(["DIV", "SECTION", "ARTICLE", "MAIN"]);

// a wrapper that only holds other blocks is "opened", so its children can flow across pages one by one
const isPureContainer = (el: Element) =>
  el.children.length > 0 &&
  !Array.from(el.childNodes).some((n) => n.nodeType === Node.TEXT_NODE && (n.textContent || "").trim() !== "") &&
  Array.from(el.children).some((c) => !INLINE_TAGS.has(c.tagName));

const pushNodes = (nodes: Node[], dims: ImgDims, out: HTMLElement[], dir: string | null) => {
  let inlineBuf: Node[] = [];
  const flushInline = () => {
    if (!inlineBuf.length) return;
    const hasContent = inlineBuf.some((n) => n.nodeType === Node.ELEMENT_NODE || (n.textContent || "").trim() !== "");
    if (hasContent) {
      const p = document.createElement("p");
      if (dir) p.setAttribute("dir", dir);
      inlineBuf.forEach((n) => p.appendChild(document.importNode(n, true)));
      normalizePiece(p, dims);
      out.push(p);
    }
    inlineBuf = [];
  };

  nodes.forEach((node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      inlineBuf.push(node);
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      const elNode = node as Element;
      const tag = elNode.tagName;
      if (tag === "SCRIPT" || tag === "STYLE") return;
      if (INLINE_TAGS.has(tag)) {
        inlineBuf.push(node);
      } else if (BLOCK_WRAPPERS.has(tag) && isPureContainer(elNode)) {
        flushInline();
        pushNodes(Array.from(elNode.childNodes), dims, out, elNode.getAttribute("dir") || dir);
      } else {
        flushInline();
        const el = document.importNode(node, true) as HTMLElement;
        if (dir && !el.hasAttribute("dir")) el.setAttribute("dir", dir);
        normalizePiece(el, dims);
        out.push(el);
      }
    }
  });
  flushInline();
};

// Turns all content blocks of a heading into a flat list of top-level DOM pieces
// (sub-heading titles, paragraphs, images, lists...)
const headingToPieces = (heading: any, dims: ImgDims): HTMLElement[] => {
  const out: HTMLElement[] = [];
  (heading.contents || []).forEach((block: any) => {
    const sub = String(block.sub_heading || "").trim();
    if (sub) {
      const h = document.createElement("h4");
      h.className = "bk-sub";
      h.id = `sub-${block.id}`;
      h.setAttribute("data-sub-id", String(block.id));
      h.setAttribute("dir", "auto");
      h.textContent = sub;
      out.push(h);
    }
    const html: string = block.content_text || "";
    if (!html.trim()) return;
    const doc = new DOMParser().parseFromString(html, "text/html");
    pushNodes(Array.from(doc.body.childNodes), dims, out, null);
  });
  return out;
};

const isImageLike = (el: HTMLElement) =>
  el.tagName === "IMG" || (el.querySelector("img") !== null && (el.textContent || "").trim() === "");

// An image taller than the free space is shrunk to fit (if that keeps it reasonably big) instead of leaving a gap
const shrinkImageToFit = (el: HTMLElement, used: () => number): boolean => {
  const over = used() - CONTENT_H;
  const h = el.getBoundingClientRect().height;
  const target = h - over - 4;
  if (target < Math.max(220, h * 0.5)) return false;
  const imgs: HTMLElement[] = el.tagName === "IMG" ? [el] : Array.from(el.querySelectorAll<HTMLElement>("img"));
  imgs.forEach((i) => { i.style.maxHeight = `${Math.floor(target / imgs.length)}px`; });
  if (used() <= CONTENT_H) return true;
  imgs.forEach((i) => { i.style.maxHeight = ""; });
  return false;
};

// ── word-level splitting (so a long paragraph continues on the next page) ──
type BreakPoint = { node: Text; offset: number };

const collectBreaks = (el: HTMLElement): BreakPoint[] => {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const texts: Text[] = [];
  while (walker.nextNode()) texts.push(walker.currentNode as Text);

  const out: BreakPoint[] = [];
  texts.forEach((node, idx) => {
    const value = node.nodeValue || "";
    const re = /\s+/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(value))) {
      if (m.index === 0) continue;
      const offset = m.index + m[0].length;
      if (idx === texts.length - 1 && offset >= value.length) continue; // would leave an empty tail
      out.push({ node, offset });
    }
  });
  return out;
};

const cutAt = (el: HTMLElement, bp: BreakPoint) => {
  const r1 = document.createRange();
  r1.setStart(el, 0);
  r1.setEnd(bp.node, bp.offset);
  const r2 = document.createRange();
  r2.setStart(bp.node, bp.offset);
  r2.setEnd(el, el.childNodes.length);

  const head = el.cloneNode(false) as HTMLElement;
  head.appendChild(r1.cloneContents());
  const tail = el.cloneNode(false) as HTMLElement;
  tail.appendChild(r2.cloneContents());
  tail.removeAttribute("id");
  return { head, tail };
};

// Binary-search the largest number of words of `el` that still fits on the page.
const splitToFit = (el: HTMLElement, flow: HTMLElement, fits: () => boolean) => {
  if (!(el.textContent || "").trim()) return null;
  const breaks = collectBreaks(el);
  if (breaks.length === 0) return null;

  const test = (i: number) => {
    const { head } = cutAt(el, breaks[i]);
    flow.appendChild(head);
    const ok = fits();
    flow.removeChild(head);
    return ok;
  };

  if (!test(0)) return null;
  let lo = 0;
  let hi = breaks.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (test(mid)) lo = mid;
    else hi = mid - 1;
  }
  const parts = cutAt(el, breaks[lo]);
  parts.head.style.textAlignLast = "justify"; // full last line, like a printed page
  return parts;
};

const paginateBook = async (chapters: any[], isCancelled: () => boolean): Promise<BookPage[]> => {
  ensureBookStyles();
  if ((document as any).fonts?.ready) {
    try { await (document as any).fonts.ready; } catch { /* ignore */ }
  }
  const dims = await preloadImageDims(chapters);

  const sandbox = document.createElement("div");
  sandbox.className = "bk-content";
  sandbox.style.cssText = `position:absolute;left:-10000px;top:0;width:${CONTENT_W}px;visibility:hidden;pointer-events:none;`;
  document.body.appendChild(sandbox);

  const pages: BookPage[] = [];
  let chapterTitle = "";
  let sections: PageSection[] = [];
  let flow: HTMLElement | null = null;

  const used = () => sandbox.offsetHeight;
  const fits = () => used() <= CONTENT_H;
  const current = () => sections[sections.length - 1];

  const openSection = (heading: any, continuation: boolean) => {
    const art = document.createElement("article");
    art.className = "bk-article";
    if (!continuation) {
      const head = document.createElement("header");
      head.className = "bk-head";
      const h3 = document.createElement("h3");
      h3.className = "bk-title";
      h3.setAttribute("dir", "auto");
      const bar = document.createElement("span");
      bar.className = "bk-head-bar";
      h3.appendChild(bar);
      h3.appendChild(document.createTextNode(heading.title || ""));
      head.appendChild(h3);
      art.appendChild(head);
    }
    const f = document.createElement("div");
    f.className = "bk-flow public-reading-canvas-block";
    art.appendChild(f);
    sandbox.appendChild(art);
    sections.push({ heading, continuation, pieces: [] });
    flow = f;
  };

  const dropLastSection = () => {
    sandbox.lastElementChild?.remove();
    sections.pop();
    const last = sandbox.lastElementChild;
    flow = last ? (last.querySelector(".bk-flow") as HTMLElement) : null;
  };

  const flushPage = () => {
    if (sections.length) pages.push({ pageIndex: pages.length, chapterTitle, sections });
    sections = [];
    flow = null;
    sandbox.innerHTML = "";
  };

  try {
    for (const chapter of chapters) {
      chapterTitle = chapter.title || "";

      for (const heading of chapter.headings || []) {
        if (isCancelled()) return pages;
        const queue = headingToPieces(heading, dims);

        // heading header; never leave a heading alone at the bottom of a page
        openSection(heading, false);
        if (sections.length > 1 && CONTENT_H - used() < LINE_PX * 3) {
          dropLastSection();
          flushPage();
          openSection(heading, false);
        }

        while (queue.length) {
          const el = queue.shift()!;
          const isSub = el.classList.contains("bk-sub");
          flow!.appendChild(el);

          if (fits()) {
            // a sub-heading must never be the last thing on a page
            const atPageStart = sections.length === 1 && current().pieces.length === 0;
            if (isSub && !atPageStart && CONTENT_H - used() < LINE_PX * 3) {
              flow!.removeChild(el);
              flushPage();
              openSection(heading, true);
              queue.unshift(el);
              continue;
            }
            current().pieces.push(el.outerHTML);
            continue;
          }

          // image taller than the free space → shrink it to fit instead of leaving a big gap
          if (isImageLike(el) && shrinkImageToFit(el, used)) {
            current().pieces.push(el.outerHTML);
            continue;
          }
          flow!.removeChild(el);

          const free = CONTENT_H - used();
          const pageIsEmpty = sections.length === 1 && current().pieces.length === 0;

          // 1) cut the paragraph at a word boundary - rest goes to next page
          if (free >= LINE_PX * 2.2) {
            const parts = splitToFit(el, flow!, fits);
            if (parts) {
              flow!.appendChild(parts.head);
              current().pieces.push(parts.head.outerHTML);
              flushPage();
              openSection(heading, true);
              queue.unshift(parts.tail);
              continue;
            }
          }

          // 2) unsplittable piece on an empty page (huge table etc.) → place it anyway
          if (pageIsEmpty) {
            flow!.appendChild(el);
            current().pieces.push(el.outerHTML);
            continue;
          }

          // 3) continue on the next page - the heading itself STAYS on the page where it started
          flushPage();
          openSection(heading, true);
          queue.unshift(el);
        }

        await new Promise((r) => setTimeout(r, 0)); // keep the UI responsive on big books
      }

      // chapter finished → next chapter ALWAYS starts at the top of a fresh page
      flushPage();
    }
  } finally {
    sandbox.remove();
  }

  return pages.length === 0 ? [{ pageIndex: 0, chapterTitle: "", sections: [] }] : pages;
};

export default function BookReadingPage({ params }: PageProps) {

  const resolvedParams = use(params);
  const bookId = resolvedParams?.id;

  // 🎯 Setup Next.js Query String Tracking
  const searchParams = useSearchParams();
  const targetHeadingId = searchParams.get("targetHeadingId") || "";

  const [book, setBook] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPin, setSelectedPin] = useState<any>(null);
  const [imageModal, setImageModal] = useState<string | null>(null);

  // --- CONFIGURATION / PREFERENCE CONTROLS ---
  const [theme, setTheme] = useState<"light" | "sepia" | "dark">("light");
  // Reader comfort (affects only how the fixed-content page is DISPLAYED, never words-per-page)
  const [fontSize, setFontSize] = useState(16); // 16 = 100% → scales the whole page
  const [lineHeight, setLineHeight] = useState<"normal" | "relaxed" | "loose">("relaxed");
  const [canvasWidth, setCanvasWidth] = useState<"narrow" | "default" | "wide">("default");
  const [pageInput, setPageInput] = useState("1");
  const [activeHeadingId, setActiveHeadingId] = useState<string | null>(null);

  // Reference deck reader settings
  const [refFontPct, setRefFontPct] = useState(100);
  const [refLineHeight, setRefLineHeight] = useState<"tight" | "normal" | "loose">("normal");
  const [isRefSettingsOpen, setIsRefSettingsOpen] = useState(false);
  const [containerWidth, setContainerWidth] = useState(0);
  const mainRef = useRef<HTMLElement | null>(null);

  // --- A4 PAGINATION STATE ---
  const [currentPageIndex, setCurrentPageIndex] = useState<number>(0);
  const [bookPagesLayout, setBookPagesLayout] = useState<any[]>([]);
  const [isPaginating, setIsPaginating] = useState<boolean>(true);

  // --- RESPONSIVE SIDEBAR WIDTHS ---
  const [sidebarWidth, setSidebarWidth] = useState(256);
  const [referenceWidth, setReferenceWidth] = useState(320);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // --- ACCORDION CONTROLS ---
  const [expandedChapters, setExpandedChapters] = useState<{ [key: number]: boolean }>({});
  const [expandedCategories, setExpandedCategories] = useState<{ [key: number]: boolean }>({});
  const [expandedSources, setExpandedSources] = useState<{ [key: number]: boolean }>({});
  const [placementDone, setPlacementDone] = useState(false);
  const [sessionUser, setSessionUser] = useState<any>(null);
  const [isToolkitOpen, setIsToolkitOpen] = useState(false);
  const [toolkitPos, setToolkitPos] = useState({ top: 0, left: 0 });
  const [expandedHeadings, setExpandedHeadings] = useState<{ [key: number]: boolean }>({});



// 1. DATA LOADING PIPELINE
useEffect(() => {
  if (!bookId) return;

  async function loadBookAndSessionData() {
    try {
      // Run both API requests concurrently to optimize speed
      const [bookRes, sessionRes] = await Promise.all([
        fetch(`/api/books/${bookId}`),
        fetch("/api/me").catch(() => null) // prevent failure if unauthorized
      ]);
if (bookRes && bookRes.ok) {
  const bookData = await bookRes.json();
  setBook(bookData);
  setPlacementDone(false);
  if (bookData.chapters) {
    const initialState: { [key: number]: boolean } = {};
    bookData.chapters.forEach((ch: any) => { // <-- FIXED TO bookData
      initialState[ch.id] = true;
    });
    setExpandedChapters(initialState);
  }
}

      if (sessionRes && sessionRes.ok) {
        const authData = await sessionRes.json();
        // Fallback checks matching whatever shape your /api/me endpoint returns
        const userObj = authData.user || authData;
        setSessionUser(userObj);
      }
    } catch (err) {
      console.error("Failed to compile book or identity details:", err);
    } finally {
      setLoading(false);
    }
  }

  loadBookAndSessionData();
}, [bookId]);
  // 📐 2. A4 PAGINATION: measures real rendered height (fonts + images) and fills fixed-size pages
  useEffect(() => {
    const chapters = book?.chapters;
    if (!chapters) return;
    let cancelled = false;
    setIsPaginating(true);
    paginateBook(chapters, () => cancelled)
      .then((pages) => {
        if (cancelled) return;
        setBookPagesLayout(pages);
        setIsPaginating(false);
      })
      .catch((err) => {
        console.error("Pagination failed:", err);
        if (!cancelled) setIsPaginating(false);
      });
    return () => { cancelled = true; };
  }, [book?.chapters]);

  // 📏 Track the reading area width so the A4 page can be scaled to fit
  useEffect(() => {
    const el = mainRef.current;
    if (!el) return;
    const update = () => setContainerWidth(el.clientWidth);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [loading, book, isPaginating]);

  // 🎯 3. DEEP LINK: ?targetHeadingId=ID → opens the page where that heading STARTS (runs once, after pagination)
  useEffect(() => {
    if (placementDone || isPaginating || bookPagesLayout.length === 0) return;

    let dest = 0;
    if (targetHeadingId) {
      const same = (s: any) => String(s.heading.id) === String(targetHeadingId);
      const startPage =
        bookPagesLayout.find((p: any) => p.sections.some((s: any) => !s.continuation && same(s))) ||
        bookPagesLayout.find((p: any) => p.sections.some(same));
      if (startPage) {
        dest = startPage.pageIndex;
        setActiveHeadingId(String(targetHeadingId));
        setTimeout(() => {
          document.getElementById(`heading-${targetHeadingId}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 350);
      }
    }
    setCurrentPageIndex(dest);
    setPlacementDone(true);
  }, [placementDone, isPaginating, bookPagesLayout, targetHeadingId]);

  // 🔗 URL holds ONLY the heading id (never a page number), so saved links survive re-ordering / editing.
  // Which heading when a page has several?  the one the reader chose (sidebar / opened link),
  // otherwise the first heading that STARTS on this page.
  useEffect(() => {
    if (!placementDone) return;
    const page = bookPagesLayout[currentPageIndex];
    if (!page) return;
    const pinned =
      activeHeadingId && page.sections.some((s: any) => String(s.heading.id) === activeHeadingId) ? activeHeadingId : null;
    const firstStart = page.sections.find((s: any) => !s.continuation) || page.sections[0];
    const chosen = pinned ?? (firstStart ? String(firstStart.heading.id) : null);
    if (!chosen) return;
    window.history.replaceState(null, "", `${window.location.pathname}?targetHeadingId=${chosen}`);
  }, [currentPageIndex, placementDone, bookPagesLayout, activeHeadingId]);

  // keep the header page-number box in sync with the current page
  useEffect(() => {
    setPageInput(String(currentPageIndex + 1));
  }, [currentPageIndex]);

  // 4. INTERACTIVE PIN CLICKS INTERCEPTOR
  useEffect(() => {
    const handleCanvasClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const refId = target.getAttribute("data-ref-id");
      
      if (refId && book) {
        let foundPin = null;
        for (const ch of book.chapters || []) {
          for (const hd of ch.headings || []) {
            for (const blk of hd.contents || []) {
              const match = blk.pins?.find((p: any) => p.pin_id === refId);
              if (match) {
                foundPin = match;
                break;
              }
            }
            if (foundPin) break;
          }
          if (foundPin) break;
        }
        
        if (foundPin) {
          setSelectedPin(foundPin);
          const catState: { [key: number]: boolean } = {};
          const srcState: { [key: number]: boolean } = {};
          foundPin.pin_categories?.forEach((cat: any) => {
            catState[cat.id] = true;
            cat.category_sources?.forEach((src: any) => {
              srcState[src.id] = true;
            });
          });
          setExpandedCategories(catState);
          setExpandedSources(srcState);
        }
      }
    };

    document.addEventListener("click", handleCanvasClick);
    return () => document.removeEventListener("click", handleCanvasClick);
  }, [book]);


const isOwner = useMemo(() => {
  if (!book || !sessionUser) return false;
  
  // Extract user ids dynamically from any possible payload naming shape
  const loggedInId = sessionUser.id ?? sessionUser.user_id ?? sessionUser.userId;
  const bookOwnerId = book.user_id ?? book.userId;

  if (loggedInId === undefined || bookOwnerId === undefined) return false;

  // Enforce stringification to safely match number 1 against string "1"
  return String(loggedInId).trim() === String(bookOwnerId).trim();
}, [book, sessionUser]);

// 5. SIDEBAR: jump to the page where this heading STARTS
  const handleSidebarHeadingNavigation = (headingId: number) => {
    const target = bookPagesLayout.find((page: any) =>
      page.sections.some((sec: any) => !sec.continuation && String(sec.heading.id) === String(headingId))
    );
    if (target) goToPage(target.pageIndex, { headingId });
  };

  // 5b. SIDEBAR sub-heading: jump to the page that holds this sub-heading
  const handleSidebarSubNavigation = (headingId: number, blockId: number) => {
    const target = bookPagesLayout.find((page: any) =>
      page.sections.some((sec: any) => sec.pieces.some((p: string) => p.includes(`data-sub-id="${blockId}"`)))
    );
    if (target) goToPage(target.pageIndex, { headingId, subId: blockId });
  };

  // 3. MOUSE DRAG MOUSE MOVE HANDLERS
  const handleSidebarResize = (mouseDownEvent: React.MouseEvent) => {
    mouseDownEvent.preventDefault();
    const startX = mouseDownEvent.clientX;
    const startWidth = sidebarWidth;

    const doDrag = (moveEvent: MouseEvent) => {
      const newWidth = startWidth + (moveEvent.clientX - startX);
      if (newWidth > 180 && newWidth < 450) setSidebarWidth(newWidth);
    };

    const stopDrag = () => {
      document.removeEventListener("mousemove", doDrag);
      document.removeEventListener("mouseup", stopDrag);
    };

    document.addEventListener("mousemove", doDrag);
    document.addEventListener("mouseup", stopDrag);
  };

  const handleReferenceResize = (mouseDownEvent: React.MouseEvent) => {
    mouseDownEvent.preventDefault();
    const startX = mouseDownEvent.clientX;
    const startWidth = referenceWidth;

    const doDrag = (moveEvent: MouseEvent) => {
      const newWidth = startWidth - (moveEvent.clientX - startX);
      if (newWidth > 240 && newWidth < 550) setReferenceWidth(newWidth);
    };

    const stopDrag = () => {
      document.removeEventListener("mousemove", doDrag);
      document.removeEventListener("mouseup", stopDrag);
    };

    document.addEventListener("mousemove", doDrag);
    document.addEventListener("mouseup", stopDrag);
  };

  // --- PAGE NAVIGATION ---
  const goToPage = (idx: number, opts?: { headingId?: string | number; subId?: string | number }) => {
    const clamped = Math.max(0, Math.min(bookPagesLayout.length - 1, idx));
    setCurrentPageIndex(clamped);
    setActiveHeadingId(opts?.headingId !== undefined ? String(opts.headingId) : null);
    setIsMobileSidebarOpen(false);
    setTimeout(() => {
      const target =
        opts?.subId !== undefined ? document.getElementById(`sub-${opts.subId}`)
        : opts?.headingId !== undefined ? document.getElementById(`heading-${opts.headingId}`)
        : null;
      if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
      else mainRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    }, 60);
  };

  // header page box: type a number + Enter → go to that page
  const commitPageInput = () => {
    const n = parseInt(pageInput, 10);
    if (!Number.isFinite(n)) {
      setPageInput(String(currentPageIndex + 1));
      return;
    }
    const clamped = Math.max(1, Math.min(bookPagesLayout.length, n));
    setPageInput(String(clamped));
    goToPage(clamped - 1);
  };

if (loading) {
  return (
    <div className="h-[calc(100vh-75px)] w-full flex flex-col justify-center items-center gap-2 text-slate-400">
      <Loader2 className="animate-spin text-blue-500" size={24} />
      <span className="text-sm font-semibold">Verifying credentials & reading catalog layout...</span>
    </div>
  );
}

if (!book) {
  return (
    <div className="h-[calc(100vh-75px)] w-full flex items-center justify-center text-red-500 font-semibold">
      Book dataset could not be tracked.
    </div>
  );
}

// PRIVACY GUARD: Only checks access parameters AFTER loading is verified as false!
if (!book.is_published && !isOwner) {
  return (
    <div className="flex flex-col items-center justify-center h-[calc(100vh-75px)] bg-slate-50 text-center px-4">
      <h1 className="text-5xl font-black text-slate-300 tracking-tight mb-2">404</h1>
      <h3 className="text-sm font-bold text-slate-800 mb-1">Archive Entry Restricted</h3>
      <p className="text-xs font-semibold text-slate-400 max-w-xs mb-5">
        This resource is currently undergoing private modifications by the creator and is offline.
      </p>
      <Link href="/" className="px-4 py-2 text-xs font-bold bg-blue-600 text-white rounded-xl hover:bg-blue-700 shadow-sm transition-all">
        Go Back Home
      </Link>
    </div>
  );
}

  // While the A4 layout is being measured
  if (isPaginating) {
    return (
      <div className="h-[calc(100vh-75px)] w-full flex flex-col justify-center items-center gap-2 text-slate-400">
        <Loader2 className="animate-spin text-blue-500" size={24} />
        <span className="text-sm font-semibold">Preparing book pages...</span>
      </div>
    );
  }

  // Track active page + A4 scale
  const totalPagesCount = bookPagesLayout.length;
  const safePageIndex = Math.min(currentPageIndex, Math.max(0, totalPagesCount - 1));
  const activePageData = bookPagesLayout[safePageIndex];

  const sheetW = Math.round(PAGE_W * WIDTH_FACTOR[canvasWidth]);
  const baseScale = Math.min(1.15, Math.max(0.3, ((containerWidth || 1000) - 24) / sheetW));
  const scale = baseScale; // fit-to-screen only; text size never changes the page width
  const pageWidthPx = Math.round(sheetW * scale);

  // Reference deck: open / close every category + source of the selected pin with one click
  const allRefExpanded =
    !!selectedPin?.pin_categories?.length &&
    selectedPin.pin_categories.every(
      (cat: any) => expandedCategories[cat.id] && (cat.category_sources || []).every((s: any) => expandedSources[s.id])
    );
  const toggleAllRef = () => {
    if (!selectedPin) return;
    const cats: { [key: number]: boolean } = {};
    const srcs: { [key: number]: boolean } = {};
    if (!allRefExpanded) {
      selectedPin.pin_categories?.forEach((cat: any) => {
        cats[cat.id] = true;
        cat.category_sources?.forEach((s: any) => { srcs[s.id] = true; });
      });
    }
    setExpandedCategories(cats);
    setExpandedSources(srcs);
  };


return (
    // 🎯 FIX 1: Subtract the navbar height (pt-16 is 64px) so the main layout never overflows the screen height
    <div className={`flex h-[calc(100vh-75px)] overflow-hidden select-none relative w-full ${"bg-[var(--color-paper)]"} ${"text-[var(--color-ink)]"}`}
    >
    
    
      {/* --- 1. LEFT SIDEBAR --- */}
      <>
        {isMobileSidebarOpen && (
          <div onClick={() => setIsMobileSidebarOpen(false)} className="lg:hidden fixed inset-0 bg-black/40 backdrop-blur-sm z-40" />
        )}
        {/* 🎯 FIX 2: Changed top positions slightly to match our clean container wrapper boundary layout */}
        <aside 
          style={{ width: typeof window !== 'undefined' && window.innerWidth < 1024 ? '280px' : `${sidebarWidth}px` }} 
          className={`border-r flex flex-col overflow-y-auto no-scrollbar shrink-0 fixed lg:static top-0 bottom-0 left-0 z-40 lg:z-auto transition-transform lg:transition-none duration-300 ${"bg-[var(--color-surface)]"} ${"border-[var(--color-border)]"} ${
            isMobileSidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
          }`}
        >
<div className="p-4 border-b bg-white/50 backdrop-blur">
  <div className="flex items-center justify-between">
    <h1 className="font-bold text-sm flex items-center gap-3 min-w-0 flex-1">
      {/* 🎯 Real-time Dynamic Book Cover Thumbnail */}
      <div className="w-8 h-10 rounded bg-slate-100 border border-slate-200/60 flex-shrink-0 overflow-hidden relative flex items-center justify-center shadow-xs">
        <img
          src={`/uploads/books-cover/${book.id}.jpg`}
          alt=""
          onError={(e) => {
            (e.target as HTMLElement).style.display = 'none';
          }}
          className="w-full h-full object-cover absolute inset-0"
        />
      </div>
      <span className="truncate flex-1">{book.title}</span>
    </h1>
    <button onClick={() => setIsMobileSidebarOpen(false)} className="lg:hidden text-slate-400 p-1 ml-2"><X size={18} /></button>
  </div>

  {/* status + reading settings, right under the book name */}
  <div className="mt-2.5 pl-11 flex items-center gap-2">
    <span
      className={`inline-flex items-center gap-1.5 pl-2 pr-2.5 py-0.5 rounded-full text-[11px] font-semibold ring-1 ring-inset ${
        book.is_published
          ? "bg-emerald-50 text-emerald-700 ring-emerald-600/20"
          : "bg-amber-50 text-amber-700 ring-amber-600/20"
      }`}
    >
      <span className={`w-[6px] h-[6px] rounded-full ${book.is_published ? "bg-emerald-500 animate-pulse" : "bg-amber-500"}`} />
      {book.is_published ? "Live" : "Draft"}
    </span>
    <button
      onClick={(e) => {
        const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
        setToolkitPos({ top: r.bottom + 8, left: Math.max(8, Math.min(r.left, window.innerWidth - 296)) });
        setIsToolkitOpen((v) => !v);
      }}
      title="Reading settings"
      className={`p-1.5 rounded-lg transition-colors ${
        isToolkitOpen ? "bg-black/10 text-slate-900" : "text-slate-400 hover:text-slate-600 hover:bg-black/5"
      }`}
    >
      <Settings size={15} />
    </button>
  </div>
</div>
          <nav className="px-0.5 py-3 space-y-3 flex-1">
            {book.chapters?.map((chapter: any) => {
              const isChExpanded = !!expandedChapters[chapter.id];
              return (
                <div key={chapter.id} className={`space-y-1 border rounded-lg p-1.5 shadow-sm ${"bg-[var(--color-surface-raised)]"} ${"border-[var(--color-border)]"}`}>
                  <button
                    onClick={() => setExpandedChapters(prev => ({ ...prev, [chapter.id]: !isChExpanded }))}
                    className="w-full text-left text-xs font-bold uppercase tracking-wider py-1 px-2 hover:bg-black/5 rounded flex items-center justify-between transition-all"
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <Layers size={13} className="text-slate-400 shrink-0" /> 
                      <span className="truncate">{chapter.title}</span>
                    </span>
                    <ChevronDown size={14} className={`text-slate-400 shrink-0 transition-transform duration-200 ${isChExpanded ? "" : "-rotate-90"}`} />
                  </button>

                  {isChExpanded && (
                    <div className="space-y-0.5 pl-2 pt-1 border-l ml-3 overflow-hidden border-slate-200/50">
                      {chapter.headings?.map((heading: any) => {
                        const subs = (heading.contents || []).filter((c: any) => c.sub_heading && String(c.sub_heading).trim());
                        const isHdExpanded = expandedHeadings[heading.id] !== false;
                        return (
                          <div key={heading.id}>
                            <div className="flex items-center">
                              <button
                                onClick={() => handleSidebarHeadingNavigation(heading.id)}
                                className="flex-1 min-w-0 text-left text-xs py-1.5 px-2.5 rounded text-slate-500 hover:bg-blue-500/10 hover:text-blue-600 transition-colors font-medium flex items-center gap-1.5"
                              >
                                <Bookmark size={11} className="text-slate-400 shrink-0" />
                                <span className="truncate">{heading.title}</span>
                              </button>
                              {subs.length > 0 && (
                                <button
                                  onClick={() => setExpandedHeadings((prev) => ({ ...prev, [heading.id]: !isHdExpanded }))}
                                  aria-label="Toggle sub headings"
                                  className="p-1.5 rounded hover:bg-black/5 shrink-0"
                                >
                                  <ChevronDown size={13} className={`text-slate-400 transition-transform duration-200 ${isHdExpanded ? "" : "-rotate-90"}`} />
                                </button>
                              )}
                            </div>
                            {subs.length > 0 && isHdExpanded && (
                              <div className="ml-4 pl-2 mb-1 border-l border-slate-200/50 space-y-0.5">
                                {subs.map((c: any) => (
                                  <button
                                    key={c.id}
                                    onClick={() => handleSidebarSubNavigation(heading.id, c.id)}
                                    className="w-full text-left text-[11px] py-1 px-2 rounded text-slate-400 hover:bg-blue-500/10 hover:text-blue-600 transition-colors flex items-center gap-1.5"
                                  >
                                    <span className="w-1 h-1 rounded-full bg-slate-300 shrink-0" />
                                    <span className="truncate" dir="auto">{c.sub_heading}</span>
                                  </button>
                                ))}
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
          </nav>
        </aside>
      </>

      {/* SIDEBAR DRAG RESIZER */}
      <div onMouseDown={handleSidebarResize} className="hidden lg:block w-1 h-full cursor-col-resize hover:bg-blue-500/40 bg-transparent shrink-0 z-50 relative" />

      {/* --- 2. CENTER PANEL CANVAS --- */}
      <main 
        id="book-text-scroll-container"
        ref={mainRef}
        className="flex-1 h-full overflow-auto no-scrollbar px-1 py-4 flex flex-col"
      >
        {/* 📖 A4 PAGE: same words on every device; text size / spacing / width only change how it is displayed */}
        {activePageData && (
          <div className="mx-auto shrink-0" style={{ width: pageWidthPx }}>
            <div
              className="bk-sheet"
              style={{
                width: sheetW,
                minHeight: PAD_TOP + PAD_BOTTOM + CONTENT_H * (fontSize / 16) * (LINE_HEIGHT_MAP[lineHeight] / BODY_LINE_HEIGHT),
                zoom: scale,
                padding: `${PAD_TOP}px ${PAD_X}px ${PAD_BOTTOM}px`,
              }}
            >
              {/* 📑 PAGE HEADER: book name | page box / total | author, chapter name underneath */}
              <div className="bk-header">
                <div className="bk-header-side" dir="auto" title={book.title}>{book.title}</div>
                <div className="bk-pagebox">
                  <input
                    value={pageInput}
                    inputMode="numeric"
                    aria-label="Go to page"
                    onChange={(e) => setPageInput(e.target.value.replace(/[^0-9]/g, ""))}
                    onFocus={(e) => e.target.select()}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        commitPageInput();
                        (e.target as HTMLInputElement).blur();
                      }
                    }}
                    onBlur={() => setPageInput(String(safePageIndex + 1))}
                  />
                  <span>/ {totalPagesCount}</span>
                </div>
                <div className="bk-header-side end" dir="auto" title={book.author_name || ""}>{book.author_name || ""}</div>
              </div>
              <div className="bk-chapter" dir="auto">{activePageData.chapterTitle}</div>
              <div className="bk-rule" />

              {/* page body */}
              <div className="bk-content select-text" style={{ lineHeight: LINE_HEIGHT_MAP[lineHeight], zoom: fontSize / 16 }}>
                {activePageData.sections.map((sec: any, i: number) => (
                  <article
                    key={`${sec.heading.id}-${i}`}
                    id={!sec.continuation ? `heading-${sec.heading.id}` : undefined}
                    className="bk-article"
                  >
                    {!sec.continuation && (
                      <header className="bk-head">
                        <h3 dir="auto" className="bk-title">
                          <span className="bk-head-bar" />
                          {sec.heading.title}
                        </h3>
                      </header>
                    )}
                    <div
                      className="bk-flow public-reading-canvas-block"
                      dangerouslySetInnerHTML={{ __html: sec.pieces.join("") }}
                    />
                  </article>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 🧭 NAVIGATION BAR */}
        {totalPagesCount > 1 && (
          <div
            className="mx-auto mt-4 mb-6 flex items-center justify-between border-t pt-4 border-[var(--color-border)]"
            style={{ width: pageWidthPx, maxWidth: "100%" }}
          >
            <span className="text-xs font-semibold text-slate-400">
              Page <strong className="text-[var(--color-heading)]">{safePageIndex + 1}</strong> of {totalPagesCount}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePageIndex === 0}
                onClick={() => goToPage(safePageIndex - 1)}
                className="px-3.5 py-1.5 text-xs font-bold bg-black/5 border rounded-lg hover:bg-black/10 disabled:opacity-30 transition-all"
              >
                ← Previous
              </button>
              <button
                type="button"
                disabled={safePageIndex === totalPagesCount - 1}
                onClick={() => goToPage(safePageIndex + 1)}
                className="px-4 py-1.5 text-xs font-bold bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-30 transition-all"
              >
                Next →
              </button>
            </div>
          </div>
        )}
      </main>

      {/* REFERENCE DRAG RESIZER */}
      {selectedPin && <div onMouseDown={handleReferenceResize} className="hidden lg:block w-1 h-full cursor-col-resize hover:bg-blue-500/40 bg-transparent shrink-0 z-50 relative" />}

      {/* --- 3. RIGHT PANEL REFERENCE DECK --- */}
      <>
        {selectedPin && (
          <div onClick={() => setSelectedPin(null)} className="lg:hidden fixed inset-0 bg-black/40 backdrop-blur-sm z-40" />
        )}
        <aside
          style={{ width: typeof window !== 'undefined' && window.innerWidth < 1024 ? '100%' : selectedPin ? `${referenceWidth}px` : "0px" }}
          className={`flex flex-col overflow-hidden shrink-0 border-l fixed lg:static bottom-0 left-0 right-0 lg:top-0 z-50 lg:z-auto max-h-[75vh] lg:max-h-full rounded-t-3xl lg:rounded-none shadow-2xl lg:shadow-none transition-transform lg:transition-none duration-300 ${"bg-[var(--color-surface)]"} ${"border-[var(--color-border)]"} ${
            selectedPin ? "translate-y-0" : "translate-y-full lg:translate-y-0"
          }`}
        >
          {selectedPin && (
            <div className={`flex flex-col h-full w-full overflow-hidden ${"bg-[var(--color-surface-raised)]"}`}>
              <div className={`p-4 border-b flex items-center justify-between sticky top-0 z-10 ${"bg-[var(--color-surface)]"} ${"border-[var(--color-border)]"}`}>
                <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 truncate">
                  <FileText size={14} className="text-blue-600 shrink-0" /> 
                  <span className="truncate">Reference Deck</span>
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={toggleAllRef}
                    title={allRefExpanded ? "Close all categories" : "Open all categories"}
                    className="flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-slate-500 hover:text-blue-600 hover:bg-black/5 transition-colors"
                  >
                    {allRefExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    <span>{allRefExpanded ? "Close all" : "Open all"}</span>
                  </button>
                  <button
                    onClick={() => setIsRefSettingsOpen((v) => !v)}
                    title="Reading settings"
                    className={`p-1.5 rounded-full transition-colors hover:bg-black/5 ${isRefSettingsOpen ? "text-blue-600 bg-black/5" : "text-slate-400 hover:text-slate-600"}`}
                  >
                    <Settings size={16} />
                  </button>
                  <button onClick={() => setSelectedPin(null)} className="text-slate-400 hover:text-slate-600 transition-colors p-1.5 rounded-full hover:bg-black/5"><X size={18} /></button>
                </div>
              </div>

           
                {isRefSettingsOpen && (
  <div className="px-4 py-3 border-b space-y-2.5 text-[11px] bg-[var(--color-surface)] border-[var(--color-border)]">
    <div className="flex items-center justify-between gap-2">
      <span className="font-semibold uppercase tracking-wider text-slate-400">Text Size</span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setRefFontPct((p) => Math.max(80, p - 10))}
          className="px-2.5 py-1 rounded-md border border-[var(--color-border)] bg-[var(--color-surface-raised)] hover:border-blue-500/50 font-bold transition-colors"
        >
          A-
        </button>
        <span className="tabular-nums w-11 text-center font-semibold opacity-80">{refFontPct}%</span>
        <button
          type="button"
          onClick={() => setRefFontPct((p) => Math.min(180, p + 10))}
          className="px-2.5 py-1 rounded-md border border-[var(--color-border)] bg-[var(--color-surface-raised)] hover:border-blue-500/50 font-bold transition-colors"
        >
          A+
        </button>
      </div>
    </div>

    <div className="flex items-center justify-between gap-2">
      <span className="font-semibold uppercase tracking-wider text-slate-400">Spacing</span>
      <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-raised)]">
        {(["tight", "normal", "loose"] as const).map((lh) => (
          <button
            type="button"
            key={lh}
            onClick={() => setRefLineHeight(lh)}
            className={`px-2.5 py-1 rounded-md capitalize font-medium transition-colors ${
              refLineHeight === lh
                ? "bg-blue-600 text-white shadow-xs"
                : "text-slate-400 hover:text-[var(--color-ink)]"
            }`}
          >
            {lh}
          </button>
        ))}
      </div>
    </div>
  </div>
                )}  



              <div className="p-4 overflow-y-auto no-scrollbar flex-1 pb-10 lg:pb-4 bg-black/[0.01]">
                <div
                  className="ref-deck space-y-3"
                  style={{ ["--ref-fs" as any]: refFontPct / 100, ["--ref-lh" as any]: REF_LH[refLineHeight] }}
                >
                {selectedPin.pin_categories?.map((cat: any) => {
                  const isCatExpanded = !!expandedCategories[cat.id];
                  return (
                    <div key={cat.id} className={`border rounded-xl shadow-sm overflow-hidden ${"bg-[var(--color-card)] border-[var(--color-border-strong)]"}`}>
                      <button
                        onClick={() => setExpandedCategories(prev => ({ ...prev, [cat.id]: !isCatExpanded }))}
                        className={`w-full flex items-center justify-between p-3 text-left font-bold text-xs border-b border-black/5 uppercase tracking-wide ${"bg-[var(--color-surface)]"}`}
                      >
                        <span className="truncate pr-2">{cat.title}</span>
                        <ChevronDown size={14} className={`text-slate-400 shrink-0 transition-transform ${isCatExpanded ? "" : "-rotate-90"}`} />
                      </button>
                      
                      {isCatExpanded && (
                        <div className="p-2 space-y-2">
                          {cat.category_sources?.map((src: any) => {
                            const isSrcExpanded = !!expandedSources[src.id];
                            return (
                              <div key={src.id} className="border rounded-lg overflow-hidden bg-black/[0.02] border-black/5">
                                <button
                                  onClick={() => setExpandedSources(prev => ({ ...prev, [src.id]: !isSrcExpanded }))}
                                  className="w-full flex items-center justify-between py-2 px-3 text-left text-xs font-semibold text-slate-500 hover:bg-black/5 transition-colors"
                                >
                                  <span className="truncate pr-2">{src.title}</span>
                                  <ChevronDown size={12} className={`text-slate-400 shrink-0 transition-transform ${isSrcExpanded ? "" : "-rotate-90"}`} />
                                </button>

                                {isSrcExpanded && src.source_citations?.[0] && (
                                  <div className={`p-2.5 border-t border-black/5 space-y-3 text-[13px] select-text ${"bg-[var(--color-surface-raised)]"}`}>
                                    <div className="text-xs italic leading-normal bg-black/[0.02] p-2 rounded border border-black/5 shadow-inner space-y-1">
  {String(src.source_citations[0].title || "")
    .replace(/<br\s*\/?>/gi, "\n")
    .split(/\r?\n/)
    .map((line, idx) => {
      const clean = line.trim();
      if (!clean) {
        return <div key={idx} className="h-2" aria-hidden="true" />;
      }
      return (
        <p key={idx} dir="auto" className="m-0">
          {clean}
        </p>
      );
    })}
</div>
                                    
                                    {src.source_citations[0].image_paths?.length > 0 && (
                                      <div className="grid grid-cols-2 gap-1.5 pt-1">
                                        {src.source_citations[0].image_paths.map((img: string, idx: number) => (
                                          // eslint-disable-next-line @next/next/no-img-element
                                          <img 
                                            key={idx} 
                                            src={img} 
                                            alt="Evidence Resource" 
                                            className="rounded border object-cover w-full h-20 hover:scale-105 transition-transform cursor-zoom-in border-black/10"
                                            onClick={() => setImageModal(img)}
                                          />
                                        ))}
                                      </div>
                                    )}

                                    {src.source_citations[0].links && src.source_citations[0].links.length > 0 && (
                                      <div className="space-y-1 pt-1 border-t border-slate-100/70">
                                        <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wide">
                                          Verified Verification Links
                                        </span>
                                        <div className="flex flex-col gap-1">
                                          {src.source_citations[0].links.map((lnk: string, idx: number) => (
                                            <a
                                              key={idx}
                                              href={lnk}
                                              target="_blank"
                                              rel="nofollow noopener noreferrer" 
                                              className="flex items-center justify-between text-xs text-blue-600 bg-blue-50/40 hover:bg-blue-50 hover:text-blue-700 font-medium px-2.5 py-2 rounded-lg border border-blue-100/50 transition-all group/link"
                                            >
                                              <span className="truncate max-w-[220px]" title={lnk}>
                                                {lnk.replace(/^https?:\/\/(www\.)?/, '')}
                                              </span>
                                              <span className="text-[10px] text-blue-400 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5 transition-transform">
                                                ↗
                                              </span>
                                            </a>
                                          ))}
                                        </div>
                                      </div>
                                    )}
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
              </div>
            </div>
          )}
        </aside>
      </>

      {/* --- READING SETTINGS PANEL (portal so the sidebar cannot clip it) --- */}
      {isToolkitOpen &&
        createPortal(
          <>
            <div className="fixed inset-0 z-[90]" onClick={() => setIsToolkitOpen(false)} />
            <div
              style={{ top: toolkitPos.top, left: toolkitPos.left }}
              className="fixed z-[100] w-72 max-h-[80vh] overflow-y-auto rounded-2xl bg-white/95 backdrop-blur-xl ring-1 ring-slate-200/80 shadow-2xl shadow-slate-900/10 p-4 space-y-5"
            >
            {/* Theme */}
            <div className="space-y-2">
              <span className="text-[10.5px] font-semibold text-slate-400 uppercase tracking-wider">Theme</span>
              <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl">
                <button
                  onClick={() => setTheme("light")}
                  className={`py-1.5 rounded-lg text-[12px] font-medium flex items-center justify-center gap-1 transition-all duration-150 ${
                    theme === "light"
                      ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-200/70"
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  <Sun size={12} /> Light
                </button>
                <button
                  onClick={() => setTheme("sepia")}
                  className={`py-1.5 rounded-lg text-[12px] font-medium transition-all duration-150 ${
                    theme === "sepia"
                      ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-200/70"
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  Sepia
                </button>
                <button
                  onClick={() => setTheme("dark")}
                  className={`py-1.5 rounded-lg text-[12px] font-medium flex items-center justify-center gap-1 transition-all duration-150 ${
                    theme === "dark"
                      ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-200/70"
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  <Moon size={12} /> Dark
                </button>
              </div>
            </div>

            {/* Text size = page size (words per page never change) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-semibold text-slate-400 uppercase tracking-wider">Text size</span>
                <span className="font-semibold text-[11px] text-slate-600 bg-slate-100 rounded-md px-1.5 py-0.5 tabular-nums">
                  {fontSize}px
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setFontSize((s) => Math.max(12, s - 1))}
                  className="p-1.5 rounded-lg ring-1 ring-slate-200 hover:bg-slate-50 hover:ring-slate-300 transition-all"
                >
                  <ZoomOut size={13} className="text-slate-500" />
                </button>
                <input
                  type="range"
                  min="12"
                  max="24"
                  value={fontSize}
                  onChange={(e) => setFontSize(Number(e.target.value))}
                  className="w-full accent-indigo-600 h-1.5 bg-slate-200 rounded-full cursor-pointer"
                />
                <button
                  onClick={() => setFontSize((s) => Math.min(24, s + 1))}
                  className="p-1.5 rounded-lg ring-1 ring-slate-200 hover:bg-slate-50 hover:ring-slate-300 transition-all"
                >
                  <ZoomIn size={13} className="text-slate-500" />
                </button>
              </div>
            </div>

            {/* Line spacing */}
            <div className="space-y-2">
              <span className="text-[10.5px] font-semibold text-slate-400 uppercase tracking-wider">Line spacing</span>
              <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl">
                {(["normal", "relaxed", "loose"] as const).map((lh) => (
                  <button
                    key={lh}
                    onClick={() => setLineHeight(lh)}
                    className={`py-1.5 capitalize rounded-lg text-[12px] font-medium transition-all duration-150 ${
                      lineHeight === lh
                        ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-200/70"
                        : "text-slate-500 hover:text-slate-700"
                    }`}
                  >
                    {lh}
                  </button>
                ))}
              </div>
            </div>

            {/* Canvas width */}
            <div className="space-y-2">
              <span className="text-[10.5px] font-semibold text-slate-400 uppercase tracking-wider">Canvas width</span>
              <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl">
                {([
                  { label: "Narrow", val: "narrow" },
                  { label: "Default", val: "default" },
                  { label: "Wide", val: "wide" },
                ] as const).map((w) => (
                  <button
                    key={w.val}
                    onClick={() => setCanvasWidth(w.val)}
                    className={`py-1.5 rounded-lg text-[12px] font-medium transition-all duration-150 ${
                      canvasWidth === w.val
                        ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-200/70"
                        : "text-slate-500 hover:text-slate-700"
                    }`}
                  >
                    {w.label}
                  </button>
                ))}
              </div>
              <p className="text-[10.5px] leading-snug text-slate-400">
                Text size only makes the page taller or shorter (width stays fixed). Every page keeps the same words, so page numbers never change.
              </p>
            </div>
            </div>
          </>,
          document.body
        )}

      {/* --- LIGHTBOX MODAL --- */}
      {imageModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4" onClick={() => setImageModal(null)}>
          <button className="absolute top-6 right-6 text-white/70 hover:text-white bg-white/10 p-2.5 rounded-full backdrop-blur-sm transition-colors"><X size={20} /></button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={imageModal} alt="Expanded reference overview" className="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl animate-in zoom-in-95 duration-200" />
        </div>
      )}

      {/* MOBILE TRIGGER BUTTON */}
      <button 
        onClick={() => setIsMobileSidebarOpen(true)}
        className="lg:hidden fixed bottom-6 left-6 z-40 bg-blue-600 text-white p-3.5 rounded-full shadow-2xl hover:bg-blue-700 transition-all active:scale-95"
      >
        <Layers size={20} />
      </button>

    </div>
  );

}