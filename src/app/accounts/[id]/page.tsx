'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Building2, Globe, Phone, MapPin, Star } from 'lucide-react';
import {
  formatCurrency,
  formatDate,
  getActivityTypeLabel,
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
}

export default function AccountDetailPage() {
  const params = useParams<{ id: string }>();
  const [account, setAccount] = useState<AccountDetail | null>(null);
  const [tab, setTab] = useState<'opportunities' | 'contacts' | 'activities' | 'quotes'>(
    'opportunities'
  );

  useEffect(() => {
    if (!params?.id) return;
    fetch(`/api/accounts/${params.id}`)
      .then((res) => res.json())
      .then((data) => setAccount(data));
  }, [params?.id]);

  if (!account) {
    return <div className="p-8 text-center text-sm text-slate-500">読み込み中...</div>;
  }

  return (
    <div className="space-y-5">
      <Link
        href="/accounts"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        取引先一覧に戻る
      </Link>

      {/* Salesforce-style Record Highlights Panel */}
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
        <div className="flex border-b border-slate-200 px-4">
          {[
            { key: 'opportunities', label: `商談 (${account.opportunities.length})` },
            { key: 'contacts', label: `取引先責任者 (${account.contacts.length})` },
            { key: 'activities', label: `活動履歴 (${account.activities.length})` },
            { key: 'quotes', label: `見積り (${account.quotes.length})` },
          ].map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key as typeof tab)}
              className={`border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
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
                  return (
                    <div key={opp.id} className="flex items-center justify-between py-3">
                      <div>
                        <Link
                          href={`/opportunities/${opp.id}`}
                          className="font-medium text-slate-900 hover:text-[#0b5cab]"
                        >
                          {opp.name}
                        </Link>
                        <div className="text-xs text-slate-400">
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
        </div>
      </div>
    </div>
  );
}
