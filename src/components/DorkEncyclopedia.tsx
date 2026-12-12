import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Check, Copy, ExternalLink, Search } from 'lucide-react';
import {
  DORK_CATEGORIES,
  DORK_TEMPLATES,
  GOOGLE_OPERATORS,
} from '../data/dorkCatalog';
import { buildGoogleSearchUrl, normalizeDomain } from '../utils/dorkEngine';

interface DorkEncyclopediaProps {
  domain: string;
  onDomainChange: (domain: string) => void;
  onLoadPresetInWorkbench: (categoryId: string, flag?: string) => void;
}

export const DorkEncyclopedia: React.FC<DorkEncyclopediaProps> = ({
  domain,
  onDomainChange,
  onLoadPresetInWorkbench,
}) => {
  const [section, setSection] = useState<'techniques' | 'operators'>('techniques');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedOpGroup, setSelectedOpGroup] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const cleanDomain = normalizeDomain(domain) || 'example.com';

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // Ignore clipboard failures
    }
  };

  const filteredTemplates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return DORK_TEMPLATES.filter((tpl) => {
      if (selectedCategory !== 'all' && tpl.categoryId !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        tpl.name.toLowerCase().includes(q) ||
        tpl.template.toLowerCase().includes(q) ||
        tpl.description.toLowerCase().includes(q) ||
        tpl.auditPurpose.toLowerCase().includes(q)
      );
    });
  }, [selectedCategory, searchQuery]);

  const filteredOperators = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return GOOGLE_OPERATORS.filter((op) => {
      if (selectedOpGroup !== 'all' && op.category !== selectedOpGroup) {
        return false;
      }
      if (!q) return true;
      return (
        op.operator.toLowerCase().includes(q) ||
        op.summary.toLowerCase().includes(q) ||
        op.example.toLowerCase().includes(q)
      );
    });
  }, [selectedOpGroup, searchQuery]);

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <section className="bg-[#111620] border border-[#232A3B] rounded-lg p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1
              className="text-xl font-bold text-slate-100"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Google Dorking Techniques &amp; Operator Catalog
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Complete reference of 22 Google search operators and 12 bug bounty &amp; defensive OSINT audit suites.
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#0B0E14] border border-[#232A3B] rounded-lg self-start">
            <button
              type="button"
              onClick={() => setSection('techniques')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                section === 'techniques'
                  ? 'bg-amber-400 text-[#0B0E14] font-semibold'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              Bug Bounty Suites ({DORK_TEMPLATES.length})
            </button>
            <button
              type="button"
              onClick={() => setSection('operators')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                section === 'operators'
                  ? 'bg-amber-400 text-[#0B0E14] font-semibold'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              Search Operators ({GOOGLE_OPERATORS.length})
            </button>
          </div>
        </div>

        {/* Search & Target Domain Preview Bar */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-2 border-t border-[#1E2534]">
          <div className="md:col-span-7 relative">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                section === 'techniques'
                  ? 'Filter dorks by technique, operator, or audit goal...'
                  : 'Filter operators by syntax or behavior...'
              }
              className="w-full pl-9 pr-3 py-2 rounded-md bg-[#0B0E14] border border-[#232A3B] text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
            />
          </div>
          <div className="md:col-span-5 flex items-center gap-2">
            <label
              htmlFor="catalog-domain-preview"
              className="text-xs text-slate-400 whitespace-nowrap shrink-0"
            >
              Preview Domain:
            </label>
            <input
              id="catalog-domain-preview"
              type="text"
              value={domain}
              onChange={(e) => onDomainChange(e.target.value)}
              placeholder="example.com"
              className="flex-1 px-3 py-2 rounded-md bg-[#0B0E14] border border-[#232A3B] text-sm font-mono text-slate-100 focus:outline-none focus:border-amber-400"
            />
          </div>
        </div>

        {/* Category Filter Buttons */}
        {section === 'techniques' ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                selectedCategory === 'all'
                  ? 'bg-[#1D2536] text-amber-300 border border-amber-400/50'
                  : 'bg-[#0B0E14] text-slate-400 border border-[#232A3B] hover:text-slate-200'
              }`}
            >
              All Categories
            </button>
            {DORK_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  selectedCategory === cat.id
                    ? 'bg-[#1D2536] text-amber-300 border border-amber-400/50'
                    : 'bg-[#0B0E14] text-slate-400 border border-[#232A3B] hover:text-slate-200'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-1.5">
            {['all', 'Scope & Location', 'Content & Title', 'Files & Links', 'Boolean & Temporal'].map(
              (group) => (
                <button
                  key={group}
                  type="button"
                  onClick={() => setSelectedOpGroup(group)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    selectedOpGroup === group
                      ? 'bg-[#1D2536] text-amber-300 border border-amber-400/50'
                      : 'bg-[#0B0E14] text-slate-400 border border-[#232A3B] hover:text-slate-200'
                  }`}
                >
                  {group === 'all' ? 'All Operator Groups' : group}
                </button>
              )
            )}
          </div>
        )}
      </section>

      {/* Content List */}
      {section === 'techniques' ? (
        <div className="bg-[#111620] border border-[#232A3B] rounded-lg divide-y divide-[#1C2230]">
          {filteredTemplates.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-400">
              No dork techniques matched your filter. Try clearing your search term.
            </div>
          ) : (
            filteredTemplates.map((tpl) => {
              const liveQuery = tpl.template.replace(/\{domain\}/g, cleanDomain);
              const cat = DORK_CATEGORIES.find((c) => c.id === tpl.categoryId);
              return (
                <div key={tpl.id} className="p-5 hover:bg-[#151B28] transition-colors space-y-2.5">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                        <h3 className="text-sm font-semibold text-slate-100">{tpl.name}</h3>
                        <span aria-hidden="true">·</span>
                        <span>{cat?.name}</span>
                        <span aria-hidden="true">·</span>
                        <span>{tpl.risk}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-amber-400">-p {tpl.categoryId}</span>
                      </div>
                      <p className="text-xs text-slate-400">{tpl.description}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleCopy(tpl.id, liveQuery)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#0B0E14] border border-[#232A3B] text-xs text-slate-200 hover:border-slate-500 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        {copiedId === tpl.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy Dork</span>
                          </>
                        )}
                      </button>

                      <a
                        href={buildGoogleSearchUrl(liveQuery)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#182030] border border-[#2A3347] text-xs text-slate-100 hover:border-amber-400 transition-colors whitespace-nowrap shrink-0"
                      >
                        <ExternalLink className="w-3.5 h-3.5 text-amber-400" />
                        <span>Search on Google</span>
                      </a>

                      <button
                        type="button"
                        onClick={() => onLoadPresetInWorkbench(tpl.categoryId)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-amber-400 text-[#0B0E14] text-xs font-semibold hover:bg-amber-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <span>Load Suite</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="font-mono text-xs text-sky-300 bg-[#0B0E14] border border-[#1E2534] rounded px-3 py-2 overflow-x-auto">
                    {liveQuery}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div className="text-slate-300">
                      <span className="text-slate-500 font-medium">Audit Purpose: </span>
                      {tpl.auditPurpose}
                    </div>
                    <div className="text-slate-300">
                      <span className="text-slate-500 font-medium">Defensive Remediation: </span>
                      {tpl.remediation}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : (
        <div className="bg-[#111620] border border-[#232A3B] rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#232A3B] bg-[#0D1119] text-xs text-slate-400">
                  <th className="py-3 px-4 font-medium">Operator</th>
                  <th className="py-3 px-4 font-medium">Group</th>
                  <th className="py-3 px-4 font-medium">Behavior &amp; Notes</th>
                  <th className="py-3 px-4 font-medium">Live Example</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1C2230] text-xs">
                {filteredOperators.map((op) => {
                  const adaptedExample = op.example.replace(/example\.com/g, cleanDomain);
                  return (
                    <tr key={op.id} className="hover:bg-[#151B28] transition-colors">
                      <td className="py-3 px-4 font-mono font-semibold text-amber-300 whitespace-nowrap">
                        {op.operator}
                      </td>
                      <td className="py-3 px-4 text-slate-400 whitespace-nowrap">
                        {op.category}
                      </td>
                      <td className="py-3 px-4 text-slate-300 max-w-md">
                        <div className="font-medium text-slate-100">{op.summary}</div>
                        <div className="text-slate-400 mt-0.5">{op.notes}</div>
                      </td>
                      <td className="py-3 px-4 font-mono text-sky-300 whitespace-nowrap">
                        {adaptedExample}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleCopy(op.id, adaptedExample)}
                            className="px-2.5 py-1 rounded bg-[#0B0E14] border border-[#232A3B] text-slate-200 hover:border-slate-500 cursor-pointer"
                          >
                            {copiedId === op.id ? 'Copied' : 'Copy'}
                          </button>
                          <a
                            href={buildGoogleSearchUrl(adaptedExample)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1 rounded bg-[#182030] border border-[#2A3347] text-slate-100 hover:border-amber-400"
                          >
                            Search
                          </a>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
