'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { Plus, Search, Building2, GitBranch, Camera } from 'lucide-react';
import { Modal } from '@/components/Modal';
import { BusinessCardScanModal } from '@/components/BusinessCardScanModal';

interface Account {
  id: string;
  code: string;
  name: string;
  nameEn?: string | null;
  industry?: string | null;
  phone?: string | null;
  rank: string;
  monthlyVisitTarget?: number | null;
  parentAccount?: { id: string; name: string } | null;
  owner?: { id: string; name: string } | null;
  _count: { contacts: number; opportunities: number; childAccounts: number };
}

interface User {
  id: string;
  name: string;
}

export default function AccountsPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [cardModalOpen, setCardModalOpen] = useState(false);

  const [form, setForm] = useState({
    name: '',
    nameEn: '',
    industry: '',
    phone: '',
    address: '',
    rank: 'B',
    monthlyVisitTarget: '',
    parentAccountId: '',
    ownerId: '',
    description: '',
  });

  const loadData = useCallback(async () => {
    const params = new URLSearchParams();
    if (search.trim()) params.set('q', search.trim());
    const [accRes, userRes] = await Promise.all([
      fetch(`/api/accounts?${params.toString()}`),
      fetch('/api/users'),
    ]);
    if (accRes.ok) setAccounts(await accRes.json());
    if (userRes.ok) setUsers(await userRes.json());
  }, [search]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/accounts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      setModalOpen(false);
      setForm({
        name: '',
        nameEn: '',
        industry: '',
        phone: '',
        address: '',
        rank: 'B',
        monthlyVisitTarget: '',
        parentAccountId: '',
        ownerId: '',
        description: '',
      });
      loadData();
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">取引先管理</h1>
          <p className="text-sm text-slate-500">
            グループ階層（親取引先）・大プロジェクト・顧客ランク・月間目標訪問回数を一元管理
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
            新規取引先登録
          </button>
        </div>
      </div>

      <BusinessCardScanModal
        open={cardModalOpen}
        onClose={() => setCardModalOpen(false)}
        defaultMode="ACCOUNT_CONTACT"
        onRegistered={() => loadData()}
      />

      <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
        <div className="text-xs font-medium text-slate-500">全 {accounts.length} 社</div>
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="取引先名・コード・業種で検索"
            className="w-full rounded-lg border border-slate-200 py-1.5 pl-9 pr-3 text-sm focus:border-[#0b5cab] focus:outline-none"
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                <th className="px-4 py-3 font-medium">コード</th>
                <th className="px-4 py-3 font-medium">取引先名</th>
                <th className="px-4 py-3 font-medium">親グループ</th>
                <th className="px-4 py-3 font-medium">業種</th>
                <th className="px-4 py-3 font-medium">ランク</th>
                <th className="px-4 py-3 font-medium text-right">月間目標訪問</th>
                <th className="px-4 py-3 font-medium text-right">担当者 / 商談</th>
                <th className="px-4 py-3 font-medium">主幹担当</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {accounts.map((acc) => (
                <tr key={acc.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 whitespace-nowrap font-mono text-xs text-slate-500">
                    {acc.code}
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/accounts/${acc.id}`}
                      className="inline-flex items-center gap-2 font-medium text-slate-900 hover:text-[#0b5cab]"
                    >
                      <Building2 className="h-4 w-4 text-slate-400 shrink-0" />
                      <div>
                        <div>{acc.name}</div>
                        {acc.nameEn && <div className="text-xs text-slate-400">{acc.nameEn}</div>}
                      </div>
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {acc.parentAccount ? (
                      <Link
                        href={`/accounts/${acc.parentAccount.id}`}
                        className="inline-flex items-center gap-1 text-[#0b5cab] hover:underline"
                      >
                        <GitBranch className="h-3.5 w-3.5" />
                        {acc.parentAccount.name}
                      </Link>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">{acc.industry ?? '—'}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex h-6 w-6 items-center justify-center rounded-md text-xs font-bold ${
                        acc.rank === 'S'
                          ? 'bg-amber-100 text-amber-800'
                          : acc.rank === 'A'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {acc.rank}
                    </span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-right text-xs text-slate-600">
                    {acc.monthlyVisitTarget ? `月 ${acc.monthlyVisitTarget} 回` : '—'}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-right text-xs text-slate-600">
                    {acc._count.contacts}名 / {acc._count.opportunities}件
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-xs text-slate-600">
                    {acc.owner?.name ?? '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="新規取引先登録">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">取引先名 *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0b5cab] focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">英語表記</label>
              <input
                value={form.nameEn}
                onChange={(e) => setForm({ ...form, nameEn: e.target.value })}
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
              <label className="mb-1 block text-xs font-medium text-slate-700">ランク</label>
              <select
                value={form.rank}
                onChange={(e) => setForm({ ...form, rank: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0b5cab] focus:outline-none"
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
                placeholder="例: 2"
                value={form.monthlyVisitTarget}
                onChange={(e) => setForm({ ...form, monthlyVisitTarget: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0b5cab] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">親取引先（グループ）</label>
              <select
                value={form.parentAccountId}
                onChange={(e) => setForm({ ...form, parentAccountId: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0b5cab] focus:outline-none"
              >
                <option value="">なし</option>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">主幹担当</label>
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
              <label className="mb-1 block text-xs font-medium text-slate-700">電話番号</label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0b5cab] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">住所</label>
              <input
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0b5cab] focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">概要・メモ</label>
              <textarea
                rows={3}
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
              登録する
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
