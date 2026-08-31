import { NextResponse } from "next/server";
import { getActiveUser, getDocumentAccess } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type Params = { params: Promise<{ id: string }> };

function serializeComment(comment: {
  id: string;
  text: string;
  createdAt: Date;
  user: {
    id: string;
    email: string;
    name: string;
    avatar: string | null;
  };
}) {
  return {
    id: comment.id,
    text: comment.text,
    createdAt: comment.createdAt.toISOString(),
    user: comment.user,
  };
}

export async function GET(request: Request, context: Params) {
  try {
    const { error, user } = await getActiveUser(request);
    if (error || !user) return error!;

    const { id } = await context.params;
    const { document, role } = await getDocumentAccess(id, user.id);

    if (!document || !role) {
      return NextResponse.json(
        { error: "Document not found or access denied" },
        { status: 404 },
      );
    }

    const comments = await prisma.comment.findMany({
      where: { documentId: id },
      include: {
        user: {
          select: { id: true, email: true, name: true, avatar: true },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    return NextResponse.json(comments.map(serializeComment));
  } catch (error) {
    console.error("GET /api/documents/[id]/comments", error);
    return NextResponse.json(
      { error: "Failed to fetch comments" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request, context: Params) {
  try {
    const { error, user } = await getActiveUser(request);
    if (error || !user) return error!;

    const { id } = await context.params;
    const { document, role } = await getDocumentAccess(id, user.id);

    if (!document || !role) {
      return NextResponse.json(
        { error: "Document not found or access denied" },
        { status: 404 },
      );
    }

    // Owners, editors, and viewers can all comment.
    const body = await request.json().catch(() => ({}));
    const text = typeof body.text === "string" ? body.text.trim() : "";

    if (!text) {
      return NextResponse.json(
        { error: "Comment text is required" },
        { status: 400 },
      );
    }

    if (text.length > 2000) {
      return NextResponse.json(
        { error: "Comment is too long (max 2000 characters)" },
        { status: 400 },
      );
    }

    const comment = await prisma.comment.create({
      data: {
        text,
        documentId: id,
        userId: user.id,
      },
      include: {
        user: {
          select: { id: true, email: true, name: true, avatar: true },
        },
      },
    });

    return NextResponse.json(serializeComment(comment), { status: 201 });
  } catch (error) {
    console.error("POST /api/documents/[id]/comments", error);
    return NextResponse.json(
      { error: "Failed to create comment" },
      { status: 500 },
    );
  }
}
