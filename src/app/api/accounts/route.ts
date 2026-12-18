import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get('q')?.trim();

  const accounts = await prisma.account.findMany({
    where: q
      ? {
          OR: [
            { name: { contains: q } },
            { nameEn: { contains: q } },
            { code: { contains: q } },
            { industry: { contains: q } },
          ],
        }
      : undefined,
    include: {
      owner: true,
      parentAccount: true,
      _count: { select: { contacts: true, opportunities: true, childAccounts: true } },
    },
    orderBy: { code: 'asc' },
  });

  return NextResponse.json(accounts);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const count = await prisma.account.count();
  const code = body.code?.trim() || `ACC-${1001 + count}`;

  const account = await prisma.account.create({
    data: {
      code,
      name: body.name,
      nameEn: body.nameEn || null,
      industry: body.industry || null,
      website: body.website || null,
      phone: body.phone || null,
      address: body.address || null,
      employeeCount: body.employeeCount ? Number(body.employeeCount) : null,
      annualRevenue: body.annualRevenue ? Number(body.annualRevenue) : null,
      rank: body.rank || 'B',
      monthlyVisitTarget:
        body.monthlyVisitTarget !== undefined && body.monthlyVisitTarget !== ''
          ? Number(body.monthlyVisitTarget)
          : null,
      description: body.description || null,
      parentAccountId: body.parentAccountId || null,
      ownerId: body.ownerId || null,
    },
    include: { owner: true, parentAccount: true },
  });

  return NextResponse.json(account, { status: 201 });
}
