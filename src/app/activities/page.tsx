'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { Plus, Search, CalendarClock } from 'lucide-react';
import { Modal } from '@/components/Modal';
import { ACTIVITY_TYPES, formatDate, getActivityTypeLabel } from '@/lib/constants';

interface Activity {
  id: string;
  type: string;
  subject: string;
  description?: string | null;
  activityDate: string;
  nextActionDate?: string | null;
  attendees?: string | null;
  companions?: string | null;
  account?: { id: string; name: string } | null;
  opportunity?: { id: string; name: string } | null;
  owner?: { id: string; name: string } | null;
}

interface OptionItem {
  id: string;
  name: string;
}

export default function ActivitiesPage() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [accounts, setAccounts] = useState<OptionItem[]>([]);
  const [opportunities, setOpportunities] = useState<OptionItem[]>([]);
  const [users, setUsers] = useState<OptionItem[]>([]);
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    type: 'VISIT',
    subject: '',
    description: '',
    activityDate: new Date().toISOString().slice(0, 10),
    nextActionDate: '',
    attendees: '',
    companions: '',
    accountId: '',
    opportunityId: '',
    ownerId: '',
  });

  const loadData = useCallback(async () => {
    const params = new URLSearchParams();
    if (typeFilter !== 'ALL') params.set('type', typeFilter);
    if (search.trim()) params.set('q', search.trim());
    const [actRes, accRes, oppRes, usrRes] = await Promise.all([
      fetch(`/api/activities?${params.toString()}`),
      fetch('/api/accounts'),
      fetch('/api/opportunities'),
      fetch('/api/users'),
    ]);
    if (actRes.ok) setActivities(await actRes.json());
    if (accRes.ok) setAccounts(await accRes.json());
    if (oppRes.ok) setOpportunities(await oppRes.json());
    if (usrRes.ok) setUsers(await usrRes.json());
  }, [typeFilter, search]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/activities', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      setModalOpen(false);
      setForm({
        type: 'VISIT',
        subject: '',
        description: '',
        activityDate: new Date().toISOString().slice(0, 10),
        nextActionDate: '',
        attendees: '',
        companions: '',
        accountId: '',
        opportunityId: '',
        ownerId: '',
      });
      loadData();
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">活動・商談履歴</h1>
          <p className="text-sm text-slate-500">
            訪問・Web会議・電話・メール・タスクの履歴を横断検索・記録
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0b5cab] px-3.5 py-2 text-sm font-medium text-white shadow-sm hover:bg-[#084887]"
        >
          <Plus className="h-4 w-4" />
          活動を記録
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {[{ key: 'ALL', label: 'すべて' }, ...ACTIVITY_TYPES].map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTypeFilter(t.key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                typeFilter === t.key
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="件名・レポート・面談者で検索"
            className="w-full rounded-lg border border-slate-200 py-1.5 pl-9 pr-3 text-sm focus:border-[#0b5cab] focus:outline-none"
          />
        </div>
      </div>

      <div className="space-y-3">
        {activities.map((a) => (
          <div
            key={a.id}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs hover:border-slate-300 transition-colors"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-0.5 text-xs font-semibold text-[#0b5cab]">
                  <CalendarClock className="h-3 w-3" />
                  {getActivityTypeLabel(a.type)}
                </span>
                <span className="text-xs font-medium text-slate-500">
                  {formatDate(a.activityDate)}
                </span>
                {a.owner && <span className="text-xs text-slate-400">担当: {a.owner.name}</span>}
              </div>
              {a.nextActionDate && (
                <span className="rounded bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">
                  次回予定: {formatDate(a.nextActionDate)}
                </span>
              )}
            </div>

            <h2 className="mt-2 text-base font-semibold text-slate-900">{a.subject}</h2>
            <div className="mt-1 flex flex-wrap gap-3 text-xs text-slate-500">
              {a.account && (
                <Link href={`/accounts/${a.account.id}`} className="text-[#0b5cab] hover:underline">
                  取引先: {a.account.name}
                </Link>
              )}
              {a.opportunity && (
                <Link
                  href={`/opportunities/${a.opportunity.id}`}
                  className="text-[#0b5cab] hover:underline"
                >
                  商談: {a.opportunity.name}
                </Link>
              )}
              {a.attendees && <span>面談者: {a.attendees}</span>}
              {a.companions && <span>同行者: {a.companions}</span>}
            </div>
            {a.description && (
              <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600 leading-relaxed">
                {a.description}
              </p>
            )}
          </div>
        ))}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="活動・商談履歴を記録">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">活動種別</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0b5cab] focus:outline-none"
              >
                {ACTIVITY_TYPES.map((t) => (
                  <option key={t.key} value={t.key}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">実施日 *</label>
              <input
                type="date"
                required
                value={form.activityDate}
                onChange={(e) => setForm({ ...form, activityDate: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0b5cab] focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">件名 *</label>
              <input
                required
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0b5cab] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">取引先</label>
              <select
                value={form.accountId}
                onChange={(e) => setForm({ ...form, accountId: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0b5cab] focus:outline-none"
              >
                <option value="">未選択</option>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">関連商談</label>
              <select
                value={form.opportunityId}
                onChange={(e) => setForm({ ...form, opportunityId: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0b5cab] focus:outline-none"
              >
                <option value="">未選択</option>
                {opportunities.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">面談者</label>
              <input
                value={form.attendees}
                onChange={(e) => setForm({ ...form, attendees: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0b5cab] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">同行者</label>
              <input
                value={form.companions}
                onChange={(e) => setForm({ ...form, companions: e.target.value })}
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
                <option value="">未選択</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">次回予定日</label>
              <input
                type="date"
                value={form.nextActionDate}
                onChange={(e) => setForm({ ...form, nextActionDate: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0b5cab] focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">詳細レポート</label>
              <textarea
                rows={4}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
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
              保存する
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
