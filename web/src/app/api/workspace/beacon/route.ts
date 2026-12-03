import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { sanitizeWorkspace } from "@/lib/workspace";
import { prisma } from "@/lib/db";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });
  try {
    const payload = await request.json();
    const clean = sanitizeWorkspace(payload?.d);
    await prisma.workspace.upsert({
      where: { userId: user.id },
      create: { userId: user.id, data: clean as unknown as object },
      update: { data: clean as unknown as object, version: { increment: 1 } }
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
