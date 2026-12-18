'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Check, Briefcase, Plus, Pencil, Trash2 } from 'lucide-react';
import { Modal } from '@/components/Modal';
import { useAuth } from '@/components/AuthContext';
import {
  OPPORTUNITY_STAGES,
  ACTIVITY_TYPES,
  formatCurrency,
  formatDate,
  getActivityTypeLabel,
  getQuoteStatusLabel,
} from '@/lib/constants';

interface OppDetail {
  id: string;
  code: string;
  name: string;
  stage: string;
  probability: number;
  amount: number;
  closeDate?: string | null;
  rank: string;
  competitor?: string | null;
  nextStep?: string | null;
  description?: string | null;
  account: { id: string; name: string };
  owner?: { id: string; name: string } | null;
  activities: Array<{
    id: string;
    type: string;
    subject: string;
    description?: string | null;
    activityDate: string;
    attendees?: string | null;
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
}

export default function OpportunityDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { canDelete } = useAuth();
  const [opp, setOpp] = useState<OppDetail | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    name: '',
    amount: '',
    probability: '',
    rank: 'B',
    closeDate: '',
    competitor: '',
    nextStep: '',
    description: '',
  });
  const [actForm, setActForm] = useState({
    type: 'VISIT',
    subject: '',
    description: '',
    attendees: '',
    nextActionDate: '',
  });
  const [savingAct, setSavingAct] = useState(false);

  const loadOpp = useCallback(async () => {
    if (!params?.id) return;
    const res = await fetch(`/api/opportunities/${params.id}`);
    if (res.ok) {
      const data: OppDetail = await res.json();
      setOpp(data);
      setEditForm({
        name: data.name,
        amount: String(data.amount),
        probability: String(data.probability),
        rank: data.rank,
        closeDate: data.closeDate ? new Date(data.closeDate).toISOString().slice(0, 10) : '',
        competitor: data.competitor ?? '',
        nextStep: data.nextStep ?? '',
        description: data.description ?? '',
      });
    }
  }, [params?.id]);

  useEffect(() => {
    loadOpp();
  }, [loadOpp]);

  const handleStageChange = async (newStage: string) => {
    if (!opp || opp.stage === newStage) return;
    const res = await fetch(`/api/opportunities/${opp.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stage: newStage }),
    });
    if (res.ok) loadOpp();
  };

  const handleEditSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!opp) return;
    const res = await fetch(`/api/opportunities/${opp.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editForm),
    });
    if (res.ok) {
      setEditOpen(false);
      loadOpp();
    }
  };

  const handleDelete = async () => {
    if (!opp || !confirm(`商談「${opp.name}」を削除しますか？この操作は取り消せません。`)) return;
    const res = await fetch(`/api/opportunities/${opp.id}`, { method: 'DELETE' });
    if (res.ok) {
      router.push('/opportunities');
    } else {
      const data = await res.json().catch(() => ({}));
      alert(data.error || '削除に失敗しました');
    }
  };

  const handleLogActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!opp || !actForm.subject.trim()) return;
    setSavingAct(true);
    try {
      const res = await fetch('/api/activities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...actForm,
          accountId: opp.account.id,
          opportunityId: opp.id,
          ownerId: opp.owner?.id ?? null,
        }),
      });
      if (res.ok) {
        setActForm({
          type: 'VISIT',
          subject: '',
          description: '',
          attendees: '',
          nextActionDate: '',
        });
        loadOpp();
      }
    } finally {
      setSavingAct(false);
    }
  };

  if (!opp) {
    return <div className="p-8 text-center text-sm text-slate-500">読み込み中...</div>;
  }

  const currentStageIndex = OPPORTUNITY_STAGES.findIndex((s) => s.key === opp.stage);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/opportunities"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          商談パイプラインに戻る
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

      {/* Header Highlight */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0b5cab]/10 text-[#0b5cab]">
              <Briefcase className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs text-slate-400">{opp.code}</span>
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-semibold text-slate-700">
                  Rank {opp.rank}
                </span>
              </div>
              <h1 className="mt-0.5 text-xl font-bold text-slate-900">{opp.name}</h1>
              <Link
                href={`/accounts/${opp.account.id}`}
                className="text-sm font-medium text-[#0b5cab] hover:underline"
              >
                {opp.account.name}
              </Link>
            </div>
          </div>

          <div className="flex flex-wrap gap-6 text-right">
            <div>
              <div className="text-xs text-slate-400">見込金額</div>
              <div className="mt-0.5 text-lg font-bold text-slate-900">
                {formatCurrency(opp.amount)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">確度</div>
              <div className="mt-0.5 text-lg font-bold text-[#0b5cab]">{opp.probability}%</div>
            </div>
            <div>
              <div className="text-xs text-slate-400">完了予定日</div>
              <div className="mt-0.5 text-sm font-semibold text-slate-800">
                {formatDate(opp.closeDate)}
              </div>
            </div>
          </div>
        </div>

        {/* Salesforce Sales Path */}
        <div className="mt-5 border-t border-slate-100 pt-4">
          <div className="mb-2 text-xs font-medium text-slate-500">
            セールスパス（クリックでステージ更新）
          </div>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-6">
            {OPPORTUNITY_STAGES.map((st, idx) => {
              const isCurrent = st.key === opp.stage;
              const isCompleted =
                currentStageIndex > idx &&
                opp.stage !== 'CLOSED_LOST' &&
                st.key !== 'CLOSED_LOST';
              return (
                <button
                  key={st.key}
                  type="button"
                  onClick={() => handleStageChange(st.key)}
                  className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-all ${
                    isCurrent
                      ? 'text-white shadow-sm'
                      : isCompleted
                      ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                  style={isCurrent ? { backgroundColor: st.color } : undefined}
                >
                  {isCompleted && <Check className="h-3.5 w-3.5" />}
                  {st.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 2-Column Body */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="mb-3 text-sm font-semibold text-slate-900">商談詳細情報</h2>
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm">
              <div>
                <dt className="text-xs text-slate-400">主担当</dt>
                <dd className="mt-0.5 font-medium text-slate-800">{opp.owner?.name ?? '—'}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-400">競合情報</dt>
                <dd className="mt-0.5 font-medium text-slate-800">{opp.competitor ?? '—'}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-slate-400">ネクストステップ</dt>
                <dd className="mt-0.5 font-medium text-slate-800">{opp.nextStep ?? '—'}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-slate-400">案件概要</dt>
                <dd className="mt-1 whitespace-pre-wrap text-slate-600 leading-relaxed">
                  {opp.description ?? '—'}
                </dd>
              </div>
            </dl>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">
                関連見積り ({opp.quotes.length})
              </h2>
              <Link href="/quotes" className="text-xs font-medium text-[#0b5cab] hover:underline">
                見積り画面へ
              </Link>
            </div>
            {opp.quotes.length === 0 ? (
              <p className="text-xs text-slate-400">紐づく見積りはまだありません</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {opp.quotes.map((q) => (
                  <div key={q.id} className="flex items-center justify-between py-2.5 text-sm">
                    <div>
                      <div className="font-medium text-slate-900">{q.title}</div>
                      <div className="text-xs text-slate-400">
                        {q.quoteNumber} ・ {formatDate(q.issueDate)}
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-700">
                        {getQuoteStatusLabel(q.status)}
                      </span>
                      <span className="font-semibold text-slate-900">
                        {formatCurrency(q.totalAmount)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <div className="lg:col-span-5 space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="mb-3 text-sm font-semibold text-slate-900">商談活動をクイック記録</h2>
            <form onSubmit={handleLogActivity} className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={actForm.type}
                  onChange={(e) => setActForm({ ...actForm, type: e.target.value })}
                  className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-[#0b5cab] focus:outline-none"
                >
                  {ACTIVITY_TYPES.map((t) => (
                    <option key={t.key} value={t.key}>
                      {t.label}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  value={actForm.nextActionDate}
                  onChange={(e) => setActForm({ ...actForm, nextActionDate: e.target.value })}
                  title="次回予定日"
                  className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-[#0b5cab] focus:outline-none"
                />
              </div>
              <input
                required
                value={actForm.subject}
                onChange={(e) => setActForm({ ...actForm, subject: e.target.value })}
                placeholder="件名（例：価格条件の最終すり合わせ）"
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-[#0b5cab] focus:outline-none"
              />
              <input
                value={actForm.attendees}
                onChange={(e) => setActForm({ ...actForm, attendees: e.target.value })}
                placeholder="先方面談者（任意）"
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-[#0b5cab] focus:outline-none"
              />
              <textarea
                rows={3}
                value={actForm.description}
                onChange={(e) => setActForm({ ...actForm, description: e.target.value })}
                placeholder="商談内容・詳細レポート..."
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-[#0b5cab] focus:outline-none"
              />
              <button
                type="submit"
                disabled={savingAct}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#0b5cab] px-3 py-2 text-sm font-medium text-white hover:bg-[#084887] disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
                {savingAct ? '記録中...' : '活動履歴を保存'}
              </button>
            </form>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="mb-3 text-sm font-semibold text-slate-900">
              活動タイムライン ({opp.activities.length})
            </h2>
            <div className="space-y-3">
              {opp.activities.length === 0 ? (
                <p className="text-xs text-slate-400">まだ活動履歴がありません</p>
              ) : (
                opp.activities.map((a) => (
                  <div key={a.id} className="rounded-lg border border-slate-200 p-3">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-700">
                        {getActivityTypeLabel(a.type)}
                      </span>
                      <span>{formatDate(a.activityDate)}</span>
                    </div>
                    <div className="mt-1.5 text-sm font-medium text-slate-900">{a.subject}</div>
                    {a.attendees && (
                      <div className="mt-0.5 text-xs text-slate-500">面談者: {a.attendees}</div>
                    )}
                    {a.description && (
                      <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                        {a.description}
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </div>

      {/* Edit Opportunity Modal */}
      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="商談詳細の編集">
        <form onSubmit={handleEditSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">商談名 *</label>
              <input
                required
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">見込金額（円）</label>
              <input
                type="number"
                value={editForm.amount}
                onChange={(e) => setEditForm({ ...editForm, amount: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">確度（%）</label>
              <input
                type="number"
                min={0}
                max={100}
                value={editForm.probability}
                onChange={(e) => setEditForm({ ...editForm, probability: e.target.value })}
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
                <option value="A">A</option>
                <option value="B">B</option>
                <option value="C">C</option>
                <option value="D">D</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">完了予定日</label>
              <input
                type="date"
                value={editForm.closeDate}
                onChange={(e) => setEditForm({ ...editForm, closeDate: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">競合情報</label>
              <input
                value={editForm.competitor}
                onChange={(e) => setEditForm({ ...editForm, competitor: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">ネクストステップ</label>
              <input
                value={editForm.nextStep}
                onChange={(e) => setEditForm({ ...editForm, nextStep: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">案件概要</label>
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
