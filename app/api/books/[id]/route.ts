import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

// 1. GET FUNCTION (Fetch book details)
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json({ error: "Book ID parameter missing" }, { status: 400 });
    }

    const bookData = await db.books.findUnique({
      where: { id: parseInt(id) },
      include: {
        chapters: {
          orderBy: { sort_order: "asc" },
          include: {
            headings: {
              orderBy: { sort_order: "asc" },
              include: {
                contents: {
                  orderBy: { sort_order: "asc" },
                  include: {
                    pins: {
                      include: {
                        pin_categories: {
                          orderBy: { sort_order: "asc" },
                          include: {
                            category_sources: {
                              orderBy: { sort_order: "asc" },
                              include: {
                                source_citations: true
                              }
                            }
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    });

    if (!bookData) {
      return NextResponse.json({ error: "Book volume not found" }, { status: 404 });
    }

    return NextResponse.json(bookData);
  } catch (error: any) {
    console.error("Dynamic Book API Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// 2. PATCH FUNCTION (Updates is_published and publish_date)
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json({ error: "Book ID parameter missing" }, { status: 400 });
    }

    const body = await req.json();
    const { is_published } = body;

    if (is_published === undefined) {
      return NextResponse.json({ error: "is_published state is required" }, { status: 400 });
    }

    // Build the update object matching your exact schema fields
    const updateData: { is_published: boolean; publish_date?: Date | null } = {
      is_published: Boolean(is_published),
    };

    // If setting to true, set publish_date to current Date; if false, set to null
    if (is_published) {
      updateData.publish_date = new Date();
    } else {
      updateData.publish_date = null;
    }

    // Execute database update in PostgreSQL via Prisma
    const updatedBook = await db.books.update({
      where: { id: parseInt(id) },
      data: updateData,
    });

    return NextResponse.json(updatedBook);
  } catch (error: any) {
    console.error("Book PATCH API Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}