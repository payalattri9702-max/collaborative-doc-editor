import { NextResponse } from "next/server";
import { canShare, getActiveUser, getDocumentAccess } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { ShareRole } from "@/lib/types";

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

    return NextResponse.json({
      owner: document.owner,
      shares: document.shares.map((s) => ({
        id: s.id,
        role: s.role as ShareRole,
        user: s.user,
      })),
      canShare: canShare(role),
    });
  } catch (error) {
    console.error("GET /api/documents/[id]/share", error);
    return NextResponse.json(
      { error: "Failed to fetch shares" },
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

    if (!canShare(role)) {
      return NextResponse.json(
        { error: "Only the owner can grant access" },
        { status: 403 },
      );
    }

    const body = await request.json().catch(() => ({}));
    const targetUserId =
      typeof body.userId === "string" ? body.userId : null;
    const shareRole =
      body.role === "viewer" || body.role === "editor" ? body.role : null;

    if (!targetUserId || !shareRole) {
      return NextResponse.json(
        { error: "userId and role (viewer|editor) are required" },
        { status: 400 },
      );
    }

    if (targetUserId === document.ownerId) {
      return NextResponse.json(
        { error: "Owner already has full access" },
        { status: 400 },
      );
    }

    const targetUser = await prisma.user.findUnique({
      where: { id: targetUserId },
    });
    if (!targetUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const existing = document.shares.find((s) => s.userId === targetUserId);
    if (existing) {
      return NextResponse.json(
        { error: "User already has access" },
        { status: 409 },
      );
    }

    const share = await prisma.documentShare.create({
      data: {
        documentId: id,
        userId: targetUserId,
        role: shareRole,
      },
      include: {
        user: {
          select: { id: true, email: true, name: true, avatar: true },
        },
      },
    });

    return NextResponse.json(
      {
        id: share.id,
        role: share.role as ShareRole,
        user: share.user,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("POST /api/documents/[id]/share", error);
    return NextResponse.json(
      { error: "Failed to grant access" },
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

    if (!canShare(role)) {
      return NextResponse.json(
        { error: "Only the owner can revoke access" },
        { status: 403 },
      );
    }

    const { searchParams } = new URL(request.url);
    const shareId = searchParams.get("shareId");
    const targetUserId = searchParams.get("userId");

    if (!shareId && !targetUserId) {
      return NextResponse.json(
        { error: "shareId or userId query param is required" },
        { status: 400 },
      );
    }

    const share = document.shares.find(
      (s) =>
        (shareId && s.id === shareId) ||
        (targetUserId && s.userId === targetUserId),
    );

    if (!share) {
      return NextResponse.json({ error: "Share not found" }, { status: 404 });
    }

    await prisma.documentShare.delete({ where: { id: share.id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/documents/[id]/share", error);
    return NextResponse.json(
      { error: "Failed to revoke access" },
      { status: 500 },
    );
  }
}
