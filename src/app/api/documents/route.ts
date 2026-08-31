import { NextResponse } from "next/server";
import { getActiveUser } from "@/lib/auth";
import { parseUploadedFile } from "@/lib/parse-file";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const { error, user } = await getActiveUser(request);
    if (error || !user) return error!;

    const [owned, shared] = await Promise.all([
      prisma.document.findMany({
        where: { ownerId: user.id },
        include: {
          owner: {
            select: { id: true, email: true, name: true, avatar: true },
          },
        },
        orderBy: { updatedAt: "desc" },
      }),
      prisma.documentShare.findMany({
        where: { userId: user.id },
        include: {
          document: {
            include: {
              owner: {
                select: { id: true, email: true, name: true, avatar: true },
              },
            },
          },
        },
        orderBy: { document: { updatedAt: "desc" } },
      }),
    ]);

    return NextResponse.json({
      owned: owned.map((doc) => ({
        id: doc.id,
        title: doc.title,
        updatedAt: doc.updatedAt.toISOString(),
        createdAt: doc.createdAt.toISOString(),
        owner: doc.owner,
        role: "owner" as const,
      })),
      shared: shared.map((s) => ({
        id: s.document.id,
        title: s.document.title,
        updatedAt: s.document.updatedAt.toISOString(),
        createdAt: s.document.createdAt.toISOString(),
        owner: s.document.owner,
        role: s.role as "viewer" | "editor",
        shareId: s.id,
        sharedAt: s.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error("GET /api/documents", error);
    return NextResponse.json(
      { error: "Failed to fetch documents" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const { error, user } = await getActiveUser(request);
    if (error || !user) return error!;

    const contentType = request.headers.get("content-type") ?? "";

    let title = "Untitled Document";
    let content = "";

    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      const file = form.get("file");
      if (!(file instanceof File)) {
        return NextResponse.json(
          { error: "file is required" },
          { status: 400 },
        );
      }
      try {
        const parsed = await parseUploadedFile(file);
        title = parsed.title;
        content = parsed.content;
      } catch (err) {
        return NextResponse.json(
          {
            error:
              err instanceof Error ? err.message : "Failed to parse file",
          },
          { status: 400 },
        );
      }
    } else {
      const body = await request.json().catch(() => ({}));
      if (typeof body.title === "string" && body.title.trim()) {
        title = body.title.trim();
      }
      if (typeof body.content === "string") {
        content = body.content;
      }
    }

    const document = await prisma.document.create({
      data: {
        title,
        content,
        ownerId: user.id,
      },
      include: {
        owner: {
          select: { id: true, email: true, name: true, avatar: true },
        },
      },
    });

    return NextResponse.json(
      {
        id: document.id,
        title: document.title,
        content: document.content,
        updatedAt: document.updatedAt.toISOString(),
        createdAt: document.createdAt.toISOString(),
        owner: document.owner,
        role: "owner",
        shares: [],
        canEdit: true,
        canShare: true,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("POST /api/documents", error);
    return NextResponse.json(
      { error: "Failed to create document" },
      { status: 500 },
    );
  }
}
