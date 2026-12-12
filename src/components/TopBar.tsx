import React from 'react';
import { Download } from 'lucide-react';
import { GoogleColoredDork } from './AsciiBanner';

export type ActiveTab = 'workbench' | 'catalog' | 'manifest' | 'python';

interface TopBarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  stagedCount: number;
  onDownloadCli: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onSelectTab,
  stagedCount,
  onDownloadCli,
}) => {
  const navItems: { id: ActiveTab; label: string }[] = [
    { id: 'workbench', label: 'Workbench' },
    { id: 'catalog', label: 'Dork Catalog' },
    {
      id: 'manifest',
      label: stagedCount > 0 ? `Retrieval Queue (${stagedCount})` : 'Retrieval Queue',
    },
    { id: 'python', label: 'Python CLI' },
  ];

  return (
    <header className="sticky top-0 z-30 bg-[#0B0E14]/95 backdrop-blur-sm border-b border-[#232A3B]">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('workbench')}
          className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 36 18"
            className="w-7 h-3.5 text-amber-400 shrink-0"
            fill="currentColor"
          >
            <path d="M18 16.5c-2.2-3.3-5.2-4.4-8.4-2.8-1.4-2.4-3.7-3.4-6.8-2.6C4.2 8.3 4.8 5.2 4 2.5c2.6 2.3 5.5 3.4 9.5 3.1L15 2.5l1.4 2.4h3.2L21 2.5l1.5 3.1c4 .3 6.9-.8 9.5-3.1-.8 2.7-.2 5.8 1.2 8.6-3.1-.8-5.4.2-6.8 2.6-3.2-1.6-6.2-.5-8.4 2.8z" />
          </svg>
          <span>
            The <GoogleColoredDork /> Knight
          </span>
        </button>

        {/* Zone 2: 4 Single-line Navigation Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium"
        >
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`py-1 whitespace-nowrap shrink-0 transition-colors duration-150 border-b-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                  isActive
                    ? 'text-slate-100 border-amber-400'
                    : 'text-slate-400 border-transparent hover:text-slate-200 hover:border-slate-600'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary CTA */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onDownloadCli}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-400 text-[#0B0E14] text-xs font-semibold hover:bg-amber-300 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span>Download dork_knight.py</span>
          </button>
        </div>
      </div>

      {/* Compact mobile nav bar */}
      <div className="md:hidden border-t border-[#1C2230] px-4 py-2 flex items-center gap-4 overflow-x-auto">
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`text-xs font-medium whitespace-nowrap shrink-0 py-1 border-b-2 ${
                isActive
                  ? 'text-slate-100 border-amber-400'
                  : 'text-slate-400 border-transparent'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </header>
  );
};
