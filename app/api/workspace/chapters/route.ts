import { NextResponse } from "next/server";
import { db } from "@/lib/db";

type BookOption = {
  id: number;
  title: string;
};

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong";
}

// GET: if bookId is passed, return chapters for that book.
// Otherwise return the list of books (for the dropdown).
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const bookId = searchParams.get("bookId");
    const queryId = searchParams.get("userId") || searchParams.get("userid");

    if (!queryId) {
      return NextResponse.json({ debugError: "Missing userId in query string" }, { status: 400 });
    }

    const parsedUserId = parseInt(queryId);

    if (bookId) {
      const isDeletedView = searchParams.get("deleted") === "true";

      const chapters = await db.chapters.findMany({
        where: {
          book_id: parseInt(bookId),
          status: isDeletedView ? "D" : { in: ["A", "P"] },
        },
        orderBy: isDeletedView
          ? [{ deleted_at: "desc" }, { id: "desc" }]
          : [{ sort_order: "asc" }, { id: "asc" }],
      });
      return NextResponse.json(chapters);
    }

    const allBooks: BookOption[] = await db.books.findMany({
      where: { user_id: parsedUserId },
      select: { id: true, title: true },
    });

    const formatted = allBooks.map((b) => ({ book_id: b.id, title: b.title }));

    return NextResponse.json(formatted);
  } catch (error: unknown) {
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const bookId = parseInt(body.book_id);
    const nextStatus = body.status === "P" ? "P" : "A";

    if (!bookId) {
      return NextResponse.json({ error: "Book id is required" }, { status: 400 });
    }
    if (!body.title || !String(body.title).trim()) {
      return NextResponse.json({ error: "Chapter title cannot be empty" }, { status: 400 });
    }

    const maxOrder = await db.chapters.aggregate({
      where: {
        book_id: bookId,
        status: { in: ["A", "P"] },
      },
      _max: { sort_order: true },
    });

    const nextSortOrder = (maxOrder._max.sort_order ?? 0) + 1;

    const newChapter = await db.chapters.create({
      data: {
        book_id: bookId,
        title: String(body.title).trim(),
        sort_order: nextSortOrder,
        status: nextStatus,
      },
    });

    return NextResponse.json(newChapter, { status: 201 });
  } catch (error: unknown) {
    console.error("Chapter Error:", error);
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}

// ✏️ PUT: Update an existing chapter
export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const { id, title, sort_order, status } = body;

    if (!id) {
      return NextResponse.json({ error: "Chapter id is required" }, { status: 400 });
    }
    if (!title) {
      return NextResponse.json({ error: "Chapter title cannot be empty" }, { status: 400 });
    }

    const existing = await db.chapters.findUnique({
      where: { id: parseInt(id) },
      select: { status: true },
    });

    if (existing?.status === "B") {
      return NextResponse.json(
        { error: "Blocked chapters cannot be modified" },
        { status: 403 }
      );
    }

    const nextStatus = status === "A" || status === "P" ? status : undefined;

    const updatedChapter = await db.chapters.update({
      where: { id: parseInt(id) },
      data: {
        title,
        sort_order: sort_order ? parseInt(sort_order) : undefined,
        ...(nextStatus ? { status: nextStatus } : {}),
        updated_at: new Date(),
      },
    });

    return NextResponse.json(updatedChapter);
  } catch (error: unknown) {
    console.error("Chapter Update Error:", error);
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Chapter id is required" }, { status: 400 });
    }

    const chapterId = parseInt(id);
    const existing = await db.chapters.findUnique({
      where: { id: chapterId },
      select: { status: true },
    });

    if (existing?.status === "B") {
      return NextResponse.json(
        { error: "Blocked chapters cannot be deleted" },
        { status: 403 }
      );
    }

    const now = new Date();
    const softDeleted = await db.chapters.update({
      where: { id: chapterId },
      data: {
        status: "D",
        deleted_at: now,
        updated_at: now,
      },
    });

    return NextResponse.json({ message: "Chapter moved to deleted items", chapter: softDeleted });
  } catch (error: unknown) {
    console.error("Chapter Delete Error:", error);
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const id = body.id ? parseInt(body.id) : NaN;

    if (!id) {
      return NextResponse.json({ error: "Chapter id is required" }, { status: 400 });
    }

    const existing = await db.chapters.findUnique({
      where: { id },
      select: { id: true, book_id: true, status: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "Chapter not found" }, { status: 404 });
    }

    if (existing.status === "B") {
      return NextResponse.json(
        { error: "Blocked chapters cannot be restored" },
        { status: 403 }
      );
    }

    const maxOrder = await db.chapters.aggregate({
      where: {
        book_id: existing.book_id,
        status: { in: ["A", "P"] },
      },
      _max: { sort_order: true },
    });

    const nextSortOrder = (maxOrder._max.sort_order ?? 0) + 1;

    const restored = await db.chapters.update({
      where: { id },
      data: {
        status: "A",
        deleted_at: null,
        sort_order: nextSortOrder,
        updated_at: new Date(),
      },
    });

    return NextResponse.json(restored);
  } catch (error: unknown) {
    console.error("Chapter Restore Error:", error);
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}