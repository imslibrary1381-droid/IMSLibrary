import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId") || searchParams.get("userid");
    const isDeletedView = searchParams.get("deleted") === "true";

    if (!userId) {
      return NextResponse.json({ debugError: "Missing userId in query string" }, { status: 400 });
    }

    const parsedUserId = parseInt(userId);
    if (Number.isNaN(parsedUserId)) {
      return NextResponse.json({ error: "Invalid userId" }, { status: 400 });
    }

    const seriesList = await db.series.findMany({
      where: {
        user_id: parsedUserId,
        status: isDeletedView ? "D" : { in: ["A", "P"] },
      },
      orderBy: isDeletedView
        ? [{ deleted_at: "desc" }, { id: "desc" }]
        : [{ id: "asc" }],
    });

    return NextResponse.json(seriesList);
  } catch (error: any) {
    console.error("Series Fetch Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const userId = parseInt(body.userId ?? body.user_id);
    const trimmedTitle = typeof body.title === "string" ? body.title.trim() : "";
    const trimmedDescription =
      typeof body.description === "string" && body.description.trim()
        ? body.description.trim()
        : null;
    const nextStatus = body.status === "P" ? "P" : "A";

    if (!userId || Number.isNaN(userId)) {
      return NextResponse.json({ error: "User id is required" }, { status: 400 });
    }
    if (!trimmedTitle) {
      return NextResponse.json({ error: "Series title is required" }, { status: 400 });
    }

    const newSeries = await db.series.create({
      data: {
        user_id: userId,
        title: trimmedTitle,
        description: trimmedDescription,
        status: nextStatus,
      },
    });

    return NextResponse.json(newSeries, { status: 201 });
  } catch (error: any) {
    console.error("Series Create Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const { id, title, description, status } = body;

    if (!id) {
      return NextResponse.json({ error: "Series id is required" }, { status: 400 });
    }
    if (!title || !String(title).trim()) {
      return NextResponse.json({ error: "Series title cannot be empty" }, { status: 400 });
    }

    const seriesId = parseInt(id);
    const existing = await db.series.findUnique({
      where: { id: seriesId },
      select: { status: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "Series not found" }, { status: 404 });
    }

    if (existing.status === "B") {
      return NextResponse.json({ error: "Blocked series cannot be modified" }, { status: 403 });
    }

    const nextStatus = status === "A" || status === "P" ? status : undefined;
    const nextDescription =
      description !== undefined
        ? typeof description === "string" && description.trim()
          ? description.trim()
          : null
        : undefined;

    const updatedSeries = await db.series.update({
      where: { id: seriesId },
      data: {
        title: String(title).trim(),
        ...(nextDescription !== undefined ? { description: nextDescription } : {}),
        ...(nextStatus ? { status: nextStatus } : {}),
        updated_at: new Date(),
      },
    });

    return NextResponse.json(updatedSeries);
  } catch (error: any) {
    console.error("Series Update Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Series id is required" }, { status: 400 });
    }

    const seriesId = parseInt(id);
    const existing = await db.series.findUnique({
      where: { id: seriesId },
      select: { status: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "Series not found" }, { status: 404 });
    }

    if (existing.status === "B") {
      return NextResponse.json({ error: "Blocked series cannot be deleted" }, { status: 403 });
    }

    const now = new Date();
    const softDeleted = await db.series.update({
      where: { id: seriesId },
      data: {
        status: "D",
        deleted_at: now,
        updated_at: now,
      },
    });

    return NextResponse.json({ message: "Series moved to deleted items", series: softDeleted });
  } catch (error: any) {
    console.error("Series Delete Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const seriesId = body.id ? parseInt(body.id) : NaN;

    if (!seriesId) {
      return NextResponse.json({ error: "Series id is required" }, { status: 400 });
    }

    const existing = await db.series.findUnique({
      where: { id: seriesId },
      select: { id: true, status: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "Series not found" }, { status: 404 });
    }

    if (existing.status === "B") {
      return NextResponse.json({ error: "Blocked series cannot be restored" }, { status: 403 });
    }

    const restored = await db.series.update({
      where: { id: seriesId },
      data: {
        status: "A",
        deleted_at: null,
        updated_at: new Date(),
      },
    });

    return NextResponse.json(restored);
  } catch (error: any) {
    console.error("Series Restore Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}