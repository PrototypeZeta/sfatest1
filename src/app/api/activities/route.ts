import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  const type = request.nextUrl.searchParams.get('type');
  const q = request.nextUrl.searchParams.get('q')?.trim();

  const activities = await prisma.activity.findMany({
    where: {
      ...(type && type !== 'ALL' ? { type } : {}),
      ...(q
        ? {
            OR: [
              { subject: { contains: q } },
              { description: { contains: q } },
              { attendees: { contains: q } },
            ],
          }
        : {}),
    },
    include: {
      account: true,
      opportunity: true,
      owner: true,
      attachments: {
        include: { uploadedBy: { select: { id: true, name: true } } },
        orderBy: { createdAt: 'desc' },
      },
    },
    orderBy: { activityDate: 'desc' },
  });

  return NextResponse.json(activities);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const activity = await prisma.activity.create({
    data: {
      type: body.type || 'VISIT',
      subject: body.subject,
      description: body.description || null,
      activityDate: body.activityDate ? new Date(body.activityDate) : new Date(),
      nextActionDate: body.nextActionDate ? new Date(body.nextActionDate) : null,
      attendees: body.attendees || null,
      companions: body.companions || null,
      status: body.status || 'COMPLETED',
      accountId: body.accountId || null,
      opportunityId: body.opportunityId || null,
      ownerId: body.ownerId || null,
    },
    include: { account: true, opportunity: true, owner: true },
  });

  return NextResponse.json(activity, { status: 201 });
}
