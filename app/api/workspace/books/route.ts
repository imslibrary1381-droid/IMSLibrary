import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import fs from "fs";
import path from "path";

// 📥 GET: Fetch active books for a specific user
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const queryId = searchParams.get("userId") || searchParams.get("userid");

    if (!queryId) {
      return NextResponse.json({ debugError: "Missing userId in query string" }, { status: 400 });
    }

    const parsedUserId = parseInt(queryId);
    const isDeletedView = searchParams.get("deleted") === "true";

    try {
      const userBooks = await db.books.findMany({
        where: {
    user_id: parsedUserId,
    status: isDeletedView ? "D" : { in: ["A", "P"] },
  },
  orderBy: isDeletedView
    ? [{ deleted_at: "desc" }, { id: "desc" }]
    : [{ sort_order: "asc" }, { id: "desc" }],

      });
      return NextResponse.json(userBooks);
    } catch (dbError: any) {
      console.error("DATABASE CRASH:", dbError);
      return NextResponse.json({
        error: "Database query failed",
        message: dbError.message,
        code: dbError.code
      }, { status: 500 });
    }

  } catch (generalError: any) {
    return NextResponse.json({ error: "General server error", message: generalError.message }, { status: 500 });
  }
}

// 📤 POST: Create a book record and write cover image
// 📤 POST: Create a book record and write cover image
export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const title = formData.get("title") as string;
    const author_name = formData.get("author_name") as string;
    const userId = formData.get("userId") as string;
    const statusRaw = (formData.get("status") as string | null) || "A";
    const seriesIdRaw = formData.get("series_id") as string | null;
    const sortOrderRaw = formData.get("sort_order") as string | null;
    const coverFile = formData.get("cover") as File | null;

    if (!title) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 });
    }
    if (!userId) {
      return NextResponse.json({ error: "userId is required" }, { status: 400 });
    }

    const parsedUserId = parseInt(userId, 10);
    const nextStatus = statusRaw === "P" ? "P" : "A";
    const parsedSeriesId =
      seriesIdRaw && seriesIdRaw.trim() !== "" ? parseInt(seriesIdRaw, 10) : null;

    let finalSortOrder: number;
    if (sortOrderRaw && sortOrderRaw.trim() !== "") {
      finalSortOrder = parseInt(sortOrderRaw, 10);
    } else {
      const maxRow = await db.books.aggregate({
        _max: { sort_order: true },
        where: {
          user_id: parsedUserId,
          series_id: parsedSeriesId,
        },
      });
      finalSortOrder = (maxRow._max.sort_order ?? 0) + 1;
    }

    const newBook = await db.books.create({
      data: {
        title: title,
        author_name: author_name || null,
        status: nextStatus,
        sort_order: finalSortOrder,
        is_published: false,
        users: {
          connect: { id: parsedUserId },
        },
        ...(parsedSeriesId
          ? {
              series: {
                connect: { id: parsedSeriesId },
              },
            }
          : {}),
      },
    });

    // 🎯 SAVING TO THE NEW PATH LOCATION
    if (coverFile) {
      const dirPath = path.join(process.cwd(), "public", "uploads", "books-cover");

      if (!fs.existsSync(dirPath)) {
        fs.mkdirSync(dirPath, { recursive: true });
      }

      const buffer = Buffer.from(await coverFile.arrayBuffer());
      const filePath = path.join(dirPath, `${newBook.id}.jpg`);
      fs.writeFileSync(filePath, buffer);
    }

    return NextResponse.json(newBook, { status: 201 });
  } catch (error: any) {
    console.error("Database POST Operational Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// ✏️ PUT: Fixed to use request.formData() so update mode works with files!
// ✏️ PUT: Update book details, status ('A' | 'P' | 'D'), series, and sort_order
export async function PUT(request: Request) {
  try {
    const formData = await request.formData();
    const id = formData.get("id") as string;
    const title = formData.get("title") as string;
    const author_name = formData.get("author_name") as string;
    const statusRaw = formData.get("status") as string | null;
    const seriesIdRaw = formData.get("series_id") as string | null;
    const sortOrderRaw = formData.get("sort_order") as string | null;
    const coverFile = formData.get("cover") as File | null;

    if (!id) {
      return NextResponse.json({ error: "Book ID is required for updating" }, { status: 400 });
    }
    if (!title) {
      return NextResponse.json({ error: "Book title cannot be empty" }, { status: 400 });
    }

    const bookId = parseInt(id, 10);
    const existing = await db.books.findUnique({ where: { id: bookId } });

    if (!existing) {
      return NextResponse.json({ error: "Book not found" }, { status: 404 });
    }
    if (existing.status === "B") {
      return NextResponse.json(
        { error: "This book is blocked by a site admin and cannot be modified." },
        { status: 403 }
      );
    }

    const parsedSeriesId =
      seriesIdRaw && seriesIdRaw.trim() !== "" ? parseInt(seriesIdRaw, 10) : null;
    const parsedSortOrder =
      sortOrderRaw && sortOrderRaw.trim() !== "" ? parseInt(sortOrderRaw, 10) : undefined;

    const statusData: { status?: string; deleted_at?: Date | null } = {};
    if (statusRaw === "A" || statusRaw === "P") {
      statusData.status = statusRaw;
      statusData.deleted_at = null;
    } else if (statusRaw === "D") {
      statusData.status = "D";
      statusData.deleted_at = new Date();
    }

    const updatedBook = await db.books.update({
      where: { id: bookId },
      data: {
        title: title,
        author_name: author_name || null,
        ...statusData,
        ...(parsedSortOrder !== undefined ? { sort_order: parsedSortOrder } : {}),
        updated_at: new Date(),
        series: parsedSeriesId
          ? { connect: { id: parsedSeriesId } }
          : { disconnect: true },
      },
    });

    if (coverFile) {
      const dirPath = path.join(process.cwd(), "public", "uploads", "books-cover");
      if (!fs.existsSync(dirPath)) {
        fs.mkdirSync(dirPath, { recursive: true });
      }

      const buffer = Buffer.from(await coverFile.arrayBuffer());
      const filePath = path.join(dirPath, `${updatedBook.id}.jpg`);
      fs.writeFileSync(filePath, buffer);
    }

    return NextResponse.json(updatedBook);
  } catch (error: any) {
    console.error("SERVER UPDATE ERROR LOG:", error);
    return NextResponse.json(
      { error: "Database updating failure", details: error.message },
      { status: 500 }
    );
  }
}

// 🗑️ DELETE: Remove a book record and clean up file on disk
// 🗑️ DELETE: Soft-delete a book (status = 'D') without losing children or cover image
export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Book id is required" }, { status: 400 });
    }

    const bookId = parseInt(id, 10);
    const existing = await db.books.findUnique({ where: { id: bookId } });

    if (!existing) {
      return NextResponse.json({ error: "Book not found" }, { status: 404 });
    }
    if (existing.status === "B") {
      return NextResponse.json(
        { error: "This book is blocked by a site admin." },
        { status: 403 }
      );
    }

    await db.books.update({
      where: { id: bookId },
      data: {
        status: "D",
        deleted_at: new Date(),
        updated_at: new Date(),
      },
    });

    return NextResponse.json({ message: "Book moved to deleted items" });
  } catch (error: any) {
    console.error("Book Delete Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// ♻️ PATCH: Restore a soft-deleted ('D') book with collision-free sort_order
export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const bookId = Number(body?.id);

    if (!bookId) {
      return NextResponse.json({ error: "Book id is required" }, { status: 400 });
    }

    const existing = await db.books.findUnique({ where: { id: bookId } });

    if (!existing) {
      return NextResponse.json({ error: "Book not found" }, { status: 404 });
    }
    if (existing.status === "B") {
      return NextResponse.json(
        { error: "This book is blocked by a site admin and cannot be restored." },
        { status: 403 }
      );
    }

    const maxRow = await db.books.aggregate({
      _max: { sort_order: true },
      where: {
        user_id: existing.user_id,
        series_id: existing.series_id,
        status: { in: ["A", "P"] },
      },
    });

    const nextSortOrder = (maxRow._max.sort_order ?? 0) + 1;

    const restoredBook = await db.books.update({
      where: { id: bookId },
      data: {
        status: "A",
        deleted_at: null,
        sort_order: nextSortOrder,
        updated_at: new Date(),
      },
    });

    return NextResponse.json(restoredBook);
  } catch (error: any) {
    console.error("Book Restore Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}