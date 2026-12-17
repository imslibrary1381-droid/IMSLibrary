import { NextResponse } from "next/server";
import { db } from "@/lib/db";

type BookRow = {
  id: number | string;
  title: string;
};

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong";
}

// GET: cascading dropdown support
// - no params: return all books
// - bookId only: return chapters for that book
// - chapterId: return headings for that chapter
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const bookId = searchParams.get("bookId");
  const chapterId = searchParams.get("chapterId");
  const recycleBin = searchParams.get("recycleBin") === "true";

  const userId = searchParams.get("userId") || searchParams.get("userid");
  if (!userId) {
    return NextResponse.json({ debugError: "Missing userId in query string" }, { status: 400 });
  }

  const parsedUserId = parseInt(userId);
  if (Number.isNaN(parsedUserId)) {
    return NextResponse.json({ error: "Invalid userId" }, { status: 400 });
  }

  try {
    // Recycle Bin mode: return all soft-deleted ('D') headings for this user,
    // grouped by Book -> Chapter -> Headings (only books/chapters that have deleted headings).
    if (recycleBin) {
      const deletedHeadings = await db.headings.findMany({
        where: {
          status: "D",
          chapters: {
            status: { not: "B" },
            books: {
              user_id: parsedUserId,
              status: { not: "B" },
            },
          },
        },
        select: {
          id: true,
          chapter_id: true,
          title: true,
          sort_order: true,
          status: true,
          deleted_at: true,
          chapters: {
            select: {
              id: true,
              title: true,
              sort_order: true,
              book_id: true,
              books: {
                select: {
                  id: true,
                  title: true,
                },
              },
            },
          },
        },
        orderBy: [{ deleted_at: "desc" }, { id: "desc" }],
      });

      const bookMap = new Map<
        number,
        {
          book_id: number;
          book_title: string;
          deleted_count: number;
          chapters: Map<
            number,
            {
              chapter_id: number;
              chapter_title: string;
              chapter_order: number;
              deleted_count: number;
              headings: {
                id: number;
                chapter_id: number;
                title: string;
                sort_order: number;
                status: string | null;
                deleted_at: Date | null;
              }[];
            }
          >;
        }
      >();

      for (const h of deletedHeadings) {
        const ch = h.chapters;
        const bk = ch.books;

        if (!bookMap.has(bk.id)) {
          bookMap.set(bk.id, {
            book_id: bk.id,
            book_title: bk.title,
            deleted_count: 0,
            chapters: new Map(),
          });
        }
        const bookEntry = bookMap.get(bk.id)!;
        bookEntry.deleted_count += 1;

        if (!bookEntry.chapters.has(ch.id)) {
          bookEntry.chapters.set(ch.id, {
            chapter_id: ch.id,
            chapter_title: ch.title,
            chapter_order: ch.sort_order,
            deleted_count: 0,
            headings: [],
          });
        }
        const chapterEntry = bookEntry.chapters.get(ch.id)!;
        chapterEntry.deleted_count += 1;

        chapterEntry.headings.push({
          id: h.id,
          chapter_id: h.chapter_id,
          title: h.title,
          sort_order: h.sort_order,
          status: h.status,
          deleted_at: h.deleted_at,
        });
      }

      const grouped = Array.from(bookMap.values()).map((b) => ({
        book_id: b.book_id,
        book_title: b.book_title,
        deleted_count: b.deleted_count,
        chapters: Array.from(b.chapters.values()).sort((a, z) => a.chapter_order - z.chapter_order),
      }));

      return NextResponse.json(grouped);
    }

    if (chapterId) {
      const headings = await db.headings.findMany({
        where: {
          chapter_id: parseInt(chapterId),
          status: { in: ["A", "P"] },
        },
        orderBy: [{ sort_order: "asc" }, { id: "asc" }],
      });
      return NextResponse.json(headings);
    }

    if (bookId) {
      const allChapters = await db.chapters.findMany({
        where: {
          book_id: parseInt(bookId),
          status: { in: ["A", "P"] },
        },
        select: { id: true, title: true, sort_order: true },
        orderBy: [{ sort_order: "asc" }, { id: "asc" }],
      });
      return NextResponse.json(allChapters);
    }

    const allBooks = await db.books.findMany({
      where: {
        user_id: parsedUserId,
        status: { in: ["A", "P"] },
      },
      select: { id: true, title: true },
      orderBy: { id: "asc" },
    });
    const formatted = (allBooks as BookRow[]).map((b: BookRow) => ({ book_id: b.id, title: b.title }));
    return NextResponse.json(formatted);
  } catch (error: unknown) {
    console.error("Error fetching data:", error);
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const chapterId = parseInt(body.chapter_id);
    const trimmedTitle = typeof body.title === "string" ? body.title.trim() : "";
    const nextStatus = body.status === "P" ? "P" : "A";

    if (!chapterId || !trimmedTitle) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const chapter = await db.chapters.findUnique({
      where: { id: chapterId },
      select: { status: true },
    });

    if (!chapter) {
      return NextResponse.json({ error: "Chapter not found" }, { status: 404 });
    }

    if (chapter.status === "B") {
      return NextResponse.json({ error: "Cannot add headings to a blocked chapter" }, { status: 403 });
    }

    const maxOrder = await db.headings.aggregate({
      where: {
        chapter_id: chapterId,
        status: { in: ["A", "P"] },
      },
      _max: { sort_order: true },
    });

    const nextSortOrder = (maxOrder._max.sort_order ?? 0) + 1;

    const newHeading = await db.headings.create({
      data: {
        chapter_id: chapterId,
        title: trimmedTitle,
        sort_order: nextSortOrder,
        status: nextStatus,
      },
    });

    return NextResponse.json(newHeading, { status: 201 });
  } catch (error: unknown) {
    console.error("Heading Create Error:", error);
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const { id, title, sort_order, status } = body;

    if (!id) {
      return NextResponse.json({ error: "Heading id is required" }, { status: 400 });
    }
    if (!title || !String(title).trim()) {
      return NextResponse.json({ error: "Heading title cannot be empty" }, { status: 400 });
    }

    const headingId = parseInt(id);
    const existing = await db.headings.findUnique({
      where: { id: headingId },
      select: { status: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "Heading not found" }, { status: 404 });
    }

    if (existing.status === "B") {
      return NextResponse.json({ error: "Blocked headings cannot be modified" }, { status: 403 });
    }

    const nextStatus = status === "A" || status === "P" ? status : undefined;

    const updatedHeading = await db.headings.update({
      where: { id: headingId },
      data: {
        title: String(title).trim(),
        ...(sort_order !== undefined ? { sort_order: parseInt(sort_order) } : {}),
        ...(nextStatus ? { status: nextStatus } : {}),
        updated_at: new Date(),
      },
    });

    return NextResponse.json(updatedHeading);
  } catch (error: unknown) {
    console.error("Heading Update Error:", error);
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Heading id is required" }, { status: 400 });
    }

    const headingId = parseInt(id);
    const existing = await db.headings.findUnique({
      where: { id: headingId },
      select: { status: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "Heading not found" }, { status: 404 });
    }

    if (existing.status === "B") {
      return NextResponse.json({ error: "Blocked headings cannot be deleted" }, { status: 403 });
    }

    const now = new Date();
    const softDeleted = await db.headings.update({
      where: { id: headingId },
      data: {
        status: "D",
        deleted_at: now,
        updated_at: now,
      },
    });

    return NextResponse.json({ message: "Heading moved to deleted items", heading: softDeleted });
  } catch (error: unknown) {
    console.error("Heading Delete Error:", error);
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const headingId = body.id ? parseInt(body.id) : NaN;

    if (!headingId) {
      return NextResponse.json({ error: "Heading id is required" }, { status: 400 });
    }

    const existing = await db.headings.findUnique({
      where: { id: headingId },
      select: { id: true, chapter_id: true, status: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "Heading not found" }, { status: 404 });
    }

    if (existing.status === "B") {
      return NextResponse.json({ error: "Blocked headings cannot be restored" }, { status: 403 });
    }

    const maxOrder = await db.headings.aggregate({
      where: {
        chapter_id: existing.chapter_id,
        status: { in: ["A", "P"] },
      },
      _max: { sort_order: true },
    });

    const nextSortOrder = (maxOrder._max.sort_order ?? 0) + 1;

    const restored = await db.headings.update({
      where: { id: headingId },
      data: {
        status: "A",
        deleted_at: null,
        sort_order: nextSortOrder,
        updated_at: new Date(),
      },
    });

    return NextResponse.json(restored);
  } catch (error: unknown) {
    console.error("Heading Restore Error:", error);
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}