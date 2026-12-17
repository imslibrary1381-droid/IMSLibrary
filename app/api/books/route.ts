import { NextResponse } from "next/server";
import { db } from "@/lib/db";

type BookFeedItem = {
  id: number | string;
  title: string;
  author_name: string | null;
  created_at: Date | string | null;
  is_published: boolean | null;
  user_id: number | string | null;
  users: {
    username_handle: string | null;
    username: string | null;
  } | null;
};

export async function GET() {
  try {
    // 🎯 Public Feed: Fetch all books that aren't soft-deleted
    const allBooks: BookFeedItem[] = await db.books.findMany({
      where: {
        deleted_at: null,
        is_published: true,
      },
      select: {
        id: true,
        title: true,
        author_name: true,
        created_at: true,
        is_published: true,
        user_id: true,
        users: {
          select: {
            username_handle: true,
            username: true,
          },
        },
      },
      orderBy: { id: "desc" },
    });

    const backgroundColors = ["bg-orange-100", "bg-emerald-100", "bg-purple-100", "bg-blue-100"];

    // Format the database records safely for the public cards UI
    const formattedBooks = allBooks.map((book, index) => {
      // Extract the year string safely from the timestamp to power the timeline sidebar
      const bookYear = book.created_at
        ? new Date(book.created_at).getFullYear().toString()
        : "2026";

      return {
        id: book.id,
        title: book.title,
        author: book.author_name || book.users?.username || "Anonymous Writer",
        // 🎯 Include username_handle here
        username_handle: book.users?.username_handle || "",
        year: bookYear,
        rating: (4.5 + (index % 5) * 0.1).toFixed(1),
        color: backgroundColors[index % backgroundColors.length],
      };
    });

    return NextResponse.json(formattedBooks);
  } catch (error: unknown) {
    console.error("Public Shelf Catalog Engine Error:", error);
    const errorMessage =
      error instanceof Error
        ? error.message
        : typeof error === "string"
        ? error
        : "Failed to load catalog";
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}