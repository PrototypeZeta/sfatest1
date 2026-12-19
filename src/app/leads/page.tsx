'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, ArrowRightCircle, Search, Flame, Camera } from 'lucide-react';
import { Modal } from '@/components/Modal';
import { BusinessCardScanModal } from '@/components/BusinessCardScanModal';
import {
  LEAD_STATUSES,
  LEAD_SOURCES,
  formatCurrency,
  getLeadSourceLabel,
  getLeadStatusLabel,
} from '@/lib/constants';

interface Lead {
  id: string;
  company: string;
  lastName: string;
  firstName: string;
  title?: string | null;
  email?: string | null;
  phone?: string | null;
  source: string;
  status: string;
  rating: string;
  estimatedAmount?: number | null;
  industry?: string | null;
  notes?: string | null;
  owner?: { id: string; name: string } | null;
  convertedOppId?: string | null;
}

interface User {
  id: string;
  name: string;
}

export default function LeadsPage() {
  const router = useRouter();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [cardModalOpen, setCardModalOpen] = useState(false);
  const [convertingId, setConvertingId] = useState<string | null>(null);

  const [form, setForm] = useState({
    company: '',
    lastName: '',
    firstName: '',
    title: '',
    email: '',
    phone: '',
    source: 'WEB',
    rating: 'WARM',
    estimatedAmount: '',
    industry: '',
    ownerId: '',
    notes: '',
  });

  const loadData = useCallback(async () => {
    const params = new URLSearchParams();
    if (statusFilter !== 'ALL') params.set('status', statusFilter);
    if (search.trim()) params.set('q', search.trim());
    const [leadsRes, usersRes] = await Promise.all([
      fetch(`/api/leads?${params.toString()}`),
      fetch('/api/users'),
    ]);
    if (leadsRes.ok) setLeads(await leadsRes.json());
    if (usersRes.ok) setUsers(await usersRes.json());
  }, [statusFilter, search]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      setModalOpen(false);
      setForm({
        company: '',
        lastName: '',
        firstName: '',
        title: '',
        email: '',
        phone: '',
        source: 'WEB',
        rating: 'WARM',
        estimatedAmount: '',
        industry: '',
        ownerId: '',
        notes: '',
      });
      loadData();
    }
  };

  const handleConvert = async (lead: Lead) => {
    setConvertingId(lead.id);
    try {
      const res = await fetch(`/api/leads/${lead.id}/convert`, { method: 'POST' });
      if (res.ok) {
        const result = await res.json();
        await loadData();
        if (result.opportunity?.id) {
          router.push(`/opportunities/${result.opportunity.id}`);
        }
      }
    } finally {
      setConvertingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">リード管理</h1>
          <p className="text-sm text-slate-500">
            見込み顧客の獲得から商談化（取引先・担当者・商談への一括コンバート）までを管理
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCardModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-sky-300 bg-sky-50 px-3.5 py-2 text-sm font-semibold text-[#0b5cab] hover:bg-sky-100"
          >
            <Camera className="h-4 w-4" />
            名刺スキャン登録
          </button>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0b5cab] px-3.5 py-2 text-sm font-medium text-white shadow-sm hover:bg-[#084887]"
          >
            <Plus className="h-4 w-4" />
            新規リード登録
          </button>
        </div>
      </div>

      <BusinessCardScanModal
        open={cardModalOpen}
        onClose={() => setCardModalOpen(false)}
        defaultMode="LEAD"
        onRegistered={() => loadData()}
      />

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {[{ key: 'ALL', label: 'すべて' }, ...LEAD_STATUSES].map((st) => (
            <button
              key={st.key}
              type="button"
              onClick={() => setStatusFilter(st.key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                statusFilter === st.key
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="会社名・氏名・業種で絞込"
            className="w-full rounded-lg border border-slate-200 py-1.5 pl-9 pr-3 text-sm focus:border-[#0b5cab] focus:outline-none"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                <th className="px-4 py-3 font-medium">会社名 / 業種</th>
                <th className="px-4 py-3 font-medium">氏名 / 役職</th>
                <th className="px-4 py-3 font-medium">流入元</th>
                <th className="px-4 py-3 font-medium">評価</th>
                <th className="px-4 py-3 font-medium">ステータス</th>
                <th className="px-4 py-3 font-medium text-right">見込金額</th>
                <th className="px-4 py-3 font-medium">担当</th>
                <th className="px-4 py-3 font-medium text-right">アクション</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {leads.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-sm text-slate-400">
                    該当するリードがありません
                  </td>
                </tr>
              ) : (
                leads.map((lead) => (
                  <tr key={lead.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{lead.company}</div>
                      <div className="text-xs text-slate-400">{lead.industry ?? '—'}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-slate-900">
                        {lead.lastName} {lead.firstName}
                      </div>
                      <div className="text-xs text-slate-400">{lead.title ?? '—'}</div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-xs text-slate-600">
                      {getLeadSourceLabel(lead.source)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ${
                          lead.rating === 'HOT'
                            ? 'bg-rose-50 text-rose-700'
                            : lead.rating === 'WARM'
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {lead.rating === 'HOT' && <Flame className="h-3 w-3" />}
                        {lead.rating}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${
                          lead.status === 'CONVERTED'
                            ? 'bg-emerald-50 text-emerald-700'
                            : lead.status === 'QUALIFIED'
                            ? 'bg-blue-50 text-blue-700'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {getLeadStatusLabel(lead.status)}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-right font-medium text-slate-900">
                      {lead.estimatedAmount ? formatCurrency(lead.estimatedAmount) : '—'}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-xs text-slate-600">
                      {lead.owner?.name ?? '—'}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-right">
                      {lead.status === 'CONVERTED' ? (
                        <button
                          type="button"
                          onClick={() =>
                            lead.convertedOppId && router.push(`/opportunities/${lead.convertedOppId}`)
                          }
                          className="whitespace-nowrap text-xs font-medium text-emerald-700 hover:underline"
                        >
                          商談を見る
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={convertingId === lead.id}
                          onClick={() => handleConvert(lead)}
                          className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-[#0b5cab]/30 bg-blue-50/60 px-2.5 py-1 text-xs font-medium text-[#0b5cab] hover:bg-blue-100 disabled:opacity-50"
                        >
                          <ArrowRightCircle className="h-3.5 w-3.5 shrink-0" />
                          {convertingId === lead.id ? '処理中...' : '商談化'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="新規リード登録">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">会社名 *</label>
              <input
                required
                value={form.company}
                onChange={(e) => setForm({ ...form, company: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0b5cab] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">姓 *</label>
              <input
                required
                value={form.lastName}
                onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0b5cab] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">名</label>
              <input
                value={form.firstName}
                onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0b5cab] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">役職</label>
              <input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0b5cab] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">業種</label>
              <input
                value={form.industry}
                onChange={(e) => setForm({ ...form, industry: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0b5cab] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">流入元</label>
              <select
                value={form.source}
                onChange={(e) => setForm({ ...form, source: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0b5cab] focus:outline-none"
              >
                {LEAD_SOURCES.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">評価</label>
              <select
                value={form.rating}
                onChange={(e) => setForm({ ...form, rating: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0b5cab] focus:outline-none"
              >
                <option value="HOT">HOT</option>
                <option value="WARM">WARM</option>
                <option value="COLD">COLD</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">見込金額（円）</label>
              <input
                type="number"
                value={form.estimatedAmount}
                onChange={(e) => setForm({ ...form, estimatedAmount: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0b5cab] focus:outline-none"
              />
            </div>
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
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">備考</label>
              <textarea
                rows={3}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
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
