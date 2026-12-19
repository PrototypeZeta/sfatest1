import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { canDeleteRecords, getSessionUser } from '@/lib/auth';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = await request.json();

  let nextParentId: string | null | undefined = undefined;
  if (body.parentProjectId !== undefined) {
    nextParentId = body.parentProjectId || null;
    if (nextParentId === id) {
      return NextResponse.json({ error: '自分自身を親フォルダにはできません' }, { status: 400 });
    }
    // Walk ancestors to prevent cycles
    let cursor = nextParentId;
    const seen = new Set<string>([id]);
    while (cursor) {
      if (seen.has(cursor)) {
        return NextResponse.json({ error: '配下のサブフォルダを親には指定できません' }, { status: 400 });
      }
      seen.add(cursor);
      const anc = await prisma.project.findUnique({
        where: { id: cursor },
        select: { parentProjectId: true },
      });
      cursor = anc?.parentProjectId ?? null;
    }
  }

  const updated = await prisma.project.update({
    where: { id },
    data: {
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(nextParentId !== undefined ? { parentProjectId: nextParentId } : {}),
      ...(body.status !== undefined ? { status: body.status } : {}),
      ...(body.targetPeriod !== undefined ? { targetPeriod: body.targetPeriod || null } : {}),
      ...(body.description !== undefined ? { description: body.description || null } : {}),
      ...(body.ownerId !== undefined ? { ownerId: body.ownerId || null } : {}),
    },
    include: {
      account: { select: { id: true, code: true, name: true } },
      parentProject: { select: { id: true, code: true, name: true } },
      owner: { select: { id: true, name: true } },
    },
  });

  return NextResponse.json(updated);
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionUser();
  if (!session || !canDeleteRecords(session.role)) {
    return NextResponse.json({ error: '削除権限（ADMIN / MANAGER）がありません' }, { status: 403 });
  }
  const { id } = await context.params;
  await prisma.project.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
