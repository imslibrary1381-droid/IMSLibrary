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
        const blockId = parseInt(String(item.id), 10);
        const nextOrder =
          item.sort_order !== undefined && !Number.isNaN(parseInt(String(item.sort_order), 10))
            ? parseInt(String(item.sort_order), 10)
            : index + 1;

        if (!blockId || Number.isNaN(blockId)) {
          throw new Error("Invalid content block id in sort items");
        }

        return db.contents.update({
          where: { id: blockId },
          data: {
            sort_order: nextOrder,
            updated_at: now,
          },
        });
      })
    );

    return NextResponse.json({ message: "Content block sort order updated successfully" });
  } catch (error: any) {
    console.error("Content Sort Order Update Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}