import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  canEdit,
  canShare,
  resolveDocumentRole,
  type DocumentAccessSnapshot,
} from "@/lib/permissions";
import type { AccessRole } from "@/lib/types";

export const USER_ID_HEADER = "x-user-id";

export { canEdit, canShare, resolveDocumentRole };
export type { DocumentAccessSnapshot };

export async function getActiveUser(request: Request) {
  const userId = request.headers.get(USER_ID_HEADER);
  if (!userId) {
    return {
      error: NextResponse.json(
        { error: "Missing x-user-id header" },
        { status: 401 },
      ),
      user: null,
    };
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    return {
      error: NextResponse.json({ error: "User not found" }, { status: 401 }),
      user: null,
    };
  }

  return { error: null, user };
}

export async function getDocumentAccess(documentId: string, userId: string) {
  const document = await prisma.document.findUnique({
    where: { id: documentId },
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

  if (!document) {
    return { document: null, role: null as AccessRole | null };
  }

  const role = resolveDocumentRole(
    {
      ownerId: document.ownerId,
      shares: document.shares.map((s) => ({
        userId: s.userId,
        role: s.role,
      })),
    },
    userId,
  );

  if (!role) {
    return { document: null, role: null as AccessRole | null };
  }

  return { document, role };
}
