import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  const accountId = request.nextUrl.searchParams.get('accountId')?.trim();

  const projects = await prisma.project.findMany({
    where: {
      ...(accountId ? { accountId } : {}),
    },
    include: {
      account: { select: { id: true, code: true, name: true } },
      parentProject: { select: { id: true, code: true, name: true } },
      owner: { select: { id: true, name: true } },
      opportunities: {
        select: {
          id: true,
          code: true,
          name: true,
          businessCategory: true,
          dealType: true,
          salesType: true,
          stage: true,
          probability: true,
          amount: true,
          closeDate: true,
        },
        orderBy: { updatedAt: 'desc' },
      },
    },
    orderBy: [{ createdAt: 'asc' }],
  });

  return NextResponse.json(projects);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  if (!body.name || !body.accountId) {
    return NextResponse.json({ error: 'フォルダ名と取引先は必須です' }, { status: 400 });
  }

  let parentProjectId: string | null = body.parentProjectId || null;
  if (parentProjectId) {
    const parent = await prisma.project.findUnique({
      where: { id: parentProjectId },
      select: { id: true, accountId: true },
    });
    if (!parent || parent.accountId !== body.accountId) {
      parentProjectId = null;
    }
  }

  const count = await prisma.project.count();
  const code = `FLD-${new Date().getFullYear()}-${String(count + 1).padStart(3, '0')}`;

  const project = await prisma.project.create({
    data: {
      code,
      name: String(body.name).trim(),
      accountId: body.accountId,
      parentProjectId,
      ownerId: body.ownerId || null,
      status: body.status || 'ACTIVE',
      targetPeriod: body.targetPeriod || null,
      description: body.description || null,
    },
    include: {
      account: { select: { id: true, code: true, name: true } },
      parentProject: { select: { id: true, code: true, name: true } },
      owner: { select: { id: true, name: true } },
      opportunities: true,
    },
  });

  return NextResponse.json(project, { status: 201 });
}
