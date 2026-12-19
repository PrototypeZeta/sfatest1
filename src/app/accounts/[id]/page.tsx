'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Building2,
  Globe,
  Phone,
  MapPin,
  Star,
  Pencil,
  Trash2,
  Target,
  FolderKanban,
  Plus,
} from 'lucide-react';
import { Modal } from '@/components/Modal';
import { AttachmentPanel, AttachmentItem } from '@/components/AttachmentPanel';
import { useAuth } from '@/components/AuthContext';
import {
  BUSINESS_CATEGORIES,
  DEAL_TYPES,
  OPPORTUNITY_STAGES,
  PROJECT_STATUSES,
  SALES_TYPES,
  formatCurrency,
  formatDate,
  getActivityTypeLabel,
  getBusinessCategoryMeta,
  getDealTypeMeta,
  getProjectStatusMeta,
  getQuoteStatusLabel,
  getSalesTypeMeta,
  getStageMeta,
} from '@/lib/constants';

interface AccountOppItem {
  id: string;
  code: string;
  name: string;
  projectId?: string | null;
  project?: { id: string; code: string; name: string; status: string } | null;
  businessCategory?: string;
  dealType?: string;
  salesType?: string;
  stage: string;
  probability: number;
  amount: number;
  closeDate?: string | null;
  owner?: { name: string } | null;
}

interface AccountProjectItem {
  id: string;
  code: string;
  name: string;
  status: string;
  targetPeriod?: string | null;
  description?: string | null;
  owner?: { name: string } | null;
  opportunities: AccountOppItem[];
}

interface AccountDetail {
  id: string;
  code: string;
  name: string;
  nameEn?: string | null;
  industry?: string | null;
  website?: string | null;
  phone?: string | null;
  address?: string | null;
  rank: string;
  monthlyVisitTarget?: number | null;
  description?: string | null;
  parentAccount?: { id: string; name: string } | null;
  childAccounts: Array<{ id: string; code: string; name: string }>;
  owner?: { name: string } | null;
  contacts: Array<{
    id: string;
    lastName: string;
    firstName: string;
    department?: string | null;
    title?: string | null;
    email?: string | null;
    phone?: string | null;
    isKeyPerson: boolean;
  }>;
  projects: AccountProjectItem[];
  opportunities: AccountOppItem[];
  activities: Array<{
    id: string;
    type: string;
    subject: string;
    description?: string | null;
    activityDate: string;
    owner?: { name: string } | null;
  }>;
  quotes: Array<{
    id: string;
    quoteNumber: string;
    title: string;
    status: string;
    totalAmount: number;
    issueDate: string;
  }>;
  attachments: AttachmentItem[];
}

export default function AccountDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { canDelete } = useAuth();
  const [account, setAccount] = useState<AccountDetail | null>(null);
  const [tab, setTab] = useState<
    'opportunities' | 'contacts' | 'activities' | 'quotes' | 'attachments'
  >('opportunities');
  const [editOpen, setEditOpen] = useState(false);
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [oppModalProject, setOppModalProject] = useState<{ id: string; name: string } | null>(null);
  const [projectForm, setProjectForm] = useState({
    name: '',
    status: 'ACTIVE',
    targetPeriod: '',
    description: '',
  });
  const [newOppForm, setNewOppForm] = useState({
    name: '',
    businessCategory: 'PRODUCT_SALES',
    dealType: 'SPOT',
    salesType: 'EXISTING_EXPANSION',
    stage: 'QUALIFICATION',
    amount: '',
    closeDate: '',
  });
  const [editForm, setEditForm] = useState({
    name: '',
    nameEn: '',
    industry: '',
    rank: 'B',
    monthlyVisitTarget: '',
    phone: '',
    website: '',
    address: '',
    description: '',
  });

  const loadAccount = useCallback(async () => {
    if (!params?.id) return;
    const res = await fetch(`/api/accounts/${params.id}`);
    if (res.ok) {
      const data: AccountDetail = await res.json();
      setAccount(data);
      setEditForm({
        name: data.name,
        nameEn: data.nameEn ?? '',
        industry: data.industry ?? '',
        rank: data.rank,
        monthlyVisitTarget:
          data.monthlyVisitTarget !== null && data.monthlyVisitTarget !== undefined
            ? String(data.monthlyVisitTarget)
            : '',
        phone: data.phone ?? '',
        website: data.website ?? '',
        address: data.address ?? '',
        description: data.description ?? '',
      });
    }
  }, [params?.id]);

  useEffect(() => {
    loadAccount();
  }, [loadAccount]);

  const handleEditSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!account) return;
    const res = await fetch(`/api/accounts/${account.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editForm),
    });
    if (res.ok) {
      setEditOpen(false);
      loadAccount();
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!account || !projectForm.name.trim()) return;
    const res = await fetch('/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...projectForm,
        accountId: account.id,
      }),
    });
    if (res.ok) {
      setProjectModalOpen(false);
      setProjectForm({ name: '', status: 'ACTIVE', targetPeriod: '', description: '' });
      loadAccount();
    }
  };

  const handleCreateProjectOpp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!account || !oppModalProject || !newOppForm.name.trim()) return;
    const res = await fetch('/api/opportunities', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...newOppForm,
        accountId: account.id,
        projectId: oppModalProject.id,
      }),
    });
    if (res.ok) {
      setOppModalProject(null);
      setNewOppForm({
        name: '',
        businessCategory: 'PRODUCT_SALES',
        dealType: 'SPOT',
        salesType: 'EXISTING_EXPANSION',
        stage: 'QUALIFICATION',
        amount: '',
        closeDate: '',
      });
      loadAccount();
    }
  };

  const handleDelete = async () => {
    if (
      !account ||
      !confirm(`取引先「${account.name}」を削除しますか？関連する商談・担当者も削除されます。`)
    )
      return;
    const res = await fetch(`/api/accounts/${account.id}`, { method: 'DELETE' });
    if (res.ok) {
      router.push('/accounts');
    } else {
      const data = await res.json().catch(() => ({}));
      alert(data.error || '削除に失敗しました');
    }
  };

  if (!account) {
    return <div className="p-8 text-center text-sm text-slate-500">読み込み中...</div>;
  }

  const now = new Date();
  const thisMonthVisits = account.activities.filter((a) => {
    const d = new Date(a.activityDate);
    return (
      (a.type === 'VISIT' || a.type === 'ONLINE') &&
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth()
    );
  }).length;

  const projects = account.projects || [];
  const standaloneOpps = account.opportunities.filter((o) => !o.projectId);

  const renderOppRow = (opp: AccountOppItem) => {
    const st = getStageMeta(opp.stage);
    const cat = getBusinessCategoryMeta(opp.businessCategory);
    const dt = getDealTypeMeta(opp.dealType);
    const sales = getSalesTypeMeta(opp.salesType);
    return (
      <div
        key={opp.id}
        className="flex flex-wrap items-center justify-between gap-2 py-2.5 px-3 hover:bg-slate-50/70 rounded-lg transition-colors"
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
              className="text-sm font-medium text-slate-900 hover:text-[#0b5cab]"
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
            {st.label}
          </span>
          <span className="font-semibold text-slate-900 tabular-nums">
            {formatCurrency(opp.amount)}
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/accounts"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          取引先一覧に戻る
        </Link>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Pencil className="h-3.5 w-3.5" />
            詳細編集
          </button>
          {canDelete && (
            <button
              type="button"
              onClick={handleDelete}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
              削除
            </button>
          )}
        </div>
      </div>

      {/* Record Highlights Panel */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0b5cab]/10 text-[#0b5cab]">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs text-slate-400">{account.code}</span>
                <span className="rounded bg-amber-100 px-1.5 py-0.5 text-xs font-bold text-amber-800">
                  Rank {account.rank}
                </span>
              </div>
              <h1 className="mt-0.5 text-xl font-bold text-slate-900">{account.name}</h1>
              {account.nameEn && <p className="text-xs text-slate-400">{account.nameEn}</p>}
            </div>
          </div>

          <div className="flex flex-wrap gap-6 text-xs">
            <div>
              <div className="text-slate-400">今月訪問 / 目標</div>
              <div className="mt-0.5 inline-flex items-center gap-1 font-semibold text-slate-800">
                <Target className="h-3.5 w-3.5 text-[#0b5cab]" />
                {thisMonthVisits} / {account.monthlyVisitTarget ?? '—'} 回
              </div>
            </div>
            <div>
              <div className="text-slate-400">業種</div>
              <div className="mt-0.5 font-medium text-slate-800">{account.industry ?? '—'}</div>
            </div>
            <div>
              <div className="text-slate-400">主幹担当</div>
              <div className="mt-0.5 font-medium text-slate-800">{account.owner?.name ?? '—'}</div>
            </div>
            <div>
              <div className="text-slate-400">親グループ</div>
              <div className="mt-0.5 font-medium text-slate-800">
                {account.parentAccount ? (
                  <Link
                    href={`/accounts/${account.parentAccount.id}`}
                    className="text-[#0b5cab] hover:underline"
                  >
                    {account.parentAccount.name}
                  </Link>
                ) : (
                  '—'
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-5 border-t border-slate-100 pt-4 text-xs text-slate-600">
          {account.phone && (
            <span className="inline-flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5 text-slate-400" />
              {account.phone}
            </span>
          )}
          {account.address && (
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-slate-400" />
              {account.address}
            </span>
          )}
          {account.website && (
            <span className="inline-flex items-center gap-1.5">
              <Globe className="h-3.5 w-3.5 text-slate-400" />
              {account.website}
            </span>
          )}
        </div>
        {account.description && (
          <p className="mt-3 text-sm text-slate-600">{account.description}</p>
        )}
      </div>

      {/* Related Tabs */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="flex overflow-x-auto border-b border-slate-200 px-4">
          {[
            {
              key: 'opportunities',
              label: `大プロジェクト・商談 (${projects.length}PJT / ${account.opportunities.length}件)`,
            },
            { key: 'contacts', label: `取引先責任者 (${account.contacts.length})` },
            { key: 'activities', label: `活動履歴 (${account.activities.length})` },
            { key: 'quotes', label: `見積り (${account.quotes.length})` },
            { key: 'attachments', label: `添付資料 (${(account.attachments || []).length})` },
          ].map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key as typeof tab)}
              className={`whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
                tab === t.key
                  ? 'border-[#0b5cab] text-[#0b5cab]'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="p-5">
          {tab === 'opportunities' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-slate-500">
                  大プロジェクトごとに複数の商談（製販・受託開発・導入支援・保守など）をグルーピングして合計額を管理できます
                </p>
                <button
                  type="button"
                  onClick={() => setProjectModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0b5cab] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#084887]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  大プロジェクトを追加
                </button>
              </div>

              {/* Project Cards */}
              {projects.length > 0 && (
                <div className="space-y-4">
                  {projects.map((prj) => {
                    const pStatus = getProjectStatusMeta(prj.status);
                    const prjTotal = prj.opportunities.reduce((s, o) => s + o.amount, 0);
                    return (
                      <div
                        key={prj.id}
                        className="rounded-xl border border-sky-200/80 bg-gradient-to-b from-sky-50/40 to-white overflow-hidden"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-4 py-3.5">
                          <div className="flex items-start gap-2.5 min-w-0">
                            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0b5cab]/10 text-[#0b5cab]">
                              <FolderKanban className="h-4 w-4" />
                            </div>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono text-[11px] text-slate-400">{prj.code}</span>
                                <span className={`rounded px-2 py-0.5 text-[11px] font-semibold ${pStatus.badgeClass}`}>
                                  {pStatus.label}
                                </span>
                                {prj.targetPeriod && (
                                  <span className="text-[11px] text-slate-500">
                                    期間: {prj.targetPeriod}
                                  </span>
                                )}
                              </div>
                              <h3 className="mt-0.5 text-sm font-bold text-slate-900">{prj.name}</h3>
                              {prj.description && (
                                <p className="mt-0.5 text-xs text-slate-500">{prj.description}</p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            <div className="text-right">
                              <div className="text-[10px] text-slate-400">
                                傘下商談合計 ({prj.opportunities.length}件)
                              </div>
                              <div className="text-sm font-bold text-slate-900 tabular-nums">
                                {formatCurrency(prjTotal)}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => setOppModalProject({ id: prj.id, name: prj.name })}
                              className="inline-flex items-center gap-1 rounded-lg border border-sky-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0b5cab] hover:bg-sky-50"
                            >
                              <Plus className="h-3 w-3" />
                              商談追加
                            </button>
                          </div>
                        </div>

                        <div className="divide-y divide-slate-100 p-2">
                          {prj.opportunities.length === 0 ? (
                            <p className="px-3 py-2 text-xs text-slate-400">
                              このプロジェクトに紐づく商談はまだありません
                            </p>
                          ) : (
                            prj.opportunities.map(renderOppRow)
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Standalone Opportunities */}
              {standaloneOpps.length > 0 && (
                <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                  <div className="border-b border-slate-100 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-600">
                    単独商談（プロジェクト未紐づけ：{standaloneOpps.length}件）
                  </div>
                  <div className="divide-y divide-slate-100 p-2">
                    {standaloneOpps.map(renderOppRow)}
                  </div>
                </div>
              )}

              {projects.length === 0 && standaloneOpps.length === 0 && (
                <p className="text-sm text-slate-400">関連するプロジェクト・商談はまだありません</p>
              )}
            </div>
          )}

          {tab === 'contacts' && (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {account.contacts.map((c) => (
                <div
                  key={c.id}
                  className="rounded-lg border border-slate-200 p-3.5 flex items-start justify-between"
                >
                  <div>
                    <div className="flex items-center gap-1.5 font-medium text-slate-900">
                      {c.lastName} {c.firstName}
                      {c.isKeyPerson && (
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      )}
                    </div>
                    <div className="text-xs text-slate-500">
                      {c.department ?? ''} {c.title ?? ''}
                    </div>
                    <div className="mt-1.5 text-xs text-slate-500">
                      {c.email ?? '—'} / {c.phone ?? '—'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'activities' && (
            <div className="space-y-3">
              {account.activities.map((a) => (
                <div key={a.id} className="rounded-lg border border-slate-200 p-3.5">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                      {getActivityTypeLabel(a.type)}
                    </span>
                    <span>
                      {formatDate(a.activityDate)} {a.owner ? `・ ${a.owner.name}` : ''}
                    </span>
                  </div>
                  <div className="mt-1.5 font-medium text-slate-900">{a.subject}</div>
                  {a.description && (
                    <p className="mt-1 text-xs text-slate-600 leading-relaxed">{a.description}</p>
                  )}
                </div>
              ))}
            </div>
          )}

          {tab === 'quotes' && (
            <div className="divide-y divide-slate-100">
              {account.quotes.length === 0 ? (
                <p className="text-sm text-slate-400">関連する見積りはありません</p>
              ) : (
                account.quotes.map((q) => (
                  <div key={q.id} className="flex items-center justify-between py-3">
                    <div>
                      <div className="font-medium text-slate-900">{q.title}</div>
                      <div className="text-xs text-slate-400">
                        {q.quoteNumber} ・ 発行日 {formatDate(q.issueDate)}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                        {getQuoteStatusLabel(q.status)}
                      </span>
                      <span className="font-semibold text-slate-900">
                        {formatCurrency(q.totalAmount)}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'attachments' && (
            <AttachmentPanel
              attachments={account.attachments || []}
              accountId={account.id}
              onChanged={loadAccount}
              title="取引先関連資料・添付ファイル"
            />
          )}
        </div>
      </div>

      {/* Edit Account Modal */}
      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="取引先情報の編集">
        <form onSubmit={handleEditSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">取引先名 *</label>
              <input
                required
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">英語表記</label>
              <input
                value={editForm.nameEn}
                onChange={(e) => setEditForm({ ...editForm, nameEn: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">業種</label>
              <input
                value={editForm.industry}
                onChange={(e) => setEditForm({ ...editForm, industry: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">ランク</label>
              <select
                value={editForm.rank}
                onChange={(e) => setEditForm({ ...editForm, rank: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="S">S（最重点）</option>
                <option value="A">A（重点）</option>
                <option value="B">B（標準）</option>
                <option value="C">C（一般）</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                月間目標訪問回数（回/月）
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                value={editForm.monthlyVisitTarget}
                onChange={(e) => setEditForm({ ...editForm, monthlyVisitTarget: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">電話番号</label>
              <input
                value={editForm.phone}
                onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">Webサイト</label>
              <input
                value={editForm.website}
                onChange={(e) => setEditForm({ ...editForm, website: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">住所</label>
              <input
                value={editForm.address}
                onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">概要・メモ</label>
              <textarea
                rows={3}
                value={editForm.description}
                onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditOpen(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
            >
              キャンセル
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#0b5cab] px-4 py-2 text-sm font-medium text-white hover:bg-[#084887]"
            >
              保存する
            </button>
          </div>
        </form>
      </Modal>

      {/* Create Project Modal */}
      <Modal
        open={projectModalOpen}
        onClose={() => setProjectModalOpen(false)}
        title={`大プロジェクトを追加（${account.name}）`}
      >
        <form onSubmit={handleCreateProject} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              プロジェクト名 *
            </label>
            <input
              required
              placeholder="例: 次世代EVプラットフォーム 2027量産計画"
              value={projectForm.name}
              onChange={(e) => setProjectForm({ ...projectForm, name: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0b5cab] focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">ステータス</label>
              <select
                value={projectForm.status}
                onChange={(e) => setProjectForm({ ...projectForm, status: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0b5cab] focus:outline-none"
              >
                {PROJECT_STATUSES.map((ps) => (
                  <option key={ps.key} value={ps.key}>
                    {ps.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                対象期間・時期（任意）
              </label>
              <input
                placeholder="例: 2026Q4〜2027Q4"
                value={projectForm.targetPeriod}
                onChange={(e) => setProjectForm({ ...projectForm, targetPeriod: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0b5cab] focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              プロジェクト概要・目的
            </label>
            <textarea
              rows={3}
              value={projectForm.description}
              onChange={(e) => setProjectForm({ ...projectForm, description: e.target.value })}
              placeholder="プロジェクト全体のゴールや関連部門などをメモ..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0b5cab] focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setProjectModalOpen(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
            >
              キャンセル
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#0b5cab] px-4 py-2 text-sm font-medium text-white hover:bg-[#084887]"
            >
              プロジェクトを作成
            </button>
          </div>
        </form>
      </Modal>

      {/* Quick Add Opportunity to Project Modal */}
      <Modal
        open={Boolean(oppModalProject)}
        onClose={() => setOppModalProject(null)}
        title={`プロジェクトに商談を追加：${oppModalProject?.name ?? ''}`}
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleCreateProjectOpp} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">商談名 *</label>
            <input
              required
              placeholder="例: 量産立上げ技術サポート契約"
              value={newOppForm.name}
              onChange={(e) => setNewOppForm({ ...newOppForm, name: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0b5cab] focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">事業区分</label>
              <select
                value={newOppForm.businessCategory}
                onChange={(e) =>
                  setNewOppForm({ ...newOppForm, businessCategory: e.target.value })
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs"
              >
                {BUSINESS_CATEGORIES.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">取引形態</label>
              <select
                value={newOppForm.dealType}
                onChange={(e) => setNewOppForm({ ...newOppForm, dealType: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs"
              >
                {DEAL_TYPES.map((d) => (
                  <option key={d.key} value={d.key}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">新規/既存</label>
              <select
                value={newOppForm.salesType}
                onChange={(e) => setNewOppForm({ ...newOppForm, salesType: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs"
              >
                {SALES_TYPES.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">ステージ</label>
              <select
                value={newOppForm.stage}
                onChange={(e) => setNewOppForm({ ...newOppForm, stage: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
              >
                {OPPORTUNITY_STAGES.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">見込金額（円）</label>
              <input
                type="number"
                value={newOppForm.amount}
                onChange={(e) => setNewOppForm({ ...newOppForm, amount: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">完了予定日</label>
              <input
                type="date"
                value={newOppForm.closeDate}
                onChange={(e) => setNewOppForm({ ...newOppForm, closeDate: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setOppModalProject(null)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
            >
              キャンセル
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#0b5cab] px-4 py-2 text-sm font-medium text-white hover:bg-[#084887]"
            >
              商談を追加する
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
