import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const products = await prisma.product.findMany({
    orderBy: { code: 'asc' },
  });
  return NextResponse.json(products);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const count = await prisma.product.count();
  const code = body.code?.trim() || `PRD-${100 + count * 10 + 10}`;
  const product = await prisma.product.create({
    data: {
      code,
      name: body.name,
      category: body.category || '一般製品',
      series: body.series || null,
      unitPrice: body.unitPrice ? Number(body.unitPrice) : 0,
      currency: body.currency || 'JPY',
      unit: body.unit || '式',
      specSummary: body.specSummary || null,
    },
  });
  return NextResponse.json(product, { status: 201 });
}
