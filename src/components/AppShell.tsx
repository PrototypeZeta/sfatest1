'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  UserPlus,
  Building2,
  Users,
  Briefcase,
  CalendarClock,
  FileText,
  Package,
  Search,
  Menu,
  X,
  TrendingUp,
} from 'lucide-react';

const NAV_ITEMS = [
  { href: '/', label: 'ダッシュボード', icon: LayoutDashboard },
  { href: '/leads', label: 'リード', icon: UserPlus },
  { href: '/accounts', label: '取引先', icon: Building2 },
  { href: '/contacts', label: '取引先責任者', icon: Users },
  { href: '/opportunities', label: '商談', icon: Briefcase },
  { href: '/activities', label: '活動履歴', icon: CalendarClock },
  { href: '/quotes', label: '見積り', icon: FileText },
  { href: '/products', label: '製品マスタ', icon: Package },
];

interface SearchResult {
  accounts: Array<{ id: string; code: string; name: string; industry?: string }>;
  opportunities: Array<{
    id: string;
    code: string;
    name: string;
    account?: { name: string };
  }>;
  contacts: Array<{
    id: string;
    lastName: string;
    firstName: string;
    account?: { id: string; name: string };
  }>;
  leads: Array<{ id: string; company: string; lastName: string; firstName: string }>;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!query.trim()) {
      setResults(null);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query.trim())}`);
        if (res.ok) {
          const data = await res.json();
          setResults(data);
          setSearchOpen(true);
        }
      } catch {
        // ignore transient errors
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [query]);

  const totalHits = results
    ? results.accounts.length +
      results.opportunities.length +
      results.contacts.length +
      results.leads.length
    : 0;

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <div className="min-h-screen flex bg-[#f4f6f9] text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-60 lg:flex-col lg:fixed lg:inset-y-0 bg-slate-900 text-slate-200 border-r border-slate-800">
        <div className="flex h-14 items-center gap-2.5 px-5 border-b border-slate-800">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0b5cab] text-white">
            <TrendingUp className="h-4 w-4" />
          </div>
          <div>
            <div className="text-sm font-semibold tracking-tight text-white">Zeta SFA</div>
            <div className="text-[11px] text-slate-400">Sales & CRM Cloud</div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#0b5cab] text-white shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-800 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-700 text-xs font-semibold text-white">
              田中
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-white">田中 健太</p>
              <p className="truncate text-[11px] text-slate-400">営業第一部 / Manager</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-64 flex-col bg-slate-900 text-slate-200">
            <div className="flex h-14 items-center justify-between px-4 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[#0b5cab] text-white">
                  <TrendingUp className="h-4 w-4" />
                </div>
                <span className="text-sm font-semibold text-white">Zeta SFA</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium ${
                      active
                        ? 'bg-[#0b5cab] text-white'
                        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex flex-1 flex-col lg:pl-60 min-w-0">
        {/* Global Topbar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 lg:px-6">
          <div className="flex items-center gap-3 flex-1 max-w-xl">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="メニューを開く"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="relative flex-1" ref={searchRef}>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onFocus={() => query.trim() && setSearchOpen(true)}
                placeholder="取引先・商談・担当者・リードを横断検索..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0b5cab] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0b5cab]/15"
              />

              {searchOpen && results && (
                <div className="absolute left-0 right-0 top-full mt-1.5 max-h-96 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg p-2 z-50">
                  {totalHits === 0 ? (
                    <div className="px-3 py-4 text-center text-xs text-slate-500">
                      一致するレコードが見つかりません
                    </div>
                  ) : (
                    <div className="space-y-2 text-sm">
                      {results.accounts.length > 0 && (
                        <div>
                          <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                            取引先
                          </div>
                          {results.accounts.map((a) => (
                            <button
                              key={a.id}
                              type="button"
                              onClick={() => {
                                setSearchOpen(false);
                                setQuery('');
                                router.push(`/accounts/${a.id}`);
                              }}
                              className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-slate-100"
                            >
                              <span className="font-medium text-slate-800">{a.name}</span>
                              <span className="text-xs text-slate-400">{a.code}</span>
                            </button>
                          ))}
                        </div>
                      )}
                      {results.opportunities.length > 0 && (
                        <div>
                          <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                            商談
                          </div>
                          {results.opportunities.map((o) => (
                            <button
                              key={o.id}
                              type="button"
                              onClick={() => {
                                setSearchOpen(false);
                                setQuery('');
                                router.push(`/opportunities/${o.id}`);
                              }}
                              className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-slate-100"
                            >
                              <span className="truncate font-medium text-slate-800">{o.name}</span>
                              <span className="ml-2 shrink-0 text-xs text-slate-400">{o.code}</span>
                            </button>
                          ))}
                        </div>
                      )}
                      {results.leads.length > 0 && (
                        <div>
                          <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                            リード
                          </div>
                          {results.leads.map((l) => (
                            <button
                              key={l.id}
                              type="button"
                              onClick={() => {
                                setSearchOpen(false);
                                setQuery('');
                                router.push('/leads');
                              }}
                              className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-slate-100"
                            >
                              <span className="font-medium text-slate-800">{l.company}</span>
                              <span className="text-xs text-slate-400">
                                {l.lastName} {l.firstName}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="hidden sm:inline rounded-md bg-slate-100 px-2.5 py-1 font-medium text-slate-600">
              FY2026 Q4
            </span>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 lg:p-6 min-w-0">{children}</main>
      </div>
    </div>
  );
}
