import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const account = await prisma.account.findUnique({
    where: { id },
    include: {
      owner: true,
      parentAccount: true,
      childAccounts: true,
      contacts: { orderBy: [{ isKeyPerson: 'desc' }, { createdAt: 'desc' }] },
      opportunities: { include: { owner: true }, orderBy: { updatedAt: 'desc' } },
      activities: { include: { owner: true, opportunity: true }, orderBy: { activityDate: 'desc' } },
      quotes: { include: { items: true, opportunity: true }, orderBy: { issueDate: 'desc' } },
    },
  });

  if (!account) {
    return NextResponse.json({ error: 'Account not found' }, { status: 404 });
  }
  return NextResponse.json(account);
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = await request.json();

  const updated = await prisma.account.update({
    where: { id },
    data: {
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(body.industry !== undefined ? { industry: body.industry } : {}),
      ...(body.rank !== undefined ? { rank: body.rank } : {}),
      ...(body.phone !== undefined ? { phone: body.phone } : {}),
      ...(body.address !== undefined ? { address: body.address } : {}),
      ...(body.description !== undefined ? { description: body.description } : {}),
      ...(body.ownerId !== undefined ? { ownerId: body.ownerId || null } : {}),
      ...(body.parentAccountId !== undefined
        ? { parentAccountId: body.parentAccountId || null }
        : {}),
    },
  });

  return NextResponse.json(updated);
}
