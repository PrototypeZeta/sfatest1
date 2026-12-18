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
} from 'lucide-react';
import { Modal } from '@/components/Modal';
import { AttachmentPanel, AttachmentItem } from '@/components/AttachmentPanel';
import { useAuth } from '@/components/AuthContext';
import {
  formatCurrency,
  formatDate,
  getActivityTypeLabel,
  getDealTypeMeta,
  getQuoteStatusLabel,
  getStageMeta,
} from '@/lib/constants';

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
  opportunities: Array<{
    id: string;
    code: string;
    name: string;
    dealType?: string;
    stage: string;
    amount: number;
    closeDate?: string | null;
    owner?: { name: string } | null;
  }>;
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
            { key: 'opportunities', label: `商談 (${account.opportunities.length})` },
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
            <div className="divide-y divide-slate-100">
              {account.opportunities.length === 0 ? (
                <p className="text-sm text-slate-400">関連する商談はありません</p>
              ) : (
                account.opportunities.map((opp) => {
                  const st = getStageMeta(opp.stage);
                  const dt = getDealTypeMeta(opp.dealType);
                  return (
                    <div key={opp.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className={`rounded px-1.5 py-0.5 text-[11px] font-semibold ${dt.badgeClass}`}>
                            {dt.label}
                          </span>
                          <Link
                            href={`/opportunities/${opp.id}`}
                            className="font-medium text-slate-900 hover:text-[#0b5cab]"
                          >
                            {opp.name}
                          </Link>
                        </div>
                        <div className="mt-0.5 text-xs text-slate-400">
                          {opp.code} ・ 完了予定 {formatDate(opp.closeDate)}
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
                })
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
    </div>
  );
}
