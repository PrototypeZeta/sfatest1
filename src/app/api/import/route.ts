import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';

export async function POST(request: NextRequest) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: 'ログインが必要です' }, { status: 401 });
  }

  const body = await request.json();
  const target: 'accounts' | 'leads' | 'products' = body.target;
  const rows: Array<Record<string, string>> = Array.isArray(body.rows) ? body.rows : [];

  if (!target || rows.length === 0) {
    return NextResponse.json({ error: 'インポート対象データがありません' }, { status: 400 });
  }

  let createdCount = 0;
  let skippedCount = 0;

  if (target === 'accounts') {
    let baseCount = await prisma.account.count();
    for (const r of rows) {
      const name = (r.name || '').trim();
      if (!name) {
        skippedCount++;
        continue;
      }
      baseCount++;
      const code = (r.code || '').trim() || `ACC-${1000 + baseCount}`;
      try {
        await prisma.account.create({
          data: {
            code,
            name,
            nameEn: (r.nameEn || '').trim() || null,
            industry: (r.industry || '').trim() || null,
            phone: (r.phone || '').trim() || null,
            address: (r.address || '').trim() || null,
            rank: ['S', 'A', 'B', 'C'].includes((r.rank || '').toUpperCase())
              ? (r.rank || '').toUpperCase()
              : 'B',
            ownerId: session.id,
          },
        });
        createdCount++;
      } catch {
        skippedCount++;
      }
    }
  } else if (target === 'leads') {
    for (const r of rows) {
      const company = (r.company || '').trim();
      const lastName = (r.lastName || '').trim();
      if (!company || !lastName) {
        skippedCount++;
        continue;
      }
      try {
        await prisma.lead.create({
          data: {
            company,
            lastName,
            firstName: (r.firstName || '').trim(),
            title: (r.title || '').trim() || null,
            email: (r.email || '').trim() || null,
            phone: (r.phone || '').trim() || null,
            industry: (r.industry || '').trim() || null,
            estimatedAmount: r.estimatedAmount ? Number(r.estimatedAmount) || null : null,
            source: 'WEB',
            status: 'NEW',
            rating: 'WARM',
            ownerId: session.id,
          },
        });
        createdCount++;
      } catch {
        skippedCount++;
      }
    }
  } else if (target === 'products') {
    let baseCount = await prisma.product.count();
    for (const r of rows) {
      const name = (r.name || '').trim();
      if (!name) {
        skippedCount++;
        continue;
      }
      baseCount++;
      const code = (r.code || '').trim() || `PRD-${100 + baseCount * 10}`;
      try {
        await prisma.product.create({
          data: {
            code,
            name,
            category: (r.category || '').trim() || '一般製品',
            series: (r.series || '').trim() || null,
            unitPrice: r.unitPrice ? Number(r.unitPrice) || 0 : 0,
            unit: (r.unit || '').trim() || '式',
            specSummary: (r.specSummary || '').trim() || null,
          },
        });
        createdCount++;
      } catch {
        skippedCount++;
      }
    }
  }

  return NextResponse.json({ createdCount, skippedCount });
}
