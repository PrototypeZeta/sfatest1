'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';

export type Locale = 'ja' | 'en';

const DICTIONARY: Record<Locale, Record<string, string>> = {
  ja: {
    'nav.dashboard': 'ダッシュボード',
    'nav.leads': 'リード',
    'nav.accounts': '取引先',
    'nav.contacts': '取引先責任者',
    'nav.opportunities': '商談',
    'nav.activities': '活動履歴',
    'nav.quotes': '見積り',
    'nav.products': '製品マスタ',
    'nav.import': 'データ取込 (Excel/CSV)',
    'nav.insights': 'AI 拡販・収益分析',
    'nav.users': 'ユーザー・権限管理',
    'nav.samples': 'サンプルドキュメント',
    'search.placeholder': '取引先・商談・担当者・リードを横断検索...',
    'search.empty': '一致するレコードが見つかりません',
    'auth.login': 'ログイン',
    'auth.logout': 'ログアウト',
    'auth.demoHint': 'デモアカウント（ワンクリック入力）',
    'common.create': '新規登録',
    'common.edit': '編集',
    'common.delete': '削除',
    'common.save': '保存する',
    'common.cancel': 'キャンセル',
    'common.exportCsv': 'CSV出力',
    'common.loading': '読み込み中...',
    'dashboard.title': '営業ダッシュボード',
    'dashboard.subtitle': 'パイプライン状況・ステージ別推移・担当者別パフォーマンスをリアルタイムに集計',
    'dashboard.viewPipeline': '商談パイプラインを見る',
    'dashboard.kpi.openPipeline': '進行中パイプライン総額',
    'dashboard.kpi.weighted': '加重予測金額（確度考慮）',
    'dashboard.kpi.won': '受注確定金額',
    'dashboard.kpi.leadsAccounts': 'アクティブリード / 取引先',
    'role.ADMIN': '管理者 (ADMIN)',
    'role.MANAGER': 'マネージャー (MANAGER)',
    'role.SALES': '営業担当 (SALES)',
  },
  en: {
    'nav.dashboard': 'Dashboard',
    'nav.leads': 'Leads',
    'nav.accounts': 'Accounts',
    'nav.contacts': 'Contacts',
    'nav.opportunities': 'Opportunities',
    'nav.activities': 'Activities',
    'nav.quotes': 'Quotes',
    'nav.products': 'Products',
    'nav.import': 'Import (Excel/CSV)',
    'nav.insights': 'AI Sales Insights',
    'nav.users': 'Users & Roles',
    'nav.samples': 'Sample Docs',
    'search.placeholder': 'Search accounts, opportunities, contacts, leads...',
    'search.empty': 'No matching records found',
    'auth.login': 'Sign In',
    'auth.logout': 'Sign Out',
    'auth.demoHint': 'Demo Accounts (One-click fill)',
    'common.create': 'New',
    'common.edit': 'Edit',
    'common.delete': 'Delete',
    'common.save': 'Save',
    'common.cancel': 'Cancel',
    'common.exportCsv': 'Export CSV',
    'common.loading': 'Loading...',
    'dashboard.title': 'Sales Dashboard',
    'dashboard.subtitle': 'Real-time pipeline metrics, stage distribution, and rep performance',
    'dashboard.viewPipeline': 'Open Pipeline',
    'dashboard.kpi.openPipeline': 'Open Pipeline Total',
    'dashboard.kpi.weighted': 'Weighted Forecast',
    'dashboard.kpi.won': 'Closed Won Revenue',
    'dashboard.kpi.leadsAccounts': 'Active Leads / Accounts',
    'role.ADMIN': 'Admin',
    'role.MANAGER': 'Manager',
    'role.SALES': 'Sales Rep',
  },
};

interface I18nContextValue {
  locale: Locale;
  setLocale: (loc: Locale) => void;
  t: (key: string, fallback?: string) => string;
}

const I18nContext = createContext<I18nContextValue>({
  locale: 'ja',
  setLocale: () => {},
  t: (k, fb) => fb ?? k,
});

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>('ja');

  useEffect(() => {
    const saved = localStorage.getItem('zeta_sfa_locale');
    if (saved === 'ja' || saved === 'en') {
      setLocaleState(saved);
    }
  }, []);

  const setLocale = (loc: Locale) => {
    setLocaleState(loc);
    localStorage.setItem('zeta_sfa_locale', loc);
  };

  const t = (key: string, fallback?: string) => {
    return DICTIONARY[locale][key] ?? DICTIONARY.ja[key] ?? fallback ?? key;
  };

  return (
    <I18nContext.Provider value={{ locale, setLocale, t }}>{children}</I18nContext.Provider>
  );
}

export function useI18n() {
  return useContext(I18nContext);
}
