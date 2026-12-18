import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const quotes = await prisma.quote.findMany({
    include: {
      account: true,
      opportunity: true,
      items: { include: { product: true } },
    },
    orderBy: { issueDate: 'desc' },
  });
  return NextResponse.json(quotes);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const count = await prisma.quote.count();
  const quoteNumber = `QT-${new Date().getFullYear()}-${String(count + 1).padStart(3, '0')}`;

  const rawItems: Array<{
    productId?: string;
    productName: string;
    quantity: number;
    unitPrice: number;
    targetPrice?: number;
  }> = Array.isArray(body.items) ? body.items : [];

  const items = rawItems.map((item) => {
    const qty = Number(item.quantity) || 1;
    const price = Number(item.unitPrice) || 0;
    return {
      productId: item.productId || null,
      productName: item.productName || '製品',
      quantity: qty,
      unitPrice: price,
      targetPrice: item.targetPrice ? Number(item.targetPrice) : null,
      subtotal: qty * price,
    };
  });

  const totalAmount = items.reduce((sum, i) => sum + i.subtotal, 0);

  const quote = await prisma.quote.create({
    data: {
      quoteNumber,
      title: body.title,
      status: body.status || 'DRAFT',
      issueDate: body.issueDate ? new Date(body.issueDate) : new Date(),
      validUntil: body.validUntil ? new Date(body.validUntil) : null,
      totalAmount,
      currency: body.currency || 'JPY',
      notes: body.notes || null,
      accountId: body.accountId,
      opportunityId: body.opportunityId || null,
      items: { create: items },
    },
    include: { account: true, opportunity: true, items: true },
  });

  return NextResponse.json(quote, { status: 201 });
}
