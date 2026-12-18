import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getStageMeta } from '@/lib/constants';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const opportunity = await prisma.opportunity.findUnique({
    where: { id },
    include: {
      account: { include: { contacts: true } },
      owner: true,
      activities: { include: { owner: true }, orderBy: { activityDate: 'desc' } },
      quotes: { include: { items: true }, orderBy: { issueDate: 'desc' } },
    },
  });

  if (!opportunity) {
    return NextResponse.json({ error: 'Opportunity not found' }, { status: 404 });
  }
  return NextResponse.json(opportunity);
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = await request.json();

  let probability = body.probability !== undefined ? Number(body.probability) : undefined;
  if (body.stage && probability === undefined) {
    probability = getStageMeta(body.stage).probability;
  }

  const updated = await prisma.opportunity.update({
    where: { id },
    data: {
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(body.stage !== undefined ? { stage: body.stage } : {}),
      ...(probability !== undefined ? { probability } : {}),
      ...(body.amount !== undefined ? { amount: Number(body.amount) } : {}),
      ...(body.rank !== undefined ? { rank: body.rank } : {}),
      ...(body.competitor !== undefined ? { competitor: body.competitor } : {}),
      ...(body.nextStep !== undefined ? { nextStep: body.nextStep } : {}),
      ...(body.closeDate !== undefined
        ? { closeDate: body.closeDate ? new Date(body.closeDate) : null }
        : {}),
      ...(body.description !== undefined ? { description: body.description } : {}),
    },
    include: { account: true, owner: true },
  });

  return NextResponse.json(updated);
}
