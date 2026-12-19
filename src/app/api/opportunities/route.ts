import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getStageMeta } from '@/lib/constants';

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get('q')?.trim();
  const stage = request.nextUrl.searchParams.get('stage');
  const businessCategory = request.nextUrl.searchParams.get('businessCategory');
  const dealType = request.nextUrl.searchParams.get('dealType');
  const salesType = request.nextUrl.searchParams.get('salesType');
  const projectId = request.nextUrl.searchParams.get('projectId');

  const opportunities = await prisma.opportunity.findMany({
    where: {
      ...(stage && stage !== 'ALL' ? { stage } : {}),
      ...(businessCategory && businessCategory !== 'ALL' ? { businessCategory } : {}),
      ...(dealType && dealType !== 'ALL' ? { dealType } : {}),
      ...(salesType && salesType !== 'ALL' ? { salesType } : {}),
      ...(projectId && projectId !== 'ALL' ? { projectId } : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: q } },
              { code: { contains: q } },
              { account: { name: { contains: q } } },
              { project: { name: { contains: q } } },
              { project: { parentProject: { name: { contains: q } } } },
            ],
          }
        : {}),
    },
    include: {
      account: true,
      project: {
        select: {
          id: true,
          code: true,
          name: true,
          status: true,
          targetPeriod: true,
          parentProjectId: true,
        },
      },
      owner: true,
      _count: { select: { activities: true, quotes: true, attachments: true } },
    },
    orderBy: { updatedAt: 'desc' },
  });

  return NextResponse.json(opportunities);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const count = await prisma.opportunity.count();
  const code = `OPP-${new Date().getFullYear()}-${String(count + 1).padStart(3, '0')}`;
  const stage = body.stage || 'QUALIFICATION';
  const stageMeta = getStageMeta(stage);

  const opportunity = await prisma.opportunity.create({
    data: {
      code,
      name: body.name,
      accountId: body.accountId,
      projectId: body.projectId || null,
      ownerId: body.ownerId || null,
      businessCategory: body.businessCategory || 'PRODUCT_SALES',
      dealType: body.dealType || 'SPOT',
      salesType: body.salesType || 'NEW_BUSINESS',
      stage,
      probability:
        body.probability !== undefined && body.probability !== ''
          ? Number(body.probability)
          : stageMeta.probability,
      amount: body.amount ? Number(body.amount) : 0,
      currency: body.currency || 'JPY',
      closeDate: body.closeDate ? new Date(body.closeDate) : null,
      rank: body.rank || 'B',
      monthlyVisitTarget:
        body.monthlyVisitTarget !== undefined && body.monthlyVisitTarget !== ''
          ? Number(body.monthlyVisitTarget)
          : null,
      massProdStartMonth: body.massProdStartMonth || null,
      annualVolume:
        body.annualVolume !== undefined && body.annualVolume !== ''
          ? Number(body.annualVolume)
          : null,
      competitor: body.competitor || null,
      nextStep: body.nextStep || null,
      nextActionDate: body.nextActionDate ? new Date(body.nextActionDate) : null,
      description: body.description || null,
    },
    include: { account: true, owner: true },
  });

  return NextResponse.json(opportunity, { status: 201 });
}
