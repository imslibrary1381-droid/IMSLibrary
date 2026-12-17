/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from "next/server";
import path from "path";
import fs from "fs/promises";
import { db } from "@/lib/db";

type BlockItem = Record<string, unknown> & {
  pins: PinItem[];
};
type PinCategoryItem = Record<string, unknown> & {
  pin_id: number | string | { toString(): string };
};

type PinItem = Record<string, unknown> & {
  pin_id: number | string | { toString(): string };
  pin_categories: PinCategoryItem[];
};

// Shapes used when collecting reference images (PUT)
type OldCitation = { image_paths?: string[] | null };
type OldSource = { source_citations: OldCitation[] };
type OldCategory = { category_sources: OldSource[] };
type OldPin = { pin_categories: OldCategory[] };

type AnnotationItem = { image_paths?: string[] };
type AnnotationGroup = { items?: AnnotationItem[] };
type AnnotationInput = { groups?: AnnotationGroup[] };

function getErrorMessage(error: unknown, fallback = "Something went wrong"): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

function extractImagePathsFromHtml(html: string): string[] {
  if (!html) return [];
  const paths: string[] = [];
  // Adjusted regex to match any c_img_ or fallback structural names inside canvas directory
  const srcRegex = /src="\/uploads\/(canvas\/[^"\s>]+)"/g;
  let match;
  while ((match = srcRegex.exec(html)) !== null) {
    paths.push(match[1]);
  }
  return paths;
}

async function deleteImageFiles(relativePaths: string[]) {
  for (const relPath of relativePaths) {
    try {
      if (!relPath) continue;

      // 🎯 FIX: Strip leading slashes and redundant '/uploads/' prefixes
      let cleanPath = relPath.trim();
      if (cleanPath.startsWith("/")) {
        cleanPath = cleanPath.substring(1);
      }
      if (cleanPath.startsWith("uploads/")) {
        cleanPath = cleanPath.replace("uploads/", "");
      }

      // Combine with public/uploads safely
      const absolutePath = path.join(process.cwd(), "public", "uploads", cleanPath);

      await fs.access(absolutePath);
      await fs.unlink(absolutePath);
      console.log(`🗑️ Physically deleted file from folder: ${absolutePath}`);
    } catch {
      console.warn(`⚠️ Cleanup skipped for asset path: ${relPath}`);
    }
  }
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const headingId = searchParams.get("headingId");
    const chapterId = searchParams.get("chapterId");
    const bookId = searchParams.get("bookId");

    // 1. Fetch deep nested structure under a specific Heading
    if (headingId) {
      const isRecycleBin = searchParams.get("recycleBin") === "true";

      const blocks = await db.contents.findMany({
        where: {
          heading_id: parseInt(headingId),
          status: isRecycleBin ? "D" : { not: "D" },
        },
        orderBy: isRecycleBin ? { deleted_at: "desc" } : { sort_order: "asc" },
        include: {
          pins: {
            include: {
              pin_categories: {
                include: {
                  category_sources: {
                    include: {
                      source_citations: true
                    }
                  }
                }
              }
            }
          }
        }
      });

      // Serialization safely preserves string types from database rows
      const serializedBlocks = (blocks as unknown as BlockItem[]).map(block => ({
        ...block,
        pins: block.pins.map((pin: PinItem) => ({
          ...pin,
          pin_id: pin.pin_id.toString(),
          pin_categories: pin.pin_categories.map((cat: PinCategoryItem) => ({
            ...cat,
            pin_id: cat.pin_id.toString(),
          }))
        }))
      }));

      return NextResponse.json(serializedBlocks);
    }

    // 2. Fetch Headings under a Chapter
    if (chapterId) {
      const headings = await db.headings.findMany({
        where: { chapter_id: parseInt(chapterId) },
        orderBy: { sort_order: "asc" }, // Mapped to headings.sort_order
      });
      return NextResponse.json(headings);
    }

    // 3. Fetch Chapters under a Book
    if (bookId) {
      const chapters = await db.chapters.findMany({
        where: { book_id: parseInt(bookId) },
        orderBy: { sort_order: "asc" }, // Mapped to chapters.sort_order
      });
      return NextResponse.json(chapters);
    }

    // 4. Fetch only the logged-in user's books for the dropdown catalog list
    const userId = searchParams.get("userId"); // ✅ NEW

    if (!userId) {
      return NextResponse.json({ error: "userId is required" }, { status: 400 });
    }

    const bookList = await db.books.findMany({
      where: { user_id: parseInt(userId) }, // ✅ NEW: only this user's books
      orderBy: { title: "asc" },
    });
    return NextResponse.json(bookList);

  } catch (error: unknown) {
    console.error("Content GET Route Error:", error);
    return NextResponse.json(
      { error: getErrorMessage(error, "Server Fetch Error") },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { heading_id, body_text, sub_heading, annotations } = body;
    const cleanSubHeading =
      typeof sub_heading === "string" && sub_heading.trim()
        ? sub_heading.trim()
        : null;

    if (!heading_id || !body_text) {
      return NextResponse.json({ error: "Missing Core Mandatory Parameters" }, { status: 400 });
    }

    const savedResult = await db.$transaction(async (tx: any) => {
      // 1. Create content item block linked to the heading template
      const parsedHeadingId = parseInt(heading_id, 10);

      const lastBlock = await tx.contents.findFirst({
        where: { heading_id: parsedHeadingId },
        orderBy: { sort_order: "desc" },
        select: { sort_order: true },
      });

      const nextSortOrder = (lastBlock?.sort_order ?? 0) + 1;
      const newBlock = await tx.contents.create({
        data: {
          heading_id: parsedHeadingId,
          sub_heading: cleanSubHeading,
          content_text: body_text,
          sort_order: nextSortOrder,
          status: "A",
        }
      });

      if (Array.isArray(annotations) && annotations.length > 0) {
        for (const ann of annotations) {
          const pinDatabaseId = ann.id.toString();

          // 2. Create annotation Pin linking to contents.id
          await tx.pins.create({
            data: {
              pin_id: pinDatabaseId,
              content_id: newBlock.id // 🎯 FIX: Updated column name to match schema
            }
          });

          // Loop over annotation category categories
          if (Array.isArray(ann.groups)) {
            for (let cIdx = 0; cIdx < ann.groups.length; cIdx++) {
              const group = ann.groups[cIdx];

              const categoryRecord = await tx.pin_categories.create({
                data: {
                  pin_id: pinDatabaseId,
                  title: group.title || "Untitled Category",
                  sort_order: cIdx + 1 // 🎯 FIX: Provided mandatory sorting index
                }
              });

              // Loop over source items under the category block
              if (Array.isArray(group.items)) {
                for (let sIdx = 0; sIdx < group.items.length; sIdx++) {
                  const item = group.items[sIdx];

                  const sourceRecord = await tx.category_sources.create({
                    data: {
                      category_id: categoryRecord.id,
                      title: item.source || "Untitled Source",
                      sort_order: sIdx + 1 // 🎯 FIX: Provided mandatory sorting index
                    }
                  });

                  // 3. Persist deep specific data details if populated
                  if ((item.note && item.note.trim() !== "") || (item.image_paths && item.image_paths.length > 0) || (item.links && item.links.length > 0)) {
                    await tx.source_citations.create({
                      data: {
                        source_id: sourceRecord.id,
                        title: item.note || "",
                        image_paths: item.image_paths || [],
                        links: item.links || [] // 🚀 Mapped structural links string arrays cleanly
                      }
                    });
                  }
                }
              }
            }
          }
        }
      }
      return newBlock;
    });

    return NextResponse.json({ success: true, block: { id: savedResult.id } });
  } catch (error: unknown) {
    console.error("Content POST Route Error:", error);
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const { block_id, heading_id, body_text, block_order, sub_heading, annotations } = body;

    const cleanSubHeading =
      typeof sub_heading === "string" && sub_heading.trim()
        ? sub_heading.trim()
        : null;

    if (!block_id || !heading_id || !body_text) {
      return NextResponse.json({ error: "Missing Mandatory Update Parameters" }, { status: 400 });
    }

    // 1. Track older canvas items for physical filesystem cleanups from correct pluralized model
    const existingBlock = await db.contents.findUnique({
      where: { id: parseInt(block_id) },
      select: {
        heading_id: true,
        sort_order: true,
        content_text: true, // 🎯 FIX: Matches your contents model column
        pins: {
          include: {
            pin_categories: {
              include: {
                category_sources: {
                  include: { source_citations: true }
                }
              }
            }
          }
        }
      }
    });

    const oldHtml = existingBlock?.content_text || "";
    const oldImages = extractImagePathsFromHtml(oldHtml);
    const newImages = extractImagePathsFromHtml(body_text);
    const orphanImages = oldImages.filter(img => !newImages.includes(img));

    // Gather reference images that were deleted by checking old record sets
    const oldRefImages: string[] = [];
    const existingPins = (existingBlock?.pins ?? []) as unknown as OldPin[];
    existingPins.forEach((p) =>
      p.pin_categories.forEach((c) =>
        c.category_sources.forEach((s) =>
          s.source_citations.forEach((cit) => {
            if (cit.image_paths) oldRefImages.push(...cit.image_paths);
          })
        )
      )
    );

    const newRefImages: string[] = [];
    if (Array.isArray(annotations)) {
      (annotations as AnnotationInput[]).forEach((a) =>
        a.groups?.forEach((g) =>
          g.items?.forEach((i) => {
            if (i.image_paths) newRefImages.push(...i.image_paths);
          })
        )
      );
    }
    const orphanRefImages = oldRefImages.filter(img => !newRefImages.includes(img));

    // 2. Safe transaction processing blocks
    await db.$transaction(async (tx: any) => {
      const parsedBlockId = parseInt(block_id, 10);
      const parsedHeadingId = parseInt(heading_id, 10);

      let nextSortOrder = existingBlock?.sort_order ?? 1;

      if (existingBlock && existingBlock.heading_id !== parsedHeadingId) {
        const lastBlockInTarget = await tx.contents.findFirst({
          where: { heading_id: parsedHeadingId },
          orderBy: { sort_order: "desc" },
          select: { sort_order: true },
        });
        nextSortOrder = (lastBlockInTarget?.sort_order ?? 0) + 1;
      } else if (!existingBlock && block_order) {
        nextSortOrder = parseInt(block_order, 10);
      }

      await tx.contents.update({
        where: { id: parsedBlockId },
        data: {
          heading_id: parsedHeadingId,
          sub_heading: cleanSubHeading,
          content_text: body_text,
          sort_order: nextSortOrder,
        }
      });

      // Cascade deletion safely drops child items via content relation key
      await tx.pins.deleteMany({ where: { content_id: parseInt(block_id) } });

      if (Array.isArray(annotations) && annotations.length > 0) {
        for (const ann of annotations) {
          const pinDatabaseId = ann.id.toString();

          await tx.pins.create({
            data: {
              pin_id: pinDatabaseId,
              content_id: parseInt(block_id) // 🎯 FIX: Adjusted key mapping to match your schema
            }
          });

          if (Array.isArray(ann.groups)) {
            for (let cIdx = 0; cIdx < ann.groups.length; cIdx++) {
              const group = ann.groups[cIdx];

              const categoryRecord = await tx.pin_categories.create({
                data: {
                  pin_id: pinDatabaseId,
                  title: group.title || "Untitled Category",
                  sort_order: cIdx + 1 // 🎯 FIX: Insert required schema integer
                }
              });

              if (Array.isArray(group.items)) {
                for (let sIdx = 0; sIdx < group.items.length; sIdx++) {
                  const item = group.items[sIdx];

                  const sourceRecord = await tx.category_sources.create({
                    data: {
                      category_id: categoryRecord.id,
                      title: item.source || "Untitled Source",
                      sort_order: sIdx + 1 // 🎯 FIX: Insert required schema integer
                    }
                  });

                  if ((item.note && item.note.trim() !== "") || (item.image_paths && item.image_paths.length > 0) || (item.links && item.links.length > 0)) {
                    await tx.source_citations.create({
                      data: {
                        source_id: sourceRecord.id,
                        title: item.note || "",
                        image_paths: item.image_paths || [],
                        links: item.links || [] // 🚀 Retains array matching options
                      }
                    });
                  }
                }
              }
            }
          }
        }
      }
    });

    // 3. Clear file system space safely after transaction commits successfully
    if (orphanImages.length > 0) await deleteImageFiles(orphanImages);
    if (orphanRefImages.length > 0) await deleteImageFiles(orphanRefImages);

    return NextResponse.json({ success: true, message: "Content updated successfully!" });
  } catch (error: unknown) {
    console.error("PUT Exception Run:", error);
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const idParam = searchParams.get("id");
    const blockId = idParam ? parseInt(idParam, 10) : NaN;

    if (!blockId || Number.isNaN(blockId)) {
      return NextResponse.json({ error: "Block id is required" }, { status: 400 });
    }

    const updated = await db.contents.update({
      where: { id: blockId },
      data: {
        status: "D",
        deleted_at: new Date(),
      },
    });

    return NextResponse.json({ success: true, block: updated });
  } catch (error: unknown) {
    console.error("Content DELETE Route Error:", error);
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const blockId = body?.id ? parseInt(String(body.id), 10) : NaN;

    if (!blockId || Number.isNaN(blockId)) {
      return NextResponse.json({ error: "Block id is required" }, { status: 400 });
    }

    const existing = await db.contents.findUnique({
      where: { id: blockId },
      select: { heading_id: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "Content block not found" }, { status: 404 });
    }

    const lastBlock = await db.contents.findFirst({
      where: {
        heading_id: existing.heading_id,
        status: { not: "D" },
      },
      orderBy: { sort_order: "desc" },
      select: { sort_order: true },
    });

    const restored = await db.contents.update({
      where: { id: blockId },
      data: {
        status: "A",
        deleted_at: null,
        sort_order: (lastBlock?.sort_order ?? 0) + 1,
      },
    });

    return NextResponse.json({ success: true, block: restored });
  } catch (error: unknown) {
    console.error("Content PATCH Route Error:", error);
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}