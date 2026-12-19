'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  Plus,
  LayoutGrid,
  List,
  Search,
  Download,
  Building2,
  Calendar,
  Paperclip,
  Target,
  FolderKanban,
} from 'lucide-react';
import { Modal } from '@/components/Modal';
import {
  OPPORTUNITY_STAGES,
  BUSINESS_CATEGORIES,
  DEAL_TYPES,
  SALES_TYPES,
  formatCurrency,
  formatDate,
  getBusinessCategoryMeta,
  getDealTypeMeta,
  getProjectStatusMeta,
  getSalesTypeMeta,
  getStageMeta,
} from '@/lib/constants';

interface Opportunity {
  id: string;
  code: string;
  name: string;
  projectId?: string | null;
  project?: { id: string; code: string; name: string; status: string; targetPeriod?: string | null } | null;
  businessCategory: string;
  dealType: string;
  salesType: string;
  stage: string;
  probability: number;
  amount: number;
  closeDate?: string | null;
  rank: string;
  monthlyVisitTarget?: number | null;
  massProdStartMonth?: string | null;
  annualVolume?: number | null;
  competitor?: string | null;
  nextStep?: string | null;
  account: { id: string; name: string };
  owner?: { id: string; name: string } | null;
  _count?: { activities: number; quotes: number; attachments: number };
}

interface OptionItem {
  id: string;
  name: string;
}

interface ProjectOption {
  id: string;
  code: string;
  name: string;
  status: string;
  targetPeriod?: string | null;
  accountId: string;
  account: { id: string; name: string };
}

export default function OpportunitiesPage() {
  const [opps, setOpps] = useState<Opportunity[]>([]);
  const [accounts, setAccounts] = useState<OptionItem[]>([]);
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [users, setUsers] = useState<OptionItem[]>([]);
  const [viewMode, setViewMode] = useState<'kanban' | 'projects' | 'list'>('kanban');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [dealTypeFilter, setDealTypeFilter] = useState('ALL');
  const [salesTypeFilter, setSalesTypeFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: '',
    accountId: '',
    projectId: '',
    ownerId: '',
    businessCategory: 'PRODUCT_SALES',
    dealType: 'SPOT',
    salesType: 'NEW_BUSINESS',
    stage: 'QUALIFICATION',
    amount: '',
    closeDate: '',
    rank: 'B',
    monthlyVisitTarget: '',
    massProdStartMonth: '',
    annualVolume: '',
    competitor: '',
    nextStep: '',
    description: '',
  });

  const loadData = useCallback(async () => {
    const params = new URLSearchParams();
    if (search.trim()) params.set('q', search.trim());
    if (categoryFilter !== 'ALL') params.set('businessCategory', categoryFilter);
    if (dealTypeFilter !== 'ALL') params.set('dealType', dealTypeFilter);
    if (salesTypeFilter !== 'ALL') params.set('salesType', salesTypeFilter);
    const [oppRes, accRes, prjRes, usrRes] = await Promise.all([
      fetch(`/api/opportunities?${params.toString()}`),
      fetch('/api/accounts'),
      fetch('/api/projects'),
      fetch('/api/users'),
    ]);
    if (oppRes.ok) setOpps(await oppRes.json());
    if (accRes.ok) setAccounts(await accRes.json());
    if (prjRes.ok) setProjects(await prjRes.json());
    if (usrRes.ok) setUsers(await usrRes.json());
  }, [search, categoryFilter, dealTypeFilter, salesTypeFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/opportunities', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      setModalOpen(false);
      setForm({
        name: '',
        accountId: '',
        projectId: '',
        ownerId: '',
        businessCategory: 'PRODUCT_SALES',
        dealType: 'SPOT',
        salesType: 'NEW_BUSINESS',
        stage: 'QUALIFICATION',
        amount: '',
        closeDate: '',
        rank: 'B',
        monthlyVisitTarget: '',
        massProdStartMonth: '',
        annualVolume: '',
        competitor: '',
        nextStep: '',
        description: '',
      });
      loadData();
    }
  };

  const handleStageDrop = async (targetStage: string) => {
    if (!draggingId) return;
    const targetOpp = opps.find((o) => o.id === draggingId);
    setDraggingId(null);
    if (!targetOpp || targetOpp.stage === targetStage) return;

    const stageMeta = getStageMeta(targetStage);
    setOpps((prev) =>
      prev.map((o) =>
        o.id === targetOpp.id
          ? { ...o, stage: targetStage, probability: stageMeta.probability }
          : o
      )
    );

    await fetch(`/api/opportunities/${targetOpp.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stage: targetStage }),
    });
  };

  const handleExportCsv = () => {
    const headers = [
      '商談番号',
      '商談名',
      '大プロジェクト',
      '事業・商材区分',
      '取引形態',
      '新規・既存区分',
      '取引先',
      'ステージ',
      '確度(%)',
      '見込金額',
      '月間目標訪問回数',
      '量産開始年月',
      '完了予定日',
      '担当',
    ];
    const rows = opps.map((o) => [
      o.code,
      `"${o.name.replace(/"/g, '""')}"`,
      `"${(o.project?.name || '').replace(/"/g, '""')}"`,
      getBusinessCategoryMeta(o.businessCategory).label,
      getDealTypeMeta(o.dealType).label,
      getSalesTypeMeta(o.salesType).label,
      `"${o.account.name.replace(/"/g, '""')}"`,
      getStageMeta(o.stage).label,
      o.probability,
      o.amount,
      o.monthlyVisitTarget ?? '',
      o.massProdStartMonth ?? '',
      formatDate(o.closeDate),
      o.owner?.name ?? '',
    ]);
    const csv = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `opportunities_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const hasActiveFilters =
    categoryFilter !== 'ALL' || dealTypeFilter !== 'ALL' || salesTypeFilter !== 'ALL' || search.trim() !== '';

  const accountProjectsForForm = form.accountId
    ? projects.filter((p) => p.accountId === form.accountId)
    : [];

  // Group opps by Project for 'projects' view mode
  const groupedByProject = projects
    .map((prj) => ({
      project: prj,
      items: opps.filter((o) => o.projectId === prj.id),
    }))
    .filter((g) => g.items.length > 0);
  const ungroupedOpps = opps.filter((o) => !o.projectId);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">商談パイプライン</h1>
          <p className="text-sm text-slate-500">
            大プロジェクト階層・事業区分（製販/サービス等）× 取引形態 × 新規/既存の3軸とステージ進捗を一元管理
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-4 w-4" />
            CSV出力
          </button>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0b5cab] px-3.5 py-2 text-sm font-medium text-white shadow-sm hover:bg-[#084887]"
          >
            <Plus className="h-4 w-4" />
            新規商談登録
          </button>
        </div>
      </div>

      {/* Controls & 3-Axis Filters */}
      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setViewMode('kanban')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  viewMode === 'kanban'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                カンバン
              </button>
              <button
                type="button"
                onClick={() => setViewMode('projects')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  viewMode === 'projects'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <FolderKanban className="h-3.5 w-3.5" />
                プロジェクト別
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  viewMode === 'list'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <List className="h-3.5 w-3.5" />
                一覧
              </button>
            </div>

            <select
              value={dealTypeFilter}
              onChange={(e) => setDealTypeFilter(e.target.value)}
              aria-label="取引形態で絞り込み"
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-[#0b5cab] focus:outline-none"
            >
              <option value="ALL">取引形態: すべて</option>
              {DEAL_TYPES.map((dt) => (
                <option key={dt.key} value={dt.key}>
                  {dt.label}
                </option>
              ))}
            </select>

            <select
              value={salesTypeFilter}
              onChange={(e) => setSalesTypeFilter(e.target.value)}
              aria-label="新規・既存で絞り込み"
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-[#0b5cab] focus:outline-none"
            >
              <option value="ALL">新規/既存: すべて</option>
              {SALES_TYPES.map((st) => (
                <option key={st.key} value={st.key}>
                  {st.label}
                </option>
              ))}
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setCategoryFilter('ALL');
                  setDealTypeFilter('ALL');
                  setSalesTypeFilter('ALL');
                  setSearch('');
                }}
                className="text-xs font-medium text-slate-500 hover:text-[#0b5cab]"
              >
                条件クリア
              </button>
            )}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="商談名・プロジェクト・取引先"
              className="w-full rounded-lg border border-slate-200 py-1.5 pl-9 pr-3 text-sm focus:border-[#0b5cab] focus:outline-none"
            />
          </div>
        </div>

        {/* Axis 1: Business Category Quick Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2.5">
          <span className="mr-1 text-[11px] font-semibold text-slate-400">事業区分:</span>
          {[{ key: 'ALL', shortLabel: 'すべて' }, ...BUSINESS_CATEGORIES].map((cat) => (
            <button
              key={cat.key}
              type="button"
              onClick={() => setCategoryFilter(cat.key)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                categoryFilter === cat.key
                  ? 'bg-[#0b5cab] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat.shortLabel}
            </button>
          ))}
        </div>
      </div>

      {/* Kanban / Projects / Table Views */}
      {viewMode === 'kanban' ? (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {OPPORTUNITY_STAGES.map((stage) => {
            const items = opps.filter((o) => o.stage === stage.key);
            const total = items.reduce((sum, o) => sum + o.amount, 0);
            return (
              <div
                key={stage.key}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleStageDrop(stage.key)}
                className="flex w-72 shrink-0 flex-col rounded-xl border border-slate-200 bg-slate-100/70 p-3"
              >
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: stage.color }}
                    />
                    <h2 className="text-xs font-semibold text-slate-800">{stage.label}</h2>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-slate-500">
                      {items.length}
                    </span>
                  </div>
                  <span className="text-xs font-semibold text-slate-700">
                    {formatCurrency(total)}
                  </span>
                </div>

                <div className="flex-1 space-y-2.5 min-h-[240px]">
                  {items.map((opp) => {
                    const cat = getBusinessCategoryMeta(opp.businessCategory);
                    const dt = getDealTypeMeta(opp.dealType);
                    const st = getSalesTypeMeta(opp.salesType);
                    return (
                      <div
                        key={opp.id}
                        draggable
                        onDragStart={() => setDraggingId(opp.id)}
                        className="cursor-grab rounded-lg border border-slate-200 bg-white p-3.5 shadow-xs transition-shadow hover:shadow-md active:cursor-grabbing"
                      >
                        <div className="flex items-start justify-between gap-1 text-[11px]">
                          <div className="flex flex-wrap gap-1">
                            <span className={`rounded px-1.5 py-0.5 font-semibold ${cat.badgeClass}`}>
                              {cat.shortLabel}
                            </span>
                            <span className={`rounded px-1.5 py-0.5 font-semibold ${dt.badgeClass}`}>
                              {dt.label}
                            </span>
                            <span className={`rounded px-1.5 py-0.5 font-medium ${st.badgeClass}`}>
                              {st.label}
                            </span>
                          </div>
                          <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-600">
                            {opp.rank}
                          </span>
                        </div>
                        <Link
                          href={`/opportunities/${opp.id}`}
                          className="mt-2 block text-sm font-semibold text-slate-900 hover:text-[#0b5cab] leading-snug"
                        >
                          {opp.name}
                        </Link>
                        <div className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-500">
                          <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span className="truncate">{opp.account.name}</span>
                        </div>
                        {opp.project && (
                          <div className="mt-1 inline-flex max-w-full items-center gap-1 rounded bg-sky-50 px-1.5 py-0.5 text-[11px] font-medium text-[#0b5cab]">
                            <FolderKanban className="h-3 w-3 shrink-0" />
                            <span className="truncate">{opp.project.name}</span>
                          </div>
                        )}
                        {(opp.monthlyVisitTarget || (opp._count?.attachments ?? 0) > 0) && (
                          <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                            {opp.monthlyVisitTarget && (
                              <span className="inline-flex items-center gap-0.5 rounded bg-slate-50 px-1.5 py-0.5">
                                <Target className="h-3 w-3 text-[#0b5cab]" />
                                月{opp.monthlyVisitTarget}回
                              </span>
                            )}
                            {(opp._count?.attachments ?? 0) > 0 && (
                              <span className="inline-flex items-center gap-0.5 rounded bg-slate-50 px-1.5 py-0.5">
                                <Paperclip className="h-3 w-3 text-slate-400" />
                                {opp._count?.attachments}
                              </span>
                            )}
                          </div>
                        )}
                        <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5">
                          <span className="text-sm font-bold text-slate-900">
                            {formatCurrency(opp.amount)}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                            <Calendar className="h-3 w-3" />
                            {formatDate(opp.closeDate)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      ) : viewMode === 'projects' ? (
        /* Project Hierarchy View */
        <div className="space-y-4">
          {groupedByProject.map(({ project, items }) => {
            const pStatus = getProjectStatusMeta(project.status);
            const total = items.reduce((s, o) => s + o.amount, 0);
            const weighted = items.reduce(
              (s, o) => s + (o.stage === 'CLOSED_LOST' ? 0 : (o.amount * o.probability) / 100),
              0
            );
            return (
              <section
                key={project.id}
                className="rounded-xl border border-sky-200/80 bg-white shadow-xs overflow-hidden"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-sky-50/40 px-4 py-3.5">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0b5cab]/10 text-[#0b5cab]">
                      <FolderKanban className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <Link
                          href={`/accounts/${project.account.id}`}
                          className="font-semibold text-[#0b5cab] hover:underline"
                        >
                          {project.account.name}
                        </Link>
                        <span className="font-mono text-[11px] text-slate-400">{project.code}</span>
                        <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${pStatus.badgeClass}`}>
                          {pStatus.label}
                        </span>
                        {project.targetPeriod && (
                          <span className="text-[11px] text-slate-500">期間: {project.targetPeriod}</span>
                        )}
                      </div>
                      <h2 className="mt-0.5 text-sm font-bold text-slate-900">{project.name}</h2>
                    </div>
                  </div>
                  <div className="flex items-center gap-5 text-right shrink-0">
                    <div>
                      <div className="text-[10px] text-slate-400">加重見込額</div>
                      <div className="text-xs font-semibold text-[#0b5cab] tabular-nums">
                        {formatCurrency(weighted)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">傘下商談合計 ({items.length}件)</div>
                      <div className="text-sm font-bold text-slate-900 tabular-nums">
                        {formatCurrency(total)}
                      </div>
                    </div>
                  </div>
                </div>
                <div className="divide-y divide-slate-100">
                  {items.map((opp) => {
                    const st = getStageMeta(opp.stage);
                    const cat = getBusinessCategoryMeta(opp.businessCategory);
                    const dt = getDealTypeMeta(opp.dealType);
                    const sales = getSalesTypeMeta(opp.salesType);
                    return (
                      <div
                        key={opp.id}
                        className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 hover:bg-slate-50/70"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${cat.badgeClass}`}>
                              {cat.shortLabel}
                            </span>
                            <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${dt.badgeClass}`}>
                              {dt.label}
                            </span>
                            <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${sales.badgeClass}`}>
                              {sales.label}
                            </span>
                            <Link
                              href={`/opportunities/${opp.id}`}
                              className="text-sm font-semibold text-slate-900 hover:text-[#0b5cab]"
                            >
                              {opp.name}
                            </Link>
                          </div>
                          <div className="mt-0.5 text-xs text-slate-400">
                            {opp.code} ・ 完了予定 {formatDate(opp.closeDate)}
                            {opp.owner ? ` ・ 担当: ${opp.owner.name}` : ''}
                          </div>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span
                            className="rounded-full px-2.5 py-0.5 text-xs font-medium text-white"
                            style={{ backgroundColor: st.color }}
                          >
                            {st.label} ({opp.probability}%)
                          </span>
                          <span className="font-bold text-slate-900 tabular-nums">
                            {formatCurrency(opp.amount)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}

          {ungroupedOpps.length > 0 && (
            <section className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
              <div className="border-b border-slate-100 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-600">
                プロジェクト未紐づけの単独商談 ({ungroupedOpps.length}件)
              </div>
              <div className="divide-y divide-slate-100">
                {ungroupedOpps.map((opp) => {
                  const st = getStageMeta(opp.stage);
                  const cat = getBusinessCategoryMeta(opp.businessCategory);
                  const dt = getDealTypeMeta(opp.dealType);
                  return (
                    <div
                      key={opp.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 hover:bg-slate-50/70"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${cat.badgeClass}`}>
                            {cat.shortLabel}
                          </span>
                          <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${dt.badgeClass}`}>
                            {dt.label}
                          </span>
                          <Link
                            href={`/opportunities/${opp.id}`}
                            className="text-sm font-medium text-slate-900 hover:text-[#0b5cab]"
                          >
                            {opp.name}
                          </Link>
                        </div>
                        <div className="mt-0.5 text-xs text-slate-400">
                          {opp.account.name} ・ {opp.code}
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span
                          className="rounded-full px-2.5 py-0.5 text-xs font-medium text-white"
                          style={{ backgroundColor: st.color }}
                        >
                          {st.label}
                        </span>
                        <span className="font-semibold text-slate-900">
                          {formatCurrency(opp.amount)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      ) : (
        /* Table View */
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                  <th className="px-4 py-3 font-medium">商談番号</th>
                  <th className="px-4 py-3 font-medium">商談名 / 取引先・プロジェクト</th>
                  <th className="px-4 py-3 font-medium">3軸分類（事業 / 形態 / 新規既存）</th>
                  <th className="px-4 py-3 font-medium">ステージ</th>
                  <th className="px-4 py-3 font-medium text-right">月間目標訪問</th>
                  <th className="px-4 py-3 font-medium text-right">見込金額</th>
                  <th className="px-4 py-3 font-medium">完了予定</th>
                  <th className="px-4 py-3 font-medium">担当者</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {opps.map((opp) => {
                  const st = getStageMeta(opp.stage);
                  const cat = getBusinessCategoryMeta(opp.businessCategory);
                  const dt = getDealTypeMeta(opp.dealType);
                  const sales = getSalesTypeMeta(opp.salesType);
                  return (
                    <tr key={opp.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 whitespace-nowrap font-mono text-xs text-slate-500">
                        {opp.code}
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          href={`/opportunities/${opp.id}`}
                          className="font-medium text-slate-900 hover:text-[#0b5cab]"
                        >
                          {opp.name}
                        </Link>
                        <div className="text-xs text-slate-500">{opp.account.name}</div>
                        {opp.project && (
                          <div className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#0b5cab]">
                            <FolderKanban className="h-3 w-3" />
                            {opp.project.name}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          <span className={`rounded px-1.5 py-0.5 text-[11px] font-semibold ${cat.badgeClass}`}>
                            {cat.shortLabel}
                          </span>
                          <span className={`rounded px-1.5 py-0.5 text-[11px] font-semibold ${dt.badgeClass}`}>
                            {dt.label}
                          </span>
                          <span className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${sales.badgeClass}`}>
                            {sales.label}
                          </span>
                        </div>
                        {opp.dealType === 'MASS_PRODUCTION' && opp.massProdStartMonth && (
                          <div className="mt-0.5 text-[11px] text-slate-400">
                            量産: {opp.massProdStartMonth}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className="inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium text-white"
                          style={{ backgroundColor: st.color }}
                        >
                          {st.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-right text-xs text-slate-600">
                        {opp.monthlyVisitTarget ? `月 ${opp.monthlyVisitTarget} 回` : '—'}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-right font-semibold text-slate-900">
                        {formatCurrency(opp.amount)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-xs text-slate-500">
                        {formatDate(opp.closeDate)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-xs text-slate-600">
                        {opp.owner?.name ?? '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create Opportunity Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="新規商談登録"
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">商談名 *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0b5cab] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">取引先 *</label>
              <select
                required
                value={form.accountId}
                onChange={(e) => setForm({ ...form, accountId: e.target.value, projectId: '' })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0b5cab] focus:outline-none"
              >
                <option value="">取引先を選択...</option>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                大プロジェクト（任意）
              </label>
              <select
                value={form.projectId}
                onChange={(e) => setForm({ ...form, projectId: e.target.value })}
                disabled={!form.accountId}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0b5cab] focus:outline-none disabled:bg-slate-100"
              >
                <option value="">
                  {form.accountId ? 'プロジェクト未紐づけ（単独商談）' : '先に取引先を選択'}
                </option>
                {accountProjectsForForm.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.code})
                  </option>
                ))}
              </select>
            </div>

            {/* 3-Axis Classification */}
            <div className="sm:col-span-2 grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  事業・商材区分 *
                </label>
                <select
                  value={form.businessCategory}
                  onChange={(e) => setForm({ ...form, businessCategory: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm focus:border-[#0b5cab] focus:outline-none"
                >
                  {BUSINESS_CATEGORIES.map((c) => (
                    <option key={c.key} value={c.key}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  取引・収益形態 *
                </label>
                <select
                  value={form.dealType}
                  onChange={(e) => setForm({ ...form, dealType: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm focus:border-[#0b5cab] focus:outline-none"
                >
                  {DEAL_TYPES.map((d) => (
                    <option key={d.key} value={d.key}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  新規 / 既存区分 *
                </label>
                <select
                  value={form.salesType}
                  onChange={(e) => setForm({ ...form, salesType: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm focus:border-[#0b5cab] focus:outline-none"
                >
                  {SALES_TYPES.map((s) => (
                    <option key={s.key} value={s.key}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">ステージ</label>
              <select
                value={form.stage}
                onChange={(e) => setForm({ ...form, stage: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0b5cab] focus:outline-none"
              >
                {OPPORTUNITY_STAGES.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.label} ({s.probability}%)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">見込金額（円）</label>
              <input
                type="number"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0b5cab] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                月間目標訪問回数（回/月）
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                placeholder="例: 2（2ヶ月に1回なら0.5）"
                value={form.monthlyVisitTarget}
                onChange={(e) => setForm({ ...form, monthlyVisitTarget: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0b5cab] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">完了予定日</label>
              <input
                type="date"
                value={form.closeDate}
                onChange={(e) => setForm({ ...form, closeDate: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0b5cab] focus:outline-none"
              />
            </div>

            {form.dealType === 'MASS_PRODUCTION' && (
              <>
                <div>
                  <label className="mb-1 block text-xs font-medium text-indigo-700">
                    量産開始年月（例: 2027-04）
                  </label>
                  <input
                    type="month"
                    value={form.massProdStartMonth}
                    onChange={(e) => setForm({ ...form, massProdStartMonth: e.target.value })}
                    className="w-full rounded-lg border border-indigo-300 bg-indigo-50/30 px-3 py-2 text-sm focus:border-[#0b5cab] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-indigo-700">
                    年間予定数量（台 / 個）
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.annualVolume}
                    onChange={(e) => setForm({ ...form, annualVolume: e.target.value })}
                    className="w-full rounded-lg border border-indigo-300 bg-indigo-50/30 px-3 py-2 text-sm focus:border-[#0b5cab] focus:outline-none"
                  />
                </div>
              </>
            )}

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">担当者</label>
              <select
                value={form.ownerId}
                onChange={(e) => setForm({ ...form, ownerId: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0b5cab] focus:outline-none"
              >
                <option value="">未設定</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">ランク</label>
              <select
                value={form.rank}
                onChange={(e) => setForm({ ...form, rank: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0b5cab] focus:outline-none"
              >
                <option value="A">A</option>
                <option value="B">B</option>
                <option value="C">C</option>
                <option value="D">D</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">競合</label>
              <input
                value={form.competitor}
                onChange={(e) => setForm({ ...form, competitor: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0b5cab] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">ネクストステップ</label>
              <input
                value={form.nextStep}
                onChange={(e) => setForm({ ...form, nextStep: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0b5cab] focus:outline-none"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              キャンセル
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#0b5cab] px-4 py-2 text-sm font-medium text-white hover:bg-[#084887]"
            >
              登録する
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
