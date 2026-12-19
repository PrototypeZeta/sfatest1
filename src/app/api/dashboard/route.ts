import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { BUSINESS_CATEGORIES, OPPORTUNITY_STAGES, SALES_TYPES } from '@/lib/constants';

export async function GET() {
  const [opportunities, leads, accountsCount, activities, users] = await Promise.all([
    prisma.opportunity.findMany({
      include: { account: true, owner: true },
      orderBy: { updatedAt: 'desc' },
    }),
    prisma.lead.findMany({ orderBy: { createdAt: 'desc' } }),
    prisma.account.count(),
    prisma.activity.findMany({
      include: { account: true, opportunity: true, owner: true },
      orderBy: { activityDate: 'desc' },
      take: 8,
    }),
    prisma.user.findMany({
      include: {
        _count: { select: { activities: true, opportunities: true } },
      },
      orderBy: { code: 'asc' },
    }),
  ]);

  const openOpps = opportunities.filter(
    (o) => o.stage !== 'CLOSED_WON' && o.stage !== 'CLOSED_LOST'
  );
  const wonOpps = opportunities.filter((o) => o.stage === 'CLOSED_WON');

  const openPipelineAmount = openOpps.reduce((sum, o) => sum + o.amount, 0);
  const weightedPipelineAmount = openOpps.reduce(
    (sum, o) => sum + (o.amount * o.probability) / 100,
    0
  );
  const wonAmount = wonOpps.reduce((sum, o) => sum + o.amount, 0);

  const stageSummary = OPPORTUNITY_STAGES.map((st) => {
    const items = opportunities.filter((o) => o.stage === st.key);
    return {
      key: st.key,
      label: st.label,
      color: st.color,
      count: items.length,
      amount: items.reduce((sum, o) => sum + o.amount, 0),
    };
  });

  const categorySummary = BUSINESS_CATEGORIES.map((cat) => {
    const openItems = openOpps.filter((o) => o.businessCategory === cat.key);
    const wonItems = wonOpps.filter((o) => o.businessCategory === cat.key);
    return {
      key: cat.key,
      label: cat.label,
      shortLabel: cat.shortLabel,
      color: cat.color,
      count: openItems.length,
      openAmount: openItems.reduce((sum, o) => sum + o.amount, 0),
      wonAmount: wonItems.reduce((sum, o) => sum + o.amount, 0),
    };
  });

  const salesTypeSummary = SALES_TYPES.map((st) => {
    const openItems = openOpps.filter((o) => o.salesType === st.key);
    const wonItems = wonOpps.filter((o) => o.salesType === st.key);
    return {
      key: st.key,
      label: st.label,
      color: st.color,
      count: openItems.length,
      openAmount: openItems.reduce((sum, o) => sum + o.amount, 0),
      wonAmount: wonItems.reduce((sum, o) => sum + o.amount, 0),
    };
  });

  const repSummary = users.map((u) => {
    const repOpps = opportunities.filter((o) => o.ownerId === u.id);
    const repOpenAmount = repOpps
      .filter((o) => o.stage !== 'CLOSED_WON' && o.stage !== 'CLOSED_LOST')
      .reduce((s, o) => s + o.amount, 0);
    const repWonAmount = repOpps
      .filter((o) => o.stage === 'CLOSED_WON')
      .reduce((s, o) => s + o.amount, 0);
    return {
      id: u.id,
      name: u.name,
      department: u.department,
      activityCount: u._count.activities,
      opportunityCount: u._count.opportunities,
      openAmount: repOpenAmount,
      wonAmount: repWonAmount,
    };
  });

  return NextResponse.json({
    kpi: {
      openPipelineAmount,
      weightedPipelineAmount,
      wonAmount,
      openOpportunityCount: openOpps.length,
      activeLeadCount: leads.filter((l) => l.status !== 'CONVERTED' && l.status !== 'UNQUALIFIED')
        .length,
      accountsCount,
    },
    stageSummary,
    categorySummary,
    salesTypeSummary,
    repSummary,
    recentActivities: activities,
    topOpportunities: openOpps.sort((a, b) => b.amount - a.amount).slice(0, 5),
  });
}
