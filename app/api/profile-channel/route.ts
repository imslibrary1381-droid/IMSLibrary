import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const handle = searchParams.get("handle");

    if (!handle) {
      return NextResponse.json({ error: "Handle query parameter is required" }, { status: 400 });
    }

    // 🎯 FIX: Explicitly decode handle (%40muhammadhassan1 -> @muhammadhassan1)
    let decodedHandle = decodeURIComponent(handle);

    // 🎯 FIX: If the handle doesn't have an "@" prefix from the route parameter, add it manually
    if (!decodedHandle.startsWith("@")) {
      decodedHandle = "@" + decodedHandle;
    }

    // Run the lookup query now
    const channelOwner = await db.users.findUnique({
      where: {
        username_handle: decodedHandle
      },
      select: {
        id: true,
        username: true,
        username_handle: true,
        email: true,
        _count: {
          select: { books: true }
        }
      }
    });

    // If Prisma returns nothing, return 404
    if (!channelOwner) {
      return NextResponse.json({ error: `Profile not found for handle: ${decodedHandle}` }, { status: 404 });
    }

    return NextResponse.json(channelOwner);
  } catch (error: any) {
    console.error("CHANNEL DETAILS FETCH ROUTER ERROR:", error);
    return NextResponse.json({ error: "Internal Database Server Error" }, { status: 500 });
  }
}