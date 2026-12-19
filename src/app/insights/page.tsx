'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  TrendingUp,
  AlertTriangle,
  Target,
  Send,
  RefreshCw,
  ArrowUpRight,
  ShieldAlert,
  Lightbulb,
  DollarSign,
} from 'lucide-react';
import { useAuth } from '@/components/AuthContext';
import { formatCurrency } from '@/lib/constants';

interface InsightCard {
  title: string;
  category: 'EXPANSION' | 'REVENUE' | 'RISK';
  impactLabel: string;
  detail: string;
  action: string;
  opportunityId?: string;
  accountId?: string;
}

interface PriorityAction {
  rank: number;
  title: string;
  ownerName: string;
  targetName: string;
  opportunityId?: string;
  accountId?: string;
  expectedImpact: string;
  reason: string;
}

interface SalesInsightsPayload {
  mode: 'gemini' | 'analytics';
  generatedAt: string;
  executiveSummary: string;
  metrics: {
    openPipeline: number;
    weightedForecast: number;
    massProdPipeline: number;
    underVisitedTargets: number;
    priceGapQuotesCount: number;
  };
  expansionOpportunities: InsightCard[];
  revenueLevers: InsightCard[];
  priorityActions: PriorityAction[];
  answer?: string;
}

const PRESET_QUESTIONS = [
  '今期の受注額をあと2,000万円積み上げるには、どの案件を優先して攻めるべき？',
  '量産化案件やグループ企業間のクロスセルで、最も有望な拡販の糸口は？',
  '今月の目標訪問回数が未達でフォローが必要な重点案件を教えて',
];

const SESSION_CACHE_KEY = 'zeta_sfa_sales_insights_v1';

export default function InsightsPage() {
  const { canDelete } = useAuth(); // ADMIN or MANAGER
  const [data, setData] = useState<SalesInsightsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState<string>('');
  const [asking, setAsking] = useState(false);

  const loadCached = useCallback(async () => {
    // Show browser-cached snapshot immediately if present
    try {
      const saved = sessionStorage.getItem(SESSION_CACHE_KEY);
      if (saved) {
        setData(JSON.parse(saved));
        setLoading(false);
      }
    } catch {
      // ignore storage errors
    }

    try {
      const res = await fetch('/api/ai/sales-insights', { method: 'GET' });
      if (res.ok) {
        const json = await res.json();
        setData(json);
        try {
          sessionStorage.setItem(SESSION_CACHE_KEY, JSON.stringify(json));
        } catch {
          // ignore
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const runRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetch('/api/ai/sales-insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      if (res.ok) {
        const json = await res.json();
        setData(json);
        try {
          sessionStorage.setItem(SESSION_CACHE_KEY, JSON.stringify(json));
        } catch {
          // ignore
        }
      }
    } finally {
      setRefreshing(false);
    }
  }, []);

  const runQuestion = useCallback(async (q: string) => {
    setAsking(true);
    try {
      const res = await fetch('/api/ai/sales-insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q }),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.answer) setAnswer(json.answer);
      }
    } finally {
      setAsking(false);
    }
  }, []);

  useEffect(() => {
    if (canDelete) {
      loadCached();
    } else {
      setLoading(false);
    }
  }, [canDelete, loadCached]);

  if (!canDelete) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-800 flex items-center gap-3">
        <ShieldAlert className="h-5 w-5 shrink-0" />
        この画面は管理者（ADMIN）およびマネージャー（MANAGER）ロール専用です。個別商談のAI攻略アドバイスは各商談詳細画面からご利用いただけます。
      </div>
    );
  }

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;
    await runQuestion(question.trim());
  };

  const formattedUpdatedAt = data?.generatedAt
    ? new Date(data.generatedAt).toLocaleString('ja-JP', {
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
    : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              AI 拡販・収益向上インサイト
            </h1>
            {data && (
              <span className="rounded-md border border-sky-200 bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-[#0b5cab]">
                {data.mode === 'gemini' ? 'Gemini AI Engine' : 'Real-Time Analytics Engine'}
              </span>
            )}
            {formattedUpdatedAt && (
              <span className="text-xs text-slate-400">最終分析: {formattedUpdatedAt}</span>
            )}
          </div>
          <p className="text-sm text-slate-500">
            保存済みの最新レポートを即座に表示します。最新商談を反映したいときは右のボタンからAI再分析を実行してください
          </p>
        </div>
        <button
          type="button"
          disabled={loading || refreshing}
          onClick={runRefresh}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0b5cab] px-3.5 py-2 text-sm font-medium text-white shadow-xs hover:bg-[#084887] disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'AI再分析中...' : '最新データでAI再分析'}
        </button>
      </div>

      {loading || !data ? (
        <div className="space-y-4">
          <div className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white" />
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white" />
            <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white" />
          </div>
        </div>
      ) : (
        <>
          {/* Executive Summary Banner */}
          <section className="rounded-xl border border-sky-200 bg-gradient-to-br from-white to-sky-50/60 p-5 shadow-xs space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0b5cab] text-white">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">エグゼクティブAI総括</h2>
                <p className="mt-1 text-sm text-slate-700 leading-relaxed">
                  {data.executiveSummary}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 border-t border-sky-100 pt-4 sm:grid-cols-4">
              <div className="rounded-lg bg-white/90 p-3 border border-slate-200/80">
                <div className="text-[11px] font-medium text-slate-500">進行中パイプライン</div>
                <div className="mt-1 text-base font-bold text-slate-900">
                  {formatCurrency(data.metrics.openPipeline)}
                </div>
              </div>
              <div className="rounded-lg bg-white/90 p-3 border border-slate-200/80">
                <div className="text-[11px] font-medium text-slate-500">量産化案件規模</div>
                <div className="mt-1 text-base font-bold text-indigo-700">
                  {formatCurrency(data.metrics.massProdPipeline)}
                </div>
              </div>
              <div className="rounded-lg bg-white/90 p-3 border border-slate-200/80">
                <div className="text-[11px] font-medium text-slate-500">目標訪問 未達案件</div>
                <div className="mt-1 text-base font-bold text-amber-700">
                  {data.metrics.underVisitedTargets} 件
                </div>
              </div>
              <div className="rounded-lg bg-white/90 p-3 border border-slate-200/80">
                <div className="text-[11px] font-medium text-slate-500">単価ギャップ見積</div>
                <div className="mt-1 text-base font-bold text-rose-700">
                  {data.metrics.priceGapQuotesCount} 件
                </div>
              </div>
            </div>
          </section>

          {/* Ask AI Strategic Consultant */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Lightbulb className="h-4 w-4 text-amber-500" />
              マネージャー向け AI 戦略相談（自社DBデータ連動）
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_QUESTIONS.map((pq) => (
                <button
                  key={pq}
                  type="button"
                  disabled={asking}
                  onClick={() => {
                    setQuestion(pq);
                    runQuestion(pq);
                  }}
                  className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs text-slate-700 transition-colors hover:border-[#0b5cab] hover:bg-blue-50 hover:text-[#0b5cab]"
                >
                  {pq}
                </button>
              ))}
            </div>
            <form onSubmit={handleAsk} className="flex gap-2">
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="例：競合に勝って粗利率を落とさずに受注するための優先戦略は？"
                className="flex-1 rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-[#0b5cab] focus:outline-none"
              />
              <button
                type="submit"
                disabled={asking || !question.trim()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0b5cab] px-4 py-2 text-sm font-medium text-white hover:bg-[#084887] disabled:opacity-40"
              >
                <Send className="h-4 w-4" />
                {asking ? '分析中...' : 'AIに相談'}
              </button>
            </form>

            {answer && (
              <div className="rounded-lg border border-sky-200 bg-sky-50/50 p-4 text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
                {answer}
              </div>
            )}
          </section>

          {/* Two Columns: Expansion Clues vs Revenue Levers */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Expansion Opportunities */}
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <TrendingUp className="h-4 w-4 text-emerald-600" />
                  拡販への糸口（クロスセル・量産化アップセル）
                </h2>
              </div>
              <div className="space-y-3">
                {data.expansionOpportunities.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-slate-200 p-4 space-y-2 hover:border-emerald-300 transition-colors"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                        {item.impactLabel}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{item.detail}</p>
                    <div className="rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-800">
                      <span className="font-semibold text-[#0b5cab]">推奨アクション: </span>
                      {item.action}
                    </div>
                    {(item.opportunityId || item.accountId) && (
                      <div className="flex justify-end">
                        <Link
                          href={
                            item.opportunityId
                              ? `/opportunities/${item.opportunityId}`
                              : `/accounts/${item.accountId}`
                          }
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#0b5cab] hover:underline"
                        >
                          対象レコードを開く
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>

            {/* Revenue & Risk Levers */}
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <DollarSign className="h-4 w-4 text-amber-600" />
                  収益向上・取りこぼし防止の攻略ポイント
                </h2>
              </div>
              <div className="space-y-3">
                {data.revenueLevers.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    現在、目立った訪問未達や単価ギャップのリスクは検出されていません。
                  </p>
                ) : (
                  data.revenueLevers.map((item, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-slate-200 p-4 space-y-2 hover:border-amber-300 transition-colors"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                          {item.category === 'RISK' && (
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                          )}
                          {item.title}
                        </h3>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            item.category === 'RISK'
                              ? 'bg-amber-50 text-amber-800'
                              : 'bg-blue-50 text-[#0b5cab]'
                          }`}
                        >
                          {item.impactLabel}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">{item.detail}</p>
                      <div className="rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-800">
                        <span className="font-semibold text-[#0b5cab]">攻略ポイント: </span>
                        {item.action}
                      </div>
                      {(item.opportunityId || item.accountId) && (
                        <div className="flex justify-end">
                          <Link
                            href={
                              item.opportunityId
                                ? `/opportunities/${item.opportunityId}`
                                : `/accounts/${item.accountId}`
                            }
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#0b5cab] hover:underline"
                          >
                            対象レコードを開く
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>

          {/* Top 3 Priority Actions */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Target className="h-4 w-4 text-[#0b5cab]" />
              今すぐ打つべき優先アクション Top 3
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {data.priorityActions.map((act) => (
                <div
                  key={act.rank}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#0b5cab] text-xs font-bold text-white">
                        {act.rank}
                      </span>
                      <span className="text-xs font-bold text-slate-900">{act.expectedImpact}</span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">{act.title}</h3>
                    <div className="text-xs font-medium text-slate-600">
                      {act.targetName}
                      <span className="block text-[11px] text-slate-400">担当: {act.ownerName}</span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{act.reason}</p>
                  </div>
                  {act.opportunityId && (
                    <Link
                      href={`/opportunities/${act.opportunityId}`}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white py-1.5 text-xs font-semibold text-slate-700 hover:border-[#0b5cab] hover:text-[#0b5cab]"
                    >
                      商談詳細・AI攻略へ
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  )}
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
