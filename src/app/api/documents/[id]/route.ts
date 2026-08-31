import { NextResponse } from "next/server";
import {
  canEdit,
  canShare,
  getActiveUser,
  getDocumentAccess,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { ShareRole } from "@/lib/types";

function serializeDocument(
  document: NonNullable<
    Awaited<ReturnType<typeof getDocumentAccess>>["document"]
  >,
  role: NonNullable<Awaited<ReturnType<typeof getDocumentAccess>>["role"]>,
) {
  return {
    id: document.id,
    title: document.title,
    content: document.content,
    updatedAt: document.updatedAt.toISOString(),
    createdAt: document.createdAt.toISOString(),
    owner: document.owner,
    role,
    shares: document.shares.map((s) => ({
      id: s.id,
      role: s.role as ShareRole,
      user: s.user,
    })),
    canEdit: canEdit(role),
    canShare: canShare(role),
  };
}

type Params = { params: Promise<{ id: string }> };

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

    return NextResponse.json(serializeDocument(document, role));
  } catch (error) {
    console.error("GET /api/documents/[id]", error);
    return NextResponse.json(
      { error: "Failed to fetch document" },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request, context: Params) {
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

    if (!canEdit(role)) {
      return NextResponse.json(
        { error: "Viewer permission: cannot edit this document" },
        { status: 403 },
      );
    }

    const body = await request.json().catch(() => ({}));
    const data: { title?: string; content?: string } = {};

    if (typeof body.title === "string") {
      const title = body.title.trim() || "Untitled Document";
      data.title = title;
    }
    if (typeof body.content === "string") {
      data.content = body.content;
    }

    if (!data.title && data.content === undefined) {
      return NextResponse.json(
        { error: "Nothing to update" },
        { status: 400 },
      );
    }

    const updated = await prisma.document.update({
      where: { id },
      data,
      include: {
        owner: {
          select: { id: true, email: true, name: true, avatar: true },
        },
        shares: {
          include: {
            user: {
              select: { id: true, email: true, name: true, avatar: true },
            },
          },
          orderBy: { createdAt: "asc" },
        },
      },
    });

    return NextResponse.json(serializeDocument(updated, role));
  } catch (error) {
    console.error("PATCH /api/documents/[id]", error);
    return NextResponse.json(
      { error: "Failed to update document" },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request, context: Params) {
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

    if (role !== "owner") {
      return NextResponse.json(
        { error: "Only the owner can delete this document" },
        { status: 403 },
      );
    }

    await prisma.document.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/documents/[id]", error);
    return NextResponse.json(
      { error: "Failed to delete document" },
      { status: 500 },
    );
  }
}
