import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const handle = searchParams.get("handle");

    if (!handle) {
      return NextResponse.json({ error: "User handle is required" }, { status: 400 });
    }

    // 1. Find the target user by their decoded unique handle
    const decodedHandle = decodeURIComponent(handle);
    const targetUser = await db.users.findUnique({
      where: { username_handle: decodedHandle },
    });

    if (!targetUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // 2. Fetch all books belonging strictly to this user
    const userBooks = await db.books.findMany({
      where: {
        user_id: targetUser.id, // Maps to your schema relation field
      },
      orderBy: {
        id: "desc",
      },
    });

    return NextResponse.json(userBooks);
  } catch (error: any) {
    console.error("USER CHANNEL BOOKS FETCH ERROR:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}