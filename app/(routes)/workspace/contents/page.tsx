"use client";

import { useState, useRef, useEffect, Suspense} from "react";

import { useRouter, useSearchParams, notFound } from "next/navigation";
// import { 
//   Plus, Trash2, ChevronDown, Bold, Italic, Underline, 
//   AlignLeft, AlignCenter, AlignRight, 
//   EyeOff, Eye, Edit3, FileText, Image, Library,ChevronUp,ChevronLeft, ChevronRight
// } from "lucide-react";

import { 
  Plus, Trash2, ChevronDown, Bold, Italic, Underline, 
  AlignLeft, AlignCenter, AlignRight, 
  EyeOff, Eye, Edit3, FileText, Image, Library, ChevronUp, ChevronLeft, ChevronRight, X
} from "lucide-react";

function ContentsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editorRef = useRef<HTMLDivElement>(null);
  


  const [isNotFound, setIsNotFound] = useState(false);

  // Selection Dropdown Lists
  const [books, setBooks] = useState<any[]>([]);
  const [chapters, setChapters] = useState<any[]>([]);
  const [headings, setHeadings] = useState<any[]>([]);
  
  // Left Sidebar: Existing Content Blocks Loaded under Selected Heading
  const [contentBlocksList, setContentBlocksList] = useState<any[]>([]);
  
  // Core Form Controls
const [formData, setFormData] = useState({ 
    book_id: "", 
    chapter_id: "", 
    heading_id: "", 
    sub_heading: "",
    content_text: "", 
    block_order: "1" 
  });
  const [existingBlockId, setExistingBlockId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  const [pendingImages, setPendingImages] = useState<{tempUrl: string, file: File}[]>([]);
  // Tracking offline reference asset allocations safely
  const [pendingRefFiles, setPendingRefFiles] = useState<{ tempUrl: string; file: File }[]>([]);
  
  // Right Sidebar Reference Card states
  const [annotations, setAnnotations] = useState<any[]>([]);
  const [activeRefId, setActiveRefId] = useState<string | null>(null);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({});
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
 const [isLeftSidebarOpen, setIsLeftSidebarOpen] = useState(true);
 const [sidebarWidth, setSidebarWidth] = useState(360);
  // Toolbar Stylers
  const [fontSize, setFontSize] = useState(18);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeUserId, setActiveUserId] = useState<number | null>(null); // ✅ NEW
  // State to handle link text input and links collection array
  const [citationLinkInput, setCitationLinkInput] = useState("");
  const [citationLinks, setCitationLinks] = useState<string[]>([]);
  // Left Sidebar: Recycle Bin & Soft Delete States
  const [showRecycleBin, setShowRecycleBin] = useState(false);
  const [deletedBlocksList, setDeletedBlocksList] = useState<any[]>([]);
  const [loadingRecycleBin, setLoadingRecycleBin] = useState(false);
  const [deletingBlock, setDeletingBlock] = useState(false);
  const [restoringBlockId, setRestoringBlockId] = useState<number | null>(null);

  const [showPreviewPanel, setShowPreviewPanel] = useState(false);

const queryBookId = searchParams.get("bookId") || "";
  const queryChapterId = searchParams.get("chapterId") || "";
  const queryHeadingId = searchParams.get("headingId") || "";

  // 🎯 ADDED HERE: Safeguard catch before running standard execution routes
  if (isNotFound) {
    notFound();
  }
  


useEffect(() => {
  fetch("/api/me")
    .then((res) => {
      if (!res.ok) throw new Error("Not logged in");
      return res.json();
    })
    .then((data) => {
      if (data.user) setActiveUserId(data.user.userId); // ✅ NEW
      setCheckingAuth(false);
    })
    .catch(() => router.push("/login"));
}, [router]);



// 1️⃣ Unified Initialization: Loads Books and cascades URL parameters on load
useEffect(() => {
  if (checkingAuth || !activeUserId) return;
 
 if (searchParams.toString().length > 0) {
    // Get an array of all parameter keys currently in the URL bar
    const currentKeys = Array.from(searchParams.keys());
    
    // Define the ONLY allowed keys for this page
    const allowedKeys = ["bookId", "chapterId", "headingId"];
    
    // Check if there is any key in the URL that is NOT allowed
    const hasInvalidKey = currentKeys.some(key => !allowedKeys.includes(key));

    if (hasInvalidKey) {
      // Instantly wipe the broken URL and replace it with a clean base route
      router.replace("/workspace/contents");
      return;
    }
  }

  fetch(`/api/workspace/contents?userId=${activeUserId}`)
    .then((res) => {
      if (res.status === 403) setIsNotFound(true);
      return res.json();
    })
    .then(async (data) => {
      const booksArray = Array.isArray(data) ? data : [];
      setBooks(booksArray);

      // If there's no bookId in the URL, stop here
      if (!queryBookId) return;

      // 1. Verify book ownership securely
      const isOwnedByMe = booksArray.some((b) => (b.id ?? b.book_id)?.toString() === queryBookId);
      if (!isOwnedByMe) {
        setIsNotFound(true);
        return;
      }

      // 2. Set the book ID in state
      setFormData((prev) => ({ ...prev, book_id: queryBookId }));

      // 3. Fetch Chapters for this book dynamically
      const targetChapterId = queryChapterId;
      try {
        const chapRes = await fetch(`/api/workspace/contents?bookId=${queryBookId}&userId=${activeUserId}`);
        const chapData = await chapRes.json();
        if (Array.isArray(chapData)) {
          setChapters(chapData);
        
        if (!queryChapterId) return;

      // 1. Verify book ownership securely
      const isOwnedByMeC = chapData.some((b) => (b.id ?? b.chapter_id)?.toString() === queryChapterId);
      if (!isOwnedByMeC) {
        setIsNotFound(true);
        return;
      }



          // If there's no chapterId in the URL or it doesn't exist in the data, stop here
          if (!targetChapterId || !chapData.some(c => (c.id ?? c.chapter_id)?.toString() === targetChapterId)) return;
          setFormData((prev) => ({ ...prev, chapter_id: targetChapterId }));

          // 4. Fetch Headings for this chapter dynamically
          const targetHeadingId = queryHeadingId;
          const headRes = await fetch(`/api/workspace/contents?chapterId=${targetChapterId}&userId=${activeUserId}`);
          const headData = await headRes.json();
          if (Array.isArray(headData)) {
            setHeadings(headData);


                    if (!queryHeadingId) return;

      // 1. Verify book ownership securely
      const isOwnedByMeH = headData.some((b) => (b.id ?? b.chapter_id)?.toString() === queryHeadingId);
      if (!isOwnedByMeH) {
        setIsNotFound(true);
        return;
      }

            // If there's no headingId in the URL or it doesn't exist in the data, stop here
            if (!targetHeadingId || !headData.some(h => (h.id ?? h.heading_id)?.toString() === targetHeadingId)) return;
            setFormData((prev) => ({ ...prev, heading_id: targetHeadingId }));

            // 5. Load the Content Blocks layout list into the sidebar
            const blockRes = await fetch(`/api/workspace/contents?headingId=${targetHeadingId}&userId=${activeUserId}`);
            const blockData = await blockRes.json();
            if (Array.isArray(blockData)) {
              setContentBlocksList(blockData);
            }
          }
        }
      } catch (err) {
        console.error("Unified URL auto-fill pipeline failed:", err);
      }
    })
    .catch((err) => console.error("Error fetching books:", err));
}, [checkingAuth, activeUserId, queryBookId, queryChapterId, queryHeadingId]);


  // 🔄 Updated helper to refresh existing content blocks list and include user security criteria
const refreshBlocksList = async (headingId: string, includeDeleted = false) => {
    if (!headingId || !activeUserId) {
      setContentBlocksList([]);
      setDeletedBlocksList([]);
      return;
    }
    try {
      const res = await fetch(`/api/workspace/contents?headingId=${headingId}&userId=${activeUserId}`);
      const data = await res.json();
      if (Array.isArray(data)) {
        setContentBlocksList(data);
      }

      if (includeDeleted || showRecycleBin || true) {
        setLoadingRecycleBin(true);
        const delRes = await fetch(
          `/api/workspace/contents?headingId=${headingId}&userId=${activeUserId}&recycleBin=true`
        );
        const delData = await delRes.json();
        if (Array.isArray(delData)) {
          setDeletedBlocksList(delData);
        }
      }
    } catch (err) {
      console.error("Error refreshing blocks list:", err);
    } finally {
      setLoadingRecycleBin(false);
    }
  };

  // 🎯 Updated Book Dropdown change handler
  const handleBookChange = async (bookId: string) => {
    // 1. Clear subordinate dropdown arrays and existing content logs cleanly
    setChapters([]); 
    setHeadings([]); 
    setContentBlocksList([]);
    
    // 2. Synchronize new book selection with tracking form state values
    setFormData(prev => ({ ...prev, book_id: bookId, chapter_id: "", heading_id: "" }));
    
    if (!bookId || !activeUserId) return;
    
    try {
      const res = await fetch(`/api/workspace/contents?bookId=${bookId}&userId=${activeUserId}`);
      if (res.status === 403) setIsNotFound(true);
      const data = await res.json();
      if (Array.isArray(data)) setChapters(data);
    } catch (err) {
      console.error("Error fetching chapters dynamically:", err);
    }
  };

  // 🎯 Updated Chapter Dropdown change handler
  const handleChapterChange = async(chapterId: string) => {
    // 1. Flush subordinate structural arrays
    setHeadings([]); 
    setContentBlocksList([]);
    
    // 2. Clear downstream targets inside our central formData tracker
    setFormData(prev => ({ ...prev, chapter_id: chapterId, heading_id: "" }));
    
    if (!chapterId || !activeUserId) return;
    
    try {
      const res = await fetch(`/api/workspace/contents?chapterId=${chapterId}&userId=${activeUserId}`);
      if (res.status === 403) setIsNotFound(true);
      const data = await res.json();
      if (Array.isArray(data)) setHeadings(data);
    } catch (err) {
      console.error("Error fetching headings dynamically:", err);
    }
  };

  // 🎯 Updated Heading Dropdown change handler
  const handleHeadingChange = async (headingId: string) => {
    // Synchronize selected structural point down to core working parameters
    setFormData(prev => ({ ...prev, heading_id: headingId }));
    refreshBlocksList(headingId);
  };

  const handleDeleteBlock = async () => {
    if (!existingBlockId || !formData.heading_id) return;
    if (!window.confirm("Move this content block to Recycle Bin? You can restore it later.")) return;

    setDeletingBlock(true);
    try {
      const res = await fetch(`/api/workspace/contents?id=${existingBlockId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to delete content block");
      }

      alert("🗑️ Content block moved to Recycle Bin!");
      setExistingBlockId(null);
      setFormData((prev) => ({ ...prev, sub_heading: "", block_order: "1" }));
      setAnnotations([]);
      setPendingImages([]);
      setPendingRefFiles([]);
      if (editorRef.current) {
        editorRef.current.innerHTML = "Select variables from left panel to begin data extraction layout arrays...";
      }

      await refreshBlocksList(formData.heading_id, true);
    } catch (err: any) {
      console.error("Error deleting block:", err);
      alert(`⚠️ Delete failed: ${err.message || "Unable to delete content block."}`);
    } finally {
      setDeletingBlock(false);
    }
  };

  const handleRestoreBlock = async (blockId: number) => {
    if (!formData.heading_id) return;
    setRestoringBlockId(blockId);
    try {
      const res = await fetch("/api/workspace/contents", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: blockId }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to restore content block");
      }

      alert("♻️ Content block restored!");
      await refreshBlocksList(formData.heading_id, true);
    } catch (err: any) {
      console.error("Error restoring block:", err);
      alert(`⚠️ Restore failed: ${err.message || "Unable to restore content block."}`);
    } finally {
      setRestoringBlockId(null);
    }
  };
  // const handleLoadBlockForEdit = (block: any) => {
  //   setExistingBlockId(block.id);
    
  //   // 🎯 FIX: Updated to preserve book_id and chapter_id inside formData while setting sort_order and content_text
  //   setFormData(prev => ({ 
  //     ...prev, 
  //     content_text: block.content_text || "", // Maps text body to the active form state
  //     block_order: block.sort_order?.toString() || "" 
  //   }));
  //   setPendingRefFiles([]); // Reset cache fields cleanly
    
  //   if (block.pins && Array.isArray(block.pins)) {
  //     const loadedAnnotations = block.pins.map((pin: any) => {
  //       return {
  //         id: pin.pin_id.toString(),
  //         groups: pin.pin_categories?.map((cat: any) => ({
  //           id: cat.id?.toString() || `g${Date.now()}_${Math.random()}`,
  //           title: cat.title,
  //           isVisible: true,
  //           items: cat.category_sources?.map((src: any) => ({
  //             id: src.id?.toString() || `i${Date.now()}_${Math.random()}`,
  //             source: src.title,
  //             note: src.source_citations?.[0]?.title || "", 
  //             image_paths: src.source_citations?.[0]?.image_paths || [], 
  //             links: src.source_citations?.[0]?.links || [],
  //             isVisible: true
  //           })) || []
  //         })) || []
  //       };
  //     });
      
  //     setAnnotations(loadedAnnotations);
      
  //     if (loadedAnnotations.length > 0) {
  //       setActiveRefId(loadedAnnotations[0].id);
  //       setOpenSections(prev => {
  //         const opened: Record<string, boolean> = {};
  //         loadedAnnotations.forEach((ann: any) => { opened[ann.id] = true; });
  //         return opened;
  //       });
  //     }
  //   } else {
  //     setAnnotations([]);
  //   }

  //   if (editorRef.current) {
  //     const tempDiv = document.createElement("div");
  //     tempDiv.innerHTML = block.content_text || "";
      
  //     const wrappers = tempDiv.querySelectorAll(".ciw");
  //     wrappers.forEach(wrapper => {
  //       wrapper.setAttribute("contenteditable", "false");
  //       const img = wrapper.querySelector('img');
  //       if (img) {
  //         img.onerror = function() {
  //           const currentSrc = this.getAttribute('src');
  //           if (currentSrc && !this.dataset.retry) {
  //             this.dataset.retry = "true";
  //             setTimeout(() => { this.src = currentSrc + "?t=" + Date.now(); }, 500);
  //           }
  //         };
  //       }

  //       if (!wrapper.querySelector('.canvas-img-del-btn')) {
  //         wrapper.insertAdjacentHTML('beforeend', `
  //           <button type="button" class="canvas-img-view-btn" onclick="const w = this.closest('.ciw'); w.classList.toggle('is-hidden'); this.innerText = w.classList.contains('is-hidden') ? '👁️ Show Image' : '👁️ Hide Image';">👁️ Hide Image</button>
  //           <button type="button" class="canvas-img-del-btn" onclick="this.closest('.ciw').remove();">❌ Delete Image</button>
  //         `);
  //       }
  //     });

  //     const pins = tempDiv.querySelectorAll("span[data-ref-id]");
  //     pins.forEach(pin => pin.setAttribute("contenteditable", "false"));
      
  //     editorRef.current.innerHTML = tempDiv.innerHTML;
  //   }
  // };
  
  const handleLoadBlockForEdit = (block: any) => {
    setExistingBlockId(block.id);
    
    // 🎯 FIX: Updated to preserve book_id and chapter_id inside formData while setting sub_heading, sort_order, and content_text
    setFormData(prev => ({ 
      ...prev, 
      sub_heading: block.sub_heading || "", // Auto-fills Sub Heading input in edit mode
      content_text: block.content_text || "", // Maps text body to the active form state
      block_order: block.sort_order?.toString() || "" 
    }));
    setPendingRefFiles([]); // Reset cache fields cleanly
    
    if (block.pins && Array.isArray(block.pins)) {
      const loadedAnnotations = block.pins.map((pin: any) => {
        return {
          id: pin.pin_id.toString(),
          groups: pin.pin_categories?.map((cat: any) => ({
            id: cat.id?.toString() || `g${Date.now()}_${Math.random()}`,
            title: cat.title,
            isVisible: true,
            items: cat.category_sources?.map((src: any) => ({
              id: src.id?.toString() || `i${Date.now()}_${Math.random()}`,
              source: src.title,
              note: src.source_citations?.[0]?.title || "", 
              image_paths: src.source_citations?.[0]?.image_paths || [], 
              links: src.source_citations?.[0]?.links || [],
              isVisible: true
            })) || []
          })) || []
        };
      });
      
      setAnnotations(loadedAnnotations);
      
      if (loadedAnnotations.length > 0) {
        setActiveRefId(loadedAnnotations[0].id);
        setOpenSections(prev => {
          const opened: Record<string, boolean> = {};
          loadedAnnotations.forEach((ann: any) => { opened[ann.id] = true; });
          return opened;
        });
      }
    } else {
      setAnnotations([]);
    }

    if (editorRef.current) {
      const tempDiv = document.createElement("div");
      tempDiv.innerHTML = block.content_text || "";
      
      const wrappers = tempDiv.querySelectorAll(".ciw");
      wrappers.forEach(wrapper => {
        wrapper.setAttribute("contenteditable", "false");
        const img = wrapper.querySelector('img');
        if (img) {
          img.onerror = function() {
            const currentSrc = this.getAttribute('src');
            if (currentSrc && !this.dataset.retry) {
              this.dataset.retry = "true";
              setTimeout(() => { this.src = currentSrc + "?t=" + Date.now(); }, 500);
            }
          };
        }

        if (!wrapper.querySelector('.canvas-img-del-btn')) {
          wrapper.insertAdjacentHTML('beforeend', `
            <button type="button" class="canvas-img-view-btn" onclick="const w = this.closest('.ciw'); w.classList.toggle('is-hidden'); this.innerText = w.classList.contains('is-hidden') ? '👁️ Show Image' : '👁️ Hide Image';">👁️ Hide Image</button>
            <button type="button" class="canvas-img-del-btn" onclick="this.closest('.ciw').remove();">❌ Delete Image</button>
          `);
        }
      });

      const pins = tempDiv.querySelectorAll("span[data-ref-id]");
      pins.forEach(pin => pin.setAttribute("contenteditable", "false"));
      
      editorRef.current.innerHTML = tempDiv.innerHTML;
    }
  };

  useEffect(() => {
    const handleEditorClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const pin = target.closest("span[data-ref-id]") as HTMLElement;
      
      if (pin) {
        e.preventDefault();
        e.stopPropagation();
        
        const id = pin.getAttribute("data-ref-id") || "";
        
        if (id) {
          setActiveRefId(id);
          setOpenSections(prev => ({ ...prev, [id]: true }));
          
          setTimeout(() => {
            const cardElement = document.getElementById(`card-${id}`);
            if (cardElement) {
              cardElement.scrollIntoView({ behavior: "smooth", block: "start" });
            }
          }, 50);
        }
      }
    };

    const editor = editorRef.current;
    if (editor) {
      editor.addEventListener("click", handleEditorClick);
    }
    return () => {
      if (editor) editor.removeEventListener("click", handleEditorClick);
    };
  }, [contentBlocksList, existingBlockId, annotations]); 

  const applyAction = (cmd: string, val?: string) => {
    editorRef.current?.focus();
    document.execCommand(cmd, false, val);
  };

  const handleKeyDownProtection = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;

    const range = sel.getRangeAt(0);

    if (range.collapsed) {
      if (e.key === "Backspace") {
        const nodeBeforeCursor = range.startContainer.childNodes[range.startOffset - 1];
        if (nodeBeforeCursor instanceof HTMLElement && nodeBeforeCursor.classList.contains("ciw")) {
          e.preventDefault();
          nodeBeforeCursor.remove(); 
          return;
        }
      }
    }

    if (!range.collapsed) {
      const isCharacterKey = e.key.length === 1 && !e.ctrlKey && !e.metaKey;
      const isDestructiveKey = e.key === "Backspace" || e.key === "Delete";
      const isPasteShortcut = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "v";

      if (isCharacterKey || isDestructiveKey || isPasteShortcut) {
        const clonedContents = range.cloneContents();
        const hasPinInsideSelection = clonedContents.querySelector("span[data-ref-id]");

        if (hasPinInsideSelection) {
          e.preventDefault(); 
          alert("⚠️ Action Blocked! Your selection contains a reference PIN. To overwrite or paste here, please change your selection so the PIN is not included.");
          return;
        }
      }
    }

    if (range.collapsed) {
      if (e.key === "Backspace") {
        if (range.startContainer.nodeType === Node.TEXT_NODE) {
          if (range.startOffset === 0) {
            let prevSibling = range.startContainer.previousSibling;
            if (!prevSibling &&
              range.startContainer.parentNode instanceof HTMLElement &&
              range.startContainer.parentNode?.tagName !== "DIV") {
              prevSibling = range.startContainer.parentNode?.previousSibling || null;
            }
            
            if (prevSibling instanceof HTMLElement && prevSibling.hasAttribute("data-ref-id")) {
              e.preventDefault();
              return;
            }
          } else {
            const textContent = range.startContainer.textContent || "";
            const charBefore = textContent.charAt(range.startOffset - 1);
            if (charBefore === "\u200B" && range.startOffset === 1) {
              let prevElement = range.startContainer.previousSibling;
              if (prevElement instanceof HTMLElement && prevElement.hasAttribute("data-ref-id")) {
                e.preventDefault();
                return;
              }
            }
          }
        } else if (range.startContainer.nodeType === Node.ELEMENT_NODE) {
          const nodeBeforeCursor = range.startContainer.childNodes[range.startOffset - 1];
          if (nodeBeforeCursor instanceof HTMLElement && nodeBeforeCursor.hasAttribute("data-ref-id")) {
            e.preventDefault();
            return;
          }
        }
      }

      if (e.key === "Delete") {
        if (range.startContainer.nodeType === Node.TEXT_NODE) {
          if (range.startOffset === (range.startContainer.textContent?.length || 0)) {
            const nextSibling = range.startContainer.nextSibling;
            if (nextSibling instanceof HTMLElement && nextSibling.hasAttribute("data-ref-id")) {
              e.preventDefault();
              return;
            }
          }
        } else if (range.startContainer.nodeType === Node.ELEMENT_NODE) {
          const nodeAfterCursor = range.startContainer.childNodes[range.startOffset];
          if (nodeAfterCursor instanceof HTMLElement && nodeAfterCursor.hasAttribute("data-ref-id")) {
            e.preventDefault();
            return;
          }
        }
      }
    }
  };

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleCanvasImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    const tempUrl = URL.createObjectURL(file);

    setPendingImages(prev => [...prev, { tempUrl, file }]);
    editorRef.current?.focus();

    const imgHTML = `
      <div class="ciw my-4" contenteditable="false">
        <img src="${tempUrl}" data-temp="true" alt="User Content Asset" />
        <button type="button" class="canvas-img-view-btn" onclick="
          const wrapper = this.closest('.ciw');
          wrapper.classList.toggle('is-hidden');
          this.innerText = wrapper.classList.contains('is-hidden') ? '👁️ Show Image' : '👁️ Hide Image';
        ">👁️ Hide Image</button>
        <button type="button" class="canvas-img-del-btn" onclick="this.closest('.ciw').remove();" title="Remove Image">
          ❌ Delete Image
        </button>
      </div>
      <p>&nbsp;</p>
    `;
    
    document.execCommand("insertHTML", false, imgHTML);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleReferenceImageUpload = (
    e: React.ChangeEvent<HTMLInputElement>, 
    refId: string, 
    gIdx: number, 
    iIdx: number,
    currentPaths: string[] = []
  ) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    const tempUrl = URL.createObjectURL(file);

    setPendingRefFiles(prev => [...prev, { tempUrl, file }]);
    const updatedPaths = [...currentPaths, tempUrl];
    updateRef(refId, gIdx, iIdx, 'image_paths', updatedPaths);

    if (e.target) e.target.value = "";
  };

  const addPin = (e: React.MouseEvent) => {
    e.preventDefault();
    editorRef.current?.focus();
    const id = `${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;

    const pin = document.createElement("span");
    pin.setAttribute("data-ref-id", id);
    pin.setAttribute("contenteditable", "false");
    
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      const range = sel.getRangeAt(0);
      range.deleteContents();
      range.insertNode(pin);

      const spacingNode = document.createTextNode("\u200B "); 
      pin.after(spacingNode); 

      const newRange = document.createRange();
      newRange.setStartAfter(spacingNode);
      newRange.collapse(true);
      sel.removeAllRanges();
      sel.addRange(newRange);
    }

    setAnnotations(prev => [...prev, {
      id: id,
      groups: [{ id: `g${id}`, title: "New Category", isVisible: true, items: [{ id: `i${id}`, source: "Source Name", note: "", isVisible: true }] }]
    }]);
    setOpenSections(prev => ({ ...prev, [id]: true }));
    setActiveRefId(id);
  };

  const updateRef = (refId: string, gIdx: number, iIdx: number | null, field: string, value: any) => {
    setAnnotations(prev => prev.map(ann => {
      if (ann.id !== refId) return ann;
      const newGroups = [...ann.groups];
      if (iIdx === null) newGroups[gIdx] = { ...newGroups[gIdx], [field]: value };
      else {
        const newItems = [...newGroups[gIdx].items];
        newItems[iIdx] = { ...newItems[iIdx], [field]: value };
        newGroups[gIdx] = { ...newGroups[gIdx], items: newItems };
      }
      return { ...ann, groups: newGroups };
    }));
  };
  const pastePlainTextAtCursor = (
  e: React.ClipboardEvent<HTMLInputElement | HTMLTextAreaElement>,
  currentValue: string,
  onChangeValue: (nextValue: string) => void
) => {
  e.preventDefault();
  const pasted = e.clipboardData.getData("text/plain");
  const el = e.currentTarget;
  const start = el.selectionStart ?? currentValue.length;
  const end = el.selectionEnd ?? currentValue.length;

  const nextValue =
    currentValue.slice(0, start) + pasted + currentValue.slice(end);
  onChangeValue(nextValue);

  const nextCursorPos = start + pasted.length;
  requestAnimationFrame(() => {
    el.setSelectionRange(nextCursorPos, nextCursorPos);
  });
};

  const handleSidebarResize = (e: React.MouseEvent) => {
  e.preventDefault();
  
  const startX = e.clientX;
  const startWidth = sidebarWidth;

  const doDrag = (moveEvent: MouseEvent) => {
    // Since it's a right sidebar, dragging left (negative delta) increases width
    const deltaX = moveEvent.clientX - startX;
    const newWidth = Math.max(280, Math.min(800, startWidth - deltaX)); // Min 280px, Max 600px limits
    setSidebarWidth(newWidth);
  };

  const stopDrag = () => {
    document.removeEventListener("mousemove", doDrag);
    document.removeEventListener("mouseup", stopDrag);
  };

  document.addEventListener("mousemove", doDrag);
  document.addEventListener("mouseup", stopDrag);
};

const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
  if (typeof handleKeyDownProtection === "function") {
    handleKeyDownProtection(e);
  }

  if (e.key === 'Enter') {
    if (!e.shiftKey) {
      e.preventDefault(); 

      const selection = window.getSelection();
      if (!selection || !selection.rangeCount) return;

      const range = selection.getRangeAt(0);
      
      // 1. Create the break element
      const br = document.createElement('br');
      // 2. Create a zero-width space text node to push the cursor onto the new empty row layout
      const zwsp = document.createTextNode('\u200B');
      
      range.deleteContents();
      
      // Insert the break first, then the invisible character right after it
      range.insertNode(zwsp);
      range.insertNode(br);
      
      // Place your blinking cursor directly on the invisible space element
      range.setStartAfter(zwsp);
      range.setEndAfter(zwsp);
      range.collapse(true);
      
      selection.removeAllRanges();
      selection.addRange(range);

      // Save the clean innerHTML to your React state layout
      if (editorRef.current) {
        const htmlValue = editorRef.current.innerHTML;
        setFormData(prev => ({ ...prev, block_content: htmlValue }));
      }
    }
  }
};

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editorRef.current || !formData.heading_id) return;
    setLoading(true);

    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = editorRef.current.innerHTML;

    const pins = tempDiv.querySelectorAll("span[data-ref-id]");
    pins.forEach(pin => {
      pin.removeAttribute("contenteditable");
      pin.className = ""; 
    });

    // Process workspace images
    const tempImages = tempDiv.querySelectorAll('img[data-temp="true"]');
    for (const img of Array.from(tempImages)) {
      const tempSrc = img.getAttribute("src");
      const pendingItem = pendingImages.find(p => p.tempUrl === tempSrc);

      if (pendingItem) {
        const formDataUpload = new FormData();
        formDataUpload.append("file", pendingItem.file);
        formDataUpload.append("folder", "canvas"); 

        const res = await fetch("/api/upload", { method: "POST", body: formDataUpload });
        const data = await res.json();

        if (data.success) {
          // 🎯 FIX: Use the complete string yielded by backend route safely without appending an extra prefix block
          img.setAttribute("src", data.imagePath);
          img.removeAttribute("data-temp"); 
        }
      }
    }

    // Strip layouts cleanly before persistence routines
    const savedImageWrappers = tempDiv.querySelectorAll('.ciw');
    savedImageWrappers.forEach(wrapper => {
      const viewBtn = wrapper.querySelector('.canvas-img-view-btn');
      if (viewBtn) viewBtn.remove();
      
      const delBtn = wrapper.querySelector('.canvas-img-del-btn');
      if (delBtn) delBtn.remove();
      
      wrapper.removeAttribute("contenteditable");
      wrapper.classList.remove('is-hidden');
      wrapper.className = "ciw"; 
      
      const childImg = wrapper.querySelector('img');
      if (childImg) {
        childImg.className = ""; 
        childImg.removeAttribute("alt");
        wrapper.innerHTML = childImg.outerHTML;
      }
    });

    const genericDivs = tempDiv.querySelectorAll('div');
    Array.from(genericDivs).reverse().forEach(div => {
      if (div.classList.contains('ciw')) return;
      while (div.firstChild) {
        div.parentNode?.insertBefore(div.firstChild, div);
      }
      div.remove();
    });

    const pTags = tempDiv.querySelectorAll('p');
    pTags.forEach(p => {
      p.insertAdjacentHTML('afterend', p.innerHTML);
      p.remove();
    });

    let cleanBodyText = tempDiv.innerHTML;
    cleanBodyText = cleanBodyText.replace(/&nbsp;/g, ' '); 
    cleanBodyText = cleanBodyText.replace(/\s+/g, ' ');   
    cleanBodyText = cleanBodyText.trim();
    formData.content_text = cleanBodyText;

    try {
      // Process offline references transactional updates
      const finalAnnotations = JSON.parse(JSON.stringify(annotations));
      for (const ann of finalAnnotations) {
        for (let gIdx = 0; gIdx < ann.groups.length; gIdx++) {
          for (let iIdx = 0; iIdx < ann.groups[gIdx].items.length; iIdx++) {
            const item = ann.groups[gIdx].items[iIdx];
            
            if (item.image_paths && item.image_paths.length > 0) {
              const uploadedPaths: string[] = [];

              for (const pathStr of item.image_paths) {
                if (pathStr.startsWith("blob:")) {
                  const fileMatch = pendingRefFiles.find(p => p.tempUrl === pathStr);
                  if (fileMatch) {
                    const refUploadForm = new FormData();
                    refUploadForm.append("file", fileMatch.file);
                    refUploadForm.append("folder", "references"); 

                    const uploadRes = await fetch("/api/upload", { method: "POST", body: refUploadForm });
                    const uploadData = await uploadRes.json();
                    
                    if (!uploadRes.ok || !uploadData.success) {
                      throw new Error(uploadData.error || "Failed while attempting to upload reference assets.");
                    }
                    // 🎯 FIX: Use the complete path string from upload handler directly
                    uploadedPaths.push(uploadData.imagePath);
                  }
                } else {
                  uploadedPaths.push(pathStr);
                }
              }
              item.image_paths = uploadedPaths;
            } else {
              item.image_paths = [];
            }
            if (item.links && item.links.length > 0) {
             item.links = item.links.filter((lnk: string) => lnk.trim() !== "");
            } else {
                item.links = [];
                  }
          }
        }
      }

      const method = existingBlockId ? "PUT" : "POST";
      // 🎯 FIX: Updated route string pointing to pluralized /api/contents
      const response = await fetch("/api/workspace/contents", {
        method: method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          block_id: existingBlockId,
          heading_id: formData.heading_id,
          sub_heading: formData.sub_heading,
          block_order: formData.block_order,
          body_text: cleanBodyText, 
          annotations: finalAnnotations 
        }),
      });

      if (!response.ok) throw new Error("Persistence error encountered while saving content rows");

      alert(existingBlockId ? "🎯 CONTENT UPDATED SUCCESS!" : "💾 CONTENT CREATED SUCCESS!");
      
      // Clear pipeline states
      setExistingBlockId(null);
      setFormData(prev => ({ ...prev,sub_heading: "", block_order: "" }));
      setAnnotations([]);
      setPendingImages([]); 
      setPendingRefFiles([]); 
      
      if (editorRef.current) {
        editorRef.current.innerHTML = "Select variables from left panel to begin data extraction layout arrays...";
      }
      
      refreshBlocksList(formData.heading_id);
    } catch (err: any) {
      console.error("Database submission routine failed:", err);
      alert(`⚠️ Save operation failed: ${err.message || "Unable to reach database middleware services."}`);
    } finally {
      setLoading(false);
    }
  };
  const inkFieldFocus = "focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary-tint)]";

const selectedChapterObj = chapters.find(
  (c) => (c.id ?? c.chapter_id)?.toString() === formData.chapter_id
);
const selectedHeadingObj = headings.find(
  (h) => (h.id ?? h.heading_id)?.toString() === formData.heading_id
);

const liveDraftHtml =
  (formData as { block_content?: string }).block_content &&
  (formData as { block_content?: string }).block_content !==
    "Select variables from left panel to begin data extraction layout arrays..."
    ? ((formData as { block_content?: string }).block_content as string)
    : "";

return (
    <div className="h-[calc(100vh-74px)] bg-[var(--color-surface-raised)] px-4 py-1 md:p-6">
     
       <form onSubmit={handleSubmit} className="w-full h-[calc(100vh-110px)] flex min-h-0 bg-[var(--color-surface)] rounded-2xl overflow-hidden border border-[var(--color-border)] shadow-sm">
        {/* ================= COLUMN 1: LEFT SIDEBAR ================= */}
{/* ================= COLUMN 1: LEFT SIDEBAR ================= */}
<aside 
  className={`bg-[var(--color-surface)] border-r border-[var(--color-border)] flex flex-col h-full transition-all duration-300 relative ${
    isLeftSidebarOpen ? "w-[340px]" : "w-[50px]"
  }`}
>
  {/* Always Visible Header / Toggle Row */}
  <div className="p-3 border-b border-[var(--color-border)] bg-[var(--color-surface-raised)] flex items-center justify-between min-h-[56px]">
    {isLeftSidebarOpen ? (
      <h2 className="text-xs font-semibold text-[var(--color-ink-soft)] uppercase tracking-wide animate-fadeIn">
        Book Navigation
      </h2>
    ) : (
      <div className="w-full" />
    )}
    <button
      type="button"
      onClick={() => setIsLeftSidebarOpen(!isLeftSidebarOpen)}
      className="p-1.5 hover:bg-[var(--color-surface-raised)] rounded-lg transition-colors text-[var(--color-ink-soft)] shrink-0"
      title={isLeftSidebarOpen ? "Collapse Sidebar" : "Expand Sidebar"}
    >
      {isLeftSidebarOpen ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
    </button>
  </div>

  {/* Conditional Content Section */}
  {isLeftSidebarOpen ? (
    <>
      {/* 1. Dropdowns Wrapper Section */}
      <div className="p-4 border-b border-[var(--color-border)] bg-[var(--color-surface-raised)] flex flex-col gap-2">        
        <select
          value={formData.book_id}
          disabled={!!existingBlockId}
          className="w-full text-sm text-[var(--color-ink)] bg-[var(--color-surface-raised)] border border-[var(--color-border)] rounded-xl px-3.5 py-2.5 outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-[var(--color-primary)] transition-all"
          onChange={(e) => handleBookChange(e.target.value)}
        >
          <option value="">-- Choose Book --</option>
          {books.map(b => (
            <option key={b.book_id || b.id} value={b.book_id || b.id}>
              {b.title}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-2">
          <select
            value={formData.chapter_id}
            className="w-full text-sm text-[var(--color-ink)] bg-[var(--color-surface-raised)] border border-[var(--color-border)] rounded-xl px-3.5 py-2.5 outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-[var(--color-primary)] transition-all"
            onChange={(e) => handleChapterChange(e.target.value)}
          >
            <option value="">-- Choose Chapter --</option>
            {chapters.map(c => (
              <option key={c.id || c.chapter_id} value={c.id || c.chapter_id}>
                {c.title}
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
            className="p-1.5 	bg-[var(--color-surface-raised)] border border-[var(--color-border)] hover:bg-[var(--color-primary-tint)] hover:border-blue-200 text-[var(--color-ink-soft)] hover:text-[var(--color-primary)] rounded-xl transition-all shadow-sm flex items-center justify-center group shrink-0"
            title="Add New Chapters"
          >
            <svg 
              xmlns="http://www.w3.org/2000/svg" 
              fill="none" 
              viewBox="0 0 24 24" 
              strokeWidth={2} 
              stroke="currentColor" 
              className="w-5 h-5 group-hover:scale-110 transition-transform"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <select
            className="w-full text-sm text-[var(--color-ink)] bg-[var(--color-surface-raised)] border border-[var(--color-border)] rounded-xl px-3.5 py-2.5 outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-[var(--color-primary)] transition-all"
            value={formData.heading_id}
            onChange={(e) => handleHeadingChange(e.target.value)}
          >
            <option value="">-- Choose Heading --</option>
            {headings.map(h => (
              <option key={h.id || h.heading_id} value={h.id || h.heading_id}>
                {h.title}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => {
              const basePath = "/workspace/headings";
              let targetUrl = basePath;
              if (formData.book_id && formData.chapter_id) {
                targetUrl = `${basePath}?bookId=${formData.book_id}&chapterId=${formData.chapter_id}`;
              } else if (formData.book_id) {
                targetUrl = `${basePath}?bookId=${formData.book_id}`;
              }
              window.location.href = targetUrl;
            }}
            className="p-2 	bg-[var(--color-surface-raised)] border border-[var(--color-border)] hover:bg-[var(--color-primary-tint)] hover:border-blue-200 text-[var(--color-ink-soft)] hover:text-[var(--color-primary)] rounded-xl transition-all shadow-sm flex items-center justify-center group shrink-0"
            title="Add New Headings"
          >
            <svg 
              xmlns="http://www.w3.org/2000/svg" 
              fill="none" 
              viewBox="0 0 24 24" 
              strokeWidth={2.5} 
              stroke="currentColor" 
              className="w-4 h-4 group-hover:scale-110 transition-transform"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
          </button>
        </div>
        {/* ------------------ */}
       <div className="mt-1">
  <label className="block text-xs font-semibold text-[var(--color-ink-soft)]  tracking-wide mb-1.5">
    Sub Heading
  </label>
  <input
    type="text"
    dir="auto"
    placeholder="Optional sub heading..."
    className="w-full text-sm text-[var(--color-ink)] bg-[var(--color-surface-raised)] border border-[var(--color-border)] rounded-xl px-3.5 py-2.5 outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-[var(--color-primary)] transition-all"
    value={formData.sub_heading}
    onChange={(e) => setFormData((prev) => ({ ...prev, sub_heading: e.target.value }))}
  />
</div>

        {/* ------------------ */}
        {/* <div className="mt-1">
          <label className="block text-xs font-semibold text-[var(--color-ink-soft)] uppercase tracking-wide mb-1.5">Block Order Placement No</label>
          <input
            type="number"
            required
            placeholder="Order index"
            className="w-full text-sm text-[var(--color-ink)] bg-[var(--color-surface-raised)] border border-[var(--color-border)] rounded-xl px-3.5 py-2.5 outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-[var(--color-primary)] transition-all"
            value={formData.block_order}
            onChange={(e) => setFormData({ ...formData, block_order: e.target.value })}
          />
        </div> */}
      </div>


      {/* 2. Existing Blocks List Wrapper */}
      <div className="flex-1 p-4 overflow-y-auto no-scrollbar space-y-3 bg-[var(--color-surface-raised)]/50">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold text-[var(--color-ink-faint)] uppercase tracking-wide flex items-center gap-1.5">
            <FileText size={14} /> {showRecycleBin ? "Recycle Bin Blocks" : "Existing Blocks List"}
          </h3>

          <button
            type="button"
            disabled={!formData.heading_id}
            onClick={() => {
              const nextState = !showRecycleBin;
              setShowRecycleBin(nextState);
              if (nextState && formData.heading_id) {
                refreshBlocksList(formData.heading_id, true);
              } else if (!nextState && formData.heading_id) {
                refreshBlocksList(formData.heading_id, false);
              }
            }}
            className={`relative p-1.5 rounded-lg border text-xs transition-colors flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed ${
              showRecycleBin
                ? "bg-red-500/15 border-red-400/50 text-red-500"
                : "bg-[var(--color-surface)] border-[var(--color-border)] text-[var(--color-ink-soft)] hover:text-[var(--color-primary)]"
            }`}
            title={showRecycleBin ? "Back to Existing Blocks" : "Open Recycle Bin"}
          >
            <Trash2 size={13} />
            {deletedBlocksList.length > 0 && (
              <span
                className="w-2 h-2 rounded-full bg-red-500 ring-2 ring-[var(--color-surface)]"
                style={{ position: "absolute", top: "-2px", right: "-2px" }}
              />
            )}
          </button>
        </div>

        {!formData.heading_id ? (
          <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[var(--color-surface-raised)] flex items-center justify-center mb-3">
              <FileText size={20} className="text-[var(--color-ink-faint)]" />
            </div>
            <p className="text-xs text-[var(--color-ink-faint)]">
              Select a book, chapter, and heading above to view blocks.
            </p>
          </div>
        ) : showRecycleBin ? (
          loadingRecycleBin ? (
            <div className="py-10 text-center text-xs text-[var(--color-ink-faint)]">
              Loading deleted blocks...
            </div>
          ) : deletedBlocksList.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
              <div className="w-12 h-12 rounded-2xl bg-[var(--color-surface-raised)] flex items-center justify-center mb-3">
                <Trash2 size={20} className="text-[var(--color-ink-faint)]" />
              </div>
              <p className="text-xs text-[var(--color-ink-faint)]">
                Recycle Bin is empty for this heading.
              </p>
            </div>
          ) : (
            deletedBlocksList.map((block) => {
              const isRestoring = restoringBlockId === block.id;
              return (
                <div
                  key={block.id}
                  className="p-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] flex justify-between items-start gap-2 shadow-sm min-w-0"
                >
                  <div className="flex-1 min-w-0 overflow-hidden break-words">
                    <span className="text-[10px] font-mono font-bold bg-[var(--color-surface-raised)] p-1 px-1.5 rounded text-[var(--color-ink-soft)] inline-block mb-1">
                      Block #{block.sort_order || block.id}
                    </span>
                    {block.sub_heading && (
                      <p
                        dir="auto"
                        className="text-xs font-semibold text-[var(--color-ink)] mt-0.5 truncate"
                      >
                        {block.sub_heading}
                      </p>
                    )}
                    <div
                      className="text-xs text-[var(--color-ink-soft)] mt-1 line-clamp-2 break-words overflow-hidden"
                      dangerouslySetInnerHTML={{ __html: block.content_text || "" }}
                    />
                  </div>

                  <button
                    type="button"
                    disabled={isRestoring}
                    onClick={() => handleRestoreBlock(block.id)}
                    className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border border-[var(--color-primary)]/40 bg-[var(--color-primary-tint)] text-[var(--color-primary)] hover:opacity-90 transition-all shrink-0 disabled:opacity-50"
                    title="Restore content block"
                  >
                    {isRestoring ? "..." : "Restore"}
                  </button>
                </div>
              );
            })
          )
        ) : contentBlocksList.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[var(--color-surface-raised)] flex items-center justify-center mb-3">
              <FileText size={20} className="text-[var(--color-ink-faint)]" />
            </div>
            <p className="text-xs text-[var(--color-ink-faint)]">No content blocks found for this selection.</p>
          </div>
        ) : (
          contentBlocksList.map((block) => (
            <div
              key={block.id}
              className={`p-3 rounded-xl border bg-[var(--color-surface)] flex justify-between items-start shadow-sm transition-all min-w-0 ${
                existingBlockId === block.id ? "border-blue-400 ring-2 ring-blue-50 bg-blue-50/40" : "border-[var(--color-border)] hover:border-slate-300"
              }`}
            >
              <div
                className="flex-1 pr-2 min-w-0 overflow-hidden break-words"
              >
                <span
                  className="text-[10px] font-mono font-bold bg-[var(--color-surface-raised)] p-1 px-1.5 rounded text-[var(--color-ink-soft)] inline-block mb-1"
                >
                  Block #{block.sort_order || block.id}
                </span>
                {block.sub_heading && (
                  <p
                    dir="auto"
                    className="text-xs font-semibold text-[var(--color-ink)] mt-0.5 truncate"
                  >
                    {block.sub_heading}
                  </p>
                )}
                <div
                  className="text-xs text-[var(--color-ink-soft)] mt-1 line-clamp-2 break-words overflow-hidden"
                  dangerouslySetInnerHTML={{ __html: block.content_text || "" }}
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowRecycleBin(false);
                  handleLoadBlockForEdit(block);
                }}
                className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 border border-[var(--color-border)] text-[var(--color-ink-faint)] hover:border-blue-300 hover:text-[var(--color-primary)] hover:bg-[var(--color-primary-tint)] transition-all"
                title="Load into workspace for editing"
              >
                <Edit3 size={13} />
              </button>
            </div>
          ))
        )}
      </div>
    </>
  ) : (
    /* Minimalistic Vertical Placeholder when closed */
    <div className="flex-1 flex flex-col items-center pt-8 bg-[var(--color-surface-raised)]/50 text-[var(--color-ink-faint)] font-bold text-[10px] uppercase tracking-wider [writing-mode:vertical-lr]">
      Navigation Panel
    </div>
  )}
</aside>

        {/* ================= COLUMN 2: WORKSPACE CANVAS ================= */}
        
          <div className="flex-1 flex flex-col h-full min-h-0 bg-[var(--color-surface-raised)]">
          <div className="px-4 py-3 border-b border-[var(--color-border)] bg-[var(--color-surface)] flex items-center justify-between">
            <div className="flex items-center gap-1">
              <button type="button" onMouseDown={(e) => { e.preventDefault(); applyAction('bold'); }} className="p-2 rounded-lg bg-[var(--color-surface-raised)] text-[var(--color-ink-soft)] transition-colors"><Bold size={15} /></button>
              <button type="button" onMouseDown={(e) => { e.preventDefault(); applyAction('italic'); }} className="p-2 rounded-lg bg-[var(--color-surface-raised)] text-[var(--color-ink-soft)] transition-colors"><Italic size={15} /></button>
              <button type="button" onMouseDown={(e) => { e.preventDefault(); applyAction('underline'); }} className="p-2 rounded-lg bg-[var(--color-surface-raised)] text-[var(--color-ink-soft)] transition-colors"><Underline size={15} /></button>
              <div className="h-4 w-px 	bg-[var(--color-border)] mx-1" />
              <button type="button" onMouseDown={(e) => { e.preventDefault(); applyAction('justifyLeft'); }} className="p-2 rounded-lg bg-[var(--color-surface-raised)] text-[var(--color-ink-soft)] transition-colors"><AlignLeft size={15} /></button>
              <button type="button" onMouseDown={(e) => { e.preventDefault(); applyAction('justifyCenter'); }} className="p-2 rounded-lg bg-[var(--color-surface-raised)] text-[var(--color-ink-soft)] transition-colors"><AlignCenter size={15} /></button>
              <button type="button" onMouseDown={(e) => { e.preventDefault(); applyAction('justifyRight'); }} className="p-2 rounded-lg bg-[var(--color-surface-raised)] text-[var(--color-ink-soft)] transition-colors"><AlignRight size={15} /></button>

              <div className="h-4 w-px 	bg-[var(--color-border)] mx-1" />

              <input
                type="file"
                ref={fileInputRef}
                onChange={handleCanvasImageUpload}
                accept="image/*"
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-2 rounded-lg bg-[var(--color-surface-raised)] text-[var(--color-ink-soft)] flex items-center gap-1.5 text-xs font-semibold transition-colors"
                title="Insert Image"
              >
                <Image size={15} />
                <span>Add Image</span>
              </button>
            </div>

            <button
           type="button"
           onClick={() => setShowPreviewPanel((prev) => !prev)}
           className={`px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
           showPreviewPanel
           ? "bg-[var(--color-primary-tint)] text-[var(--color-primary)] border border-[var(--color-primary)]/30"
           : "bg-[var(--color-surface-raised)] text-[var(--color-ink-soft)]"
            }`}
                 >
              {showPreviewPanel ? "Hide Preview" : "Preview"}
           </button>

            <button
              type="button"
              onMouseDown={addPin}
              className="bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white px-3.5 py-2 rounded-xl text-xs font-semibold shadow-sm shadow-blue-200 transition-all active:scale-[0.98]"
            >
              📍 Drop Pin
            </button>


          </div>

          {/* <div className="flex-1 p-4 overflow-hidden min-h-0 bg-[var(--color-surface-raised)] flex justify-center">

<div
  ref={editorRef}
  contentEditable
  suppressContentEditableWarning
  dir="auto"
  onKeyDown={handleEditorKeyDown}
  onInput={(e) => {
    // 🔥 FIX: Extract the value outside the state setter
    const htmlValue = e.currentTarget.innerHTML;
    setFormData(prev => ({ ...prev, block_content: htmlValue }));
  }}
  onPaste={(e) => {
    e.preventDefault();
    const text = e.clipboardData.getData("text/plain");
    const selection = window.getSelection();
    if (!selection || !selection.rangeCount) return;
    selection.getRangeAt(0).deleteContents();
    selection.getRangeAt(0).insertNode(document.createTextNode(text));
    selection.collapseToEnd();
    
    // 🔥 FIX: Check if the ref exists before grabbing innerHTML
    if (editorRef.current) {
      const htmlValue = editorRef.current.innerHTML;
      setFormData(prev => ({ ...prev, block_content: htmlValue }));
    }
  }}
  className="w-full max-w-4xl h-auto min-h-[75vh] bg-[var(--color-surface)] border overflow-y-scroll no-scrollbar border-[var(--color-border)] rounded-2xl p-3 outline-none font-serif text-[var(--color-ink)] leading-[2.2] shadow-sm focus:ring-2 focus:ring-blue-500/20 focus:border-[var(--color-primary)] transition-all"
  style={{ fontSize: `${fontSize}px` }}
>
  Select variables from left panel to begin data extraction layout arrays...
</div>
          </div> */}
          {/* ---------------------------------------- */}
          <div
  className={`flex-1 p-4 overflow-hidden min-h-0 bg-[var(--color-surface-raised)] ${
    showPreviewPanel
      ? "grid grid-cols-1 lg:grid-cols-2 gap-4"
      : "flex justify-center"
  }`}
>
  <div
    ref={editorRef}
    contentEditable
    suppressContentEditableWarning
    dir="auto"
    onKeyDown={handleEditorKeyDown}
    onInput={(e) => {
      const htmlValue = e.currentTarget.innerHTML;
      setFormData((prev) => ({ ...prev, block_content: htmlValue }));
    }}
    onPaste={(e) => {
      e.preventDefault();
      const text = e.clipboardData.getData("text/plain");
      const selection = window.getSelection();
      if (!selection || !selection.rangeCount) return;
      selection.getRangeAt(0).deleteContents();
      selection.getRangeAt(0).insertNode(document.createTextNode(text));
      selection.collapseToEnd();

      if (editorRef.current) {
        const htmlValue = editorRef.current.innerHTML;
        setFormData((prev) => ({ ...prev, block_content: htmlValue }));
      }
    }}
    className={`w-full ${
      showPreviewPanel ? "h-full" : "max-w-4xl h-auto min-h-[75vh]"
    } bg-[var(--color-surface)] border overflow-y-scroll no-scrollbar border-[var(--color-border)] rounded-2xl p-3 outline-none font-serif text-[var(--color-ink)] leading-[2.2] shadow-sm focus:ring-2 focus:ring-blue-500/20 focus:border-[var(--color-primary)] transition-all`}
    style={{ fontSize: `${fontSize}px` }}
  >
    Select variables from left panel to begin data extraction layout arrays...
  </div>

  {showPreviewPanel && (
    <div className="w-full h-full bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-6 overflow-y-scroll no-scrollbar shadow-sm select-none">
      <div className="flex items-center justify-between pb-3 mb-5 border-b border-[var(--color-border)]">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
          Read-Only Book Preview
        </span>
        <span className="text-[11px] text-[var(--color-ink-faint)]">
          Non-editable live view
        </span>
      </div>

      {!formData.chapter_id ? (
        <p className="text-sm text-[var(--color-ink-faint)] text-center py-16">
          Select a book and chapter from the left panel to preview how your chapter looks.
        </p>
      ) : (
        <article className="space-y-6 font-serif text-[var(--color-ink)]">
          <h1
            dir="auto"
            className="text-2xl font-bold border-b border-[var(--color-border)] pb-3 text-[var(--color-ink)]"
          >
            {selectedChapterObj?.title || "Selected Chapter"}
          </h1>

          {headings.length === 0 ? (
            <p className="text-xs text-[var(--color-ink-faint)]">
              No headings found in this chapter yet.
            </p>
          ) : (
            headings.map((h) => {
              const hId = (h.id ?? h.heading_id)?.toString();
              const isCurrentHeading = hId === formData.heading_id;

              return (
                <section key={hId} className="space-y-4">
                  <h2
                    dir="auto"
                    className={`text-xl font-bold ${
                      isCurrentHeading
                        ? "text-[var(--color-primary)]"
                        : "text-[var(--color-ink)]"
                    }`}
                  >
                    {h.title}
                  </h2>

                  {isCurrentHeading ? (
                    <div className="space-y-5">
                      {contentBlocksList.map((block) => {
                        const isBeingEdited = existingBlockId === block.id;
                        const displaySubHeading = isBeingEdited
                          ? formData.sub_heading
                          : block.sub_heading;
                        const displayHtml =
                          isBeingEdited && liveDraftHtml
                            ? liveDraftHtml
                            : block.content_text || "";

                        return (
                          <div key={block.id} className="space-y-1.5">
                            {displaySubHeading && (
                              <h3
                                dir="auto"
                                className="text-base font-semibold text-[var(--color-ink)]"
                              >
                                {displaySubHeading}
                              </h3>
                            )}
                            <div
                              dir="auto"
                              className="leading-[2.1] text-[var(--color-ink)] [&_span[data-ref-id]]:hidden"
                              style={{ fontSize: `${fontSize}px` }}
                              dangerouslySetInnerHTML={{ __html: displayHtml }}
                            />
                          </div>
                        );
                      })}

                      {!existingBlockId &&
                        (formData.sub_heading.trim() || liveDraftHtml) && (
                          <div className="space-y-1.5 pt-2 border-t border-dashed border-[var(--color-border)]">
                            {formData.sub_heading.trim() && (
                              <h3
                                dir="auto"
                                className="text-base font-semibold text-[var(--color-ink)]"
                              >
                                {formData.sub_heading}
                              </h3>
                            )}
                            {liveDraftHtml && (
                              <div
                                dir="auto"
                                className="leading-[2.1] text-[var(--color-ink)] [&_span[data-ref-id]]:hidden"
                                style={{ fontSize: `${fontSize}px` }}
                                dangerouslySetInnerHTML={{
                                  __html: liveDraftHtml,
                                }}
                              />
                            )}
                          </div>
                        )}
                    </div>
                  ) : (
                    <p className="text-xs italic text-[var(--color-ink-faint)]">
                      Select this heading in Book Navigation to load its blocks here.
                    </p>
                  )}
                </section>
              );
            })
          )}
        </article>
      )}
    </div>
  )}
</div>
          {/* --------------------------------------------- */}
        </div>

        {/* ================= COLUMN 3: RIGHT SIDEBAR ================= */}
<aside 
  style={{ width: isSidebarOpen ? `${sidebarWidth}px` : "50px" }}
  className="bg-[var(--color-surface)] border-l border-[var(--color-border)] flex flex-col h-full transition-all duration-150 relative select-none"
>
  {isSidebarOpen && (
    <div
      onMouseDown={handleSidebarResize}
      className="absolute top-0 left-0 bottom-0 w-1.5 -ml-0.5 cursor-ew-resize hover:bg-[var(--color-primary-tint)]0/40 active:bg-[var(--color-primary)] transition-colors z-50"
      title="Drag to resize"
    />
  )}
  {/* Header Section */}
  <div className="px-2 bg-[var(--color-primary)] text-white flex items-center justify-between min-h-[64px]">
    {isSidebarOpen && (
      <div className="flex flex-col justify-center animate-fadeIn">
        <h2 className="text-xs font-bold tracking-wide uppercase">Reference Citations</h2>
        <span className="text-[11px] text-blue-100 mt-0.5">Anchored pin annotations</span>
      </div>
    )}
    
    {/* ↔️ The Sidebar Toggle Button */}
    <button
      type="button"
      onClick={() => setIsSidebarOpen(!isSidebarOpen)}
      className={`p-1.5 hover:bg-[var(--color-primary-dark)] rounded-lg transition-colors text-white ${!isSidebarOpen ? "w-full flex justify-center" : ""}`}
      title={isSidebarOpen ? "Collapse Sidebar" : "Expand Sidebar"}
    >
      {isSidebarOpen ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
    </button>
  </div>
{isSidebarOpen ? (
    <>
          <div className="flex-1 overflow-y-scroll no-scrollbar p-2 space-y-4 bg-[var(--color-surface-raised)]/50">
            {annotations.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
                <div className="w-12 h-12 rounded-2xl 	bg-[var(--color-surface-raised)] flex items-center justify-center mb-3">
                  <span className="text-lg">📍</span>
                </div>
                <p className="text-xs text-[var(--color-ink-faint)]">No reference pins yet. Click "Drop Pin" in the editor toolbar to add one.</p>
              </div>
            ) : (
              annotations.map((ann) => (
                <div
                  key={ann.id}
                  id={`card-${ann.id}`}
                  className={`rounded-xl border bg-[var(--color-surface)] overflow-hidden transition-all ${
                    activeRefId === ann.id ? " ring-1 ring-[var(--color-primary)]" : "border-[var(--color-border)]"
                  }`}
                >
                  <div className={`px-3 py-2 flex justify-between items-center text-white text-xs ${activeRefId === ann.id ? "bg-[var(--color-primary)]" : "bg-[var(--color-ink-soft)]"}`}>
                    <span className="font-mono font-bold text-[11px]">PIN_{ann.id ? ann.id.slice(-4) : "ERR"}</span>
                    <div className="flex items-center gap-2">
                      <button type="button" onClick={() => setOpenSections(p => ({ ...p, [ann.id]: !p[ann.id] }))} className="hover:opacity-80 transition-opacity">
                        <ChevronDown size={14} />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm("Are you sure you want to delete this entire reference pin? This will remove all its categories and sources.")) {
                          setAnnotations(p => p.filter(a => a.id !== ann.id));
                          if (editorRef.current) {
                            const inlinePinElement = editorRef.current.querySelector(`span[data-ref-id="${ann.id}"]`);
                            if (inlinePinElement) inlinePinElement.remove();
                          }
                          if (activeRefId === ann.id) setActiveRefId(null);
                        }
                        }}
                        className="text-white/70 hover:text-red-300 transition-colors"
                        title="Delete entire reference pin"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  {openSections[ann.id] && (
                    <div className="p-1 bg-[var(--color-surface-raised)]/70 space-y-1">
                      {ann.groups.map((group: any, gIdx: number) => (
                        <div key={group.id} className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl overflow-hidden shadow-sm">
                          <div className="	bg-[var(--color-surface-raised)] px-3 py-1 flex justify-between items-center border-b border-[var(--color-border)]">
                            <input
                              value={group.title}
                              dir="auto"
                              onChange={(e) => updateRef(ann.id, gIdx, null, 'title', e.target.value)}
                              onPaste={(e) =>
    pastePlainTextAtCursor(e, group.title || "", (nextVal) =>
      updateRef(ann.id, gIdx, null, 'title', nextVal)
    )
  }
                              className="bg-transparent font-bold text-[13px] mr-3 text-[var(--color-ink)] uppercase w-full outline-none tracking-wide"
                            />
                            <div className="flex items-center gap-2">
                              <button type="button" onClick={() => updateRef(ann.id, gIdx, null, 'isVisible', !group.isVisible)} className="text-[var(--color-ink-faint)] hover:text-[var(--color-ink-soft)] transition-colors">
                                {group.isVisible ? <ChevronDown size={14} /> : <ChevronRight size={16} />}
                              </button>
<button 
  type="button" 
  onClick={() => {
    // 👈 ADD THIS CONFIRMATION CHECK
    if (window.confirm(`Are you sure you want to delete the category "${group.title || 'New Category'}" and all its sources?`)) {
      setAnnotations(p => p.map(a => a.id === ann.id ?
         { ...a, groups: a.groups.filter((_: unknown, idx: number) => idx !== gIdx) } : a));
    }
  }} 
  className="text-red-400 hover:text-red-600 transition-colors"
>
  <Trash2 size={13} />
</button>
                            </div>
                          </div>

                          {group.isVisible && (
                            <div className="p-3 space-y-3">
                              {group.items.map((item: any, iIdx: number) => (
                                <div key={item.id} className="pl-1 border-l-2 border-blue-200 space-y-1.5">
                                  <div className="flex justify-between items-center mb-1">
                                    <input
                                      value={item.source}
                                      dir="auto"
                                      onChange={(e) => updateRef(ann.id, gIdx, iIdx, 'source', e.target.value)}
                                      onPaste={(e) =>
    pastePlainTextAtCursor(e, item.source || "", (nextVal) =>
      updateRef(ann.id, gIdx, iIdx, 'source', nextVal)
    )
  }
                                      className="text-xs font-semibold text-[var(--color-ink)] w-full mr-4 border-b border-b-gray-400 outline-none bg-transparent"
                                      placeholder="Source..."
                                    />
                                    <div className="flex items-center gap-2">
                                      <button type="button" onClick={() => updateRef(ann.id, gIdx, iIdx, 'isVisible', !item.isVisible)} className="text-[var(--color-ink-faint)] hover:text-[var(--color-ink-soft)] transition-colors">
                                        {item.isVisible ? <Eye size={12} /> : <EyeOff size={12} />}
                                      </button>
                                      {/* <button type="button" onClick={() => setAnnotations(p => p.map(a => a.id === ann.id ? { ...a, groups: a.groups.map((g: any, idx: number) => idx === gIdx ? { ...g, items: g.items.filter((_, sIdx) => sIdx !== iIdx) } : g) } : a))} className="text-red-400 hover:text-red-600 transition-colors">
                                        <Trash2 size={12} />
                                      </button> */}
                                      <button 
                                        type="button" 
                                          onClick={() => {
                                            // 👈 ADD THIS CONFIRMATION CHECK
                                            if (window.confirm(`Are you sure you want to delete the source "${item.source || 'Source Name'}"?`)) {
                                              setAnnotations(p => p.map(a => a.id === ann.id ? { ...a, groups: a.groups.map((g: any, idx: number) => idx === gIdx ? { ...g, items: g.items.filter((_: unknown, sIdx: number) => sIdx !== iIdx) } : g) } : a));
                                            }
                                          }} 
                                        className="text-red-400 hover:text-red-600 transition-colors"
                                      >
                                        <Trash2 size={12} />
                                      </button>
                                    </div>
                                  </div>

                                  {item.isVisible && (
  <div className="space-y-2 w-full">
    {/* Existing Details Textarea */}
    <textarea
      value={item.note}
      dir="auto"
      onChange={(e) => updateRef(ann.id, gIdx, iIdx, 'note', e.target.value)}
      onPaste={(e) =>
    pastePlainTextAtCursor(e, item.note || "", (nextVal) =>
      updateRef(ann.id, gIdx, iIdx, 'note', nextVal)
    )
  }
      className="w-full text-xs bg-[var(--color-surface-raised)] border text-[var(--color-ink)] border-[var(--color-border)]  rounded-lg p-2 h-14 resize-y overflow-y-scroll no-scrollbar outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[var(--color-primary)] transition-all"
      placeholder="Details..."
    />

<div className="border-t border-slate-400 py-2 px-1 mt-2 border rounded-lg ">
  {/* Header with Item-Specific Toggle Button */}
  <div className="flex items-center justify-between mb-1.5 ">
    <label className="text-[10px] font-bold text-[var(--color-ink-faint)] uppercase tracking-wide">
      Evidence Pic / Resource Links
    </label>
    <button
      type="button"
      onClick={() =>
        updateRef(
          ann.id,
          gIdx,
          iIdx,
          'isLinksOpen',
          item.isLinksOpen === undefined ? false : !item.isLinksOpen
        )
      }
      className="text-[var(--color-ink-faint)] hover:text-[var(--color-ink-soft)] transition-colors p-0.5 rounded"
      title={item.isLinksOpen !== false ? "Collapse section" : "Expand section"}
    >
      {item.isLinksOpen !== false ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
    </button>
  </div>

  {/* Collapsible Content Section */}
  {item.isLinksOpen !== false && (
    <div className="space-y-2  ">
      {/* 🔗 1. Links Input Section */}
      <div className="space-y-1.5">
        <div className="flex gap-1.5">
          <input
            type="url"
            placeholder="Paste or write link here..."
            value={citationLinkInput}
            onChange={(e) => setCitationLinkInput(e.target.value)}
            className="flex-1 text-[11px] bg-[var(--color-surface-raised)] border border-[var(--color-border)] rounded-lg px-2 py-1 outline-none focus:border-[var(--color-primary)] transition-all"
          />
          <button
            type="button"
            onClick={() => {
              if (citationLinkInput.trim()) {
                const currentLinks = item.links || [];
                updateRef(ann.id, gIdx, iIdx, 'links', [...currentLinks, citationLinkInput.trim()]);
                setCitationLinkInput(""); 
              }
            }}
            className="px-2 py-1 	bg-[var(--color-surface-raised)] hover:bg-[var(--color-primary-tint)] hover:text-[var(--color-primary)] rounded-lg text-[11px] font-semibold transition-colors shrink-0"
          >
            Add
          </button>
        </div>

        {/* Links Tag List */}
        {item.links && item.links.length > 0 && (
          <ul className="mt-1 space-y-1 bg-[var(--color-surface-raised)] p-1.5 rounded-lg border border-[var(--color-border)] max-h-24 overflow-y-auto">
            {item.links.map((lnk: string, idx: number) => (
              <li key={idx} className="flex items-center justify-between text-[11px] text-[var(--color-primary)] font-medium bg-[var(--color-surface)] px-2 py-1 rounded border border-[var(--color-border)] shadow-xs">
                <span className="truncate max-w-[160px]" title={lnk}>{lnk}</span>
                <button
                  type="button"
                  onClick={() => {
                    const filtered = item.links.filter((_: any, lIndex: number) => lIndex !== idx);
                    updateRef(ann.id, gIdx, iIdx, 'links', filtered);
                  }}
                  className="text-red-500 hover:bg-red-50 px-1 rounded transition-colors text-[9px]"
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* 🖼️ 2. Attached Images Section */}
      <div className="space-y-1.5">
        {item.image_paths && item.image_paths.length > 0 && (
          <div className="grid grid-cols-4 gap-1.5 border border-[var(--color-border)] p-1.5 rounded-lg bg-[var(--color-surface-raised)] max-h-24 overflow-y-auto">
            {item.image_paths.map((imgUrl: string, imgIdx: number) => (
              <div key={imgIdx} className="relative group aspect-square bg-[var(--color-surface)] rounded-lg border border-[var(--color-border)] overflow-hidden shadow-sm">
                <img src={imgUrl} alt="Ref Thumb" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => {
                    const filteredPaths = item.image_paths.filter((_: string, idx: number) => idx !== imgIdx);
                    updateRef(ann.id, gIdx, iIdx, 'image_paths', filteredPaths);
                  }}
                  className="absolute inset-0 bg-red-600/80 text-white flex items-center justify-center text-[10px] font-semibold opacity-0 group-hover:opacity-100 transition-opacity"
                  title="Remove image asset"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between bg-[var(--color-surface)] border border-[var(--color-border)] rounded-lg px-2.5 py-1.5">
          <span className="text-[10px] font-semibold text-[var(--color-ink-faint)] uppercase tracking-wide">Attached Images</span>
          <label className="text-xs font-semibold text-[var(--color-primary)] hover:text-blue-700 cursor-pointer transition-colors flex items-center gap-1">
            <Plus size={12} /> Add Pic
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleReferenceImageUpload(e, ann.id, gIdx, iIdx, item.image_paths || [])}
            />
          </label>
        </div>
      </div>
    </div>
  )}
</div>
  </div>
)}

                                </div>
                              ))}
                              <button
                                type="button"
                                onClick={() => setAnnotations(p => p.map(a => a.id === ann.id ? { ...a, groups: a.groups.map((g: any, idx: number) => idx === gIdx ? { ...g, items: [...g.items, { id: Date.now().toString(), source: "", note: "", isVisible: true }] } : g) } : a))}
                                className="text-xs font-semibold text-[var(--color-primary)] hover:text-blue-700 hover:underline transition-colors"
                              >
                                + Source
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => setAnnotations(p => p.map(a => a.id === ann.id ? { ...a, groups: [...a.groups, { id: Date.now().toString(), title: "New Category", isVisible: true, items: [] }] } : a))}
                        className="w-full py-2 border border-dashed border-slate-300 rounded-xl text-xs font-semibold text-[var(--color-ink-faint)] text-center bg-[var(--color-surface)] hover:text-[var(--color-primary)] hover:border-blue-300 transition-colors"
                      >
                        + Category
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          <div className="p-4 border-t border-[var(--color-border)] bg-[var(--color-surface)] space-y-2">
            <button
              type="submit"
              disabled={loading || deletingBlock || !formData.heading_id}
              className={`w-full py-2.5 px-4 rounded-xl text-sm font-semibold text-white transition-all active:scale-[0.98] ${
                loading || deletingBlock || !formData.heading_id
                  ? "bg-[var(--color-border-strong)] cursor-not-allowed"
                  : existingBlockId
                  ? "bg-[var(--color-primary)] hover:bg-emerald-700 shadow-sm shadow-emerald-200"
                  : "bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] shadow-sm shadow-blue-200"
              }`}
            >
              {loading ? "Saving..." : existingBlockId ? "Update content block" : "Save new block"}
            </button>

            {/* ✅ NEW: Delete button below Save in edit mode */}
            {existingBlockId && (
              <button
                type="button"
                disabled={loading || deletingBlock}
                onClick={handleDeleteBlock}
                className="w-full py-2.5 px-4 rounded-xl text-sm font-semibold text-red-500 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Trash2 size={14} />
                {deletingBlock ? "Deleting..." : "Delete content block"}
              </button>
            )}

            {/* ✅ Discard changes button */}
            {existingBlockId && (
              <button
                type="button"
                onClick={() => {
                  setExistingBlockId(null);
                  setFormData(prev => ({ ...prev, sub_heading: "", block_order: "" }));
                  setAnnotations([]);
                  setPendingImages([]);
                  setPendingRefFiles([]);
                  if (editorRef.current) {
                    editorRef.current.innerHTML = "Select variables from left panel to begin data extraction layout arrays...";
                  }
                }}
                className="w-full py-2 px-4 rounded-xl text-sm font-medium text-[var(--color-ink-soft)] bg-[var(--color-surface-raised)] border border-[var(--color-border)] transition-colors"
              >
                Discard changes
              </button>
            )}
          </div>
</>
  ) : (
    /* Minimalistic Placeholder when closed */
    <div className="flex-1 flex flex-col items-center pt-8 bg-[var(--color-surface-raised)]/50 text-[var(--color-ink-faint)] font-bold text-[10px] uppercase tracking-wider [writing-mode:vertical-lr]">
      References Panel
    </div>
  )}
</aside>
      </form>
    </div>
  );
}
export default function ContentsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <p className="text-sm opacity-60">Loading contents...</p>
        </div>
      }
    >
      <ContentsContent />
    </Suspense>
  );
}