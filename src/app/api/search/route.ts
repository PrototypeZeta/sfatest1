import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get('q')?.trim() ?? '';
  if (!q) {
    return NextResponse.json({ accounts: [], opportunities: [], contacts: [], leads: [] });
  }

  const [accounts, opportunities, contacts, leads] = await Promise.all([
    prisma.account.findMany({
      where: {
        OR: [
          { name: { contains: q } },
          { code: { contains: q } },
          { industry: { contains: q } },
        ],
      },
      take: 5,
    }),
    prisma.opportunity.findMany({
      where: {
        OR: [{ name: { contains: q } }, { code: { contains: q } }],
      },
      include: { account: true },
      take: 5,
    }),
    prisma.contact.findMany({
      where: {
        OR: [
          { lastName: { contains: q } },
          { firstName: { contains: q } },
          { email: { contains: q } },
        ],
      },
      include: { account: true },
      take: 5,
    }),
    prisma.lead.findMany({
      where: {
        OR: [
          { company: { contains: q } },
          { lastName: { contains: q } },
          { firstName: { contains: q } },
        ],
      },
      take: 5,
    }),
  ]);

  return NextResponse.json({ accounts, opportunities, contacts, leads });
}
