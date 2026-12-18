'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { TrendingUp, Lock, Mail, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/components/AuthContext';
import { useI18n } from '@/lib/i18n';

const DEMO_ACCOUNTS = [
  {
    label: '管理者 (ADMIN)',
    name: '田中 健太',
    email: 'k.tanaka@example-corp.jp',
    role: 'ADMIN',
    desc: '全操作・削除・ユーザー権限管理',
  },
  {
    label: 'マネージャー (MANAGER)',
    name: '佐藤 美咲',
    email: 'm.sato@example-corp.jp',
    role: 'MANAGER',
    desc: '全操作・レコード削除可能',
  },
  {
    label: '営業担当 (SALES)',
    name: '鈴木 大輔',
    email: 'd.suzuki@example-corp.jp',
    role: 'SALES',
    desc: '閲覧・登録・編集（削除制限）',
  },
];

export default function LoginPage() {
  const router = useRouter();
  const { refreshUser } = useAuth();
  const { locale, setLocale, t } = useI18n();
  const [email, setEmail] = useState('k.tanaka@example-corp.jp');
  const [password, setPassword] = useState('password123');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'ログインに失敗しました');
        return;
      }
      await refreshUser();
      router.replace('/');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f4f6f9] p-4">
      <div className="w-full max-w-md space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0b5cab] text-white shadow-sm">
              <TrendingUp className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900">Zeta SFA</h1>
              <p className="text-xs text-slate-500">Sales & CRM Cloud</p>
            </div>
          </div>

          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setLocale('ja')}
              className={`rounded-md px-2.5 py-1 font-medium ${
                locale === 'ja' ? 'bg-slate-900 text-white' : 'text-slate-600'
              }`}
            >
              JA
            </button>
            <button
              type="button"
              onClick={() => setLocale('en')}
              className={`rounded-md px-2.5 py-1 font-medium ${
                locale === 'en' ? 'bg-slate-900 text-white' : 'text-slate-600'
              }`}
            >
              EN
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900">{t('auth.login')}</h2>
          <p className="mt-1 text-xs text-slate-500">
            {locale === 'ja'
              ? '登録済みのメールアドレスとパスワードでサインインしてください'
              : 'Sign in with your account email and password'}
          </p>

          <form onSubmit={handleLogin} className="mt-5 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Email</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-[#0b5cab] focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Password</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-[#0b5cab] focus:outline-none"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-[#0b5cab] py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#084887] disabled:opacity-50"
            >
              {submitting ? '...' : t('auth.login')}
            </button>
          </form>

          <div className="mt-6 border-t border-slate-100 pt-4">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <ShieldCheck className="h-3.5 w-3.5 text-[#0b5cab]" />
              {t('auth.demoHint')} (Pass: <code className="text-slate-700">password123</code>)
            </div>
            <div className="space-y-1.5">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword('password123');
                  }}
                  className="flex w-full items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-left text-xs transition-colors hover:border-[#0b5cab] hover:bg-blue-50/40"
                >
                  <div>
                    <div className="font-semibold text-slate-800">
                      {acc.name}{' '}
                      <span className="ml-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                        {acc.role}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500">{acc.desc}</div>
                  </div>
                  <span className="text-[11px] font-medium text-[#0b5cab]">選択</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
