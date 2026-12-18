import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get('q')?.trim();
  const contacts = await prisma.contact.findMany({
    where: q
      ? {
          OR: [
            { lastName: { contains: q } },
            { firstName: { contains: q } },
            { email: { contains: q } },
            { department: { contains: q } },
          ],
        }
      : undefined,
    include: { account: true },
    orderBy: [{ isKeyPerson: 'desc' }, { createdAt: 'desc' }],
  });
  return NextResponse.json(contacts);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const contact = await prisma.contact.create({
    data: {
      lastName: body.lastName,
      firstName: body.firstName || '',
      department: body.department || null,
      title: body.title || null,
      email: body.email || null,
      phone: body.phone || null,
      mobile: body.mobile || null,
      isKeyPerson: Boolean(body.isKeyPerson),
      notes: body.notes || null,
      accountId: body.accountId,
    },
    include: { account: true },
  });
  return NextResponse.json(contact, { status: 201 });
}
