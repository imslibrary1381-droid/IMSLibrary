import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const items = Array.isArray(body?.items) ? body.items : [];

    if (items.length === 0) {
      return NextResponse.json({ error: "No items provided to reorder" }, { status: 400 });
    }

    const now = new Date();

    await db.$transaction(
      items.map((item: { id: number | string; sort_order: number | string }, index: number) => {
        const chapterId = parseInt(String(item.id), 10);
        const nextOrder =
          item.sort_order !== undefined && !Number.isNaN(parseInt(String(item.sort_order), 10))
            ? parseInt(String(item.sort_order), 10)
            : index + 1;

        if (!chapterId || Number.isNaN(chapterId)) {
          throw new Error("Invalid chapter id in sort items");
        }

        return db.chapters.update({
          where: { id: chapterId },
          data: {
            sort_order: nextOrder,
            updated_at: now,
          },
        });
      })
    );

    return NextResponse.json({ message: "Chapter sort order updated successfully" });
  } catch (error: any) {
    console.error("Chapter Sort Order Update Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}