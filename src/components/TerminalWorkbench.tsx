import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  FolderPlus,
  Play,
  Plus,
  RotateCcw,
  Terminal,
} from 'lucide-react';
import {
  DORK_CATEGORIES,
  FILETYPE_OPTIONS,
  StagedFile,
} from '../data/dorkCatalog';
import {
  BuilderConfig,
  DEFAULT_CONFIG,
  GeneratedQuery,
  buildCliCommandString,
  buildSampleDiscoveredFiles,
  extractFilenameFromUrl,
  generateDorkQueries,
  normalizeDomain,
  parseCliCommand,
} from '../utils/dorkEngine';
import { AsciiBanner, GoogleColoredDork } from './AsciiBanner';

interface TerminalLogEntry {
  id: string;
  command: string;
  lines: string[];
  tone: 'info' | 'success' | 'error';
  hasBanner?: boolean;
}

interface TerminalWorkbenchProps {
  config: BuilderConfig;
  onChangeConfig: (next: BuilderConfig) => void;
  stagedFiles: StagedFile[];
  onStageFiles: (files: StagedFile[]) => void;
  onRetrieveByIds: (ids: number[]) => void;
  onNavigateToManifest: () => void;
}

export const TerminalWorkbench: React.FC<TerminalWorkbenchProps> = ({
  config,
  onChangeConfig,
  stagedFiles,
  onStageFiles,
  onRetrieveByIds,
  onNavigateToManifest,
}) => {
  const [cliInput, setCliInput] = useState(
    'python3 dork_knight.py -d example.com -f pdf'
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [stagingQueryId, setStagingQueryId] = useState<string | null>(null);
  const [manualUrlInput, setManualUrlInput] = useState('');
  const [stageError, setStageError] = useState('');
  const [logs, setLogs] = useState<TerminalLogEntry[]>([
    {
      id: 'init-1',
      command: 'python3 dork_knight.py -d example.com -f pdf',
      hasBanner: true,
      tone: 'info',
      lines: [
        'Phase 1 — Discovery & Listing for example.com',
        'Generated query: site:example.com filetype:pdf',
        'No files were downloaded automatically. Stage discovered URLs or run `retrieve --list` in Phase 2.',
      ],
    },
  ]);

  const generatedQueries: GeneratedQuery[] = useMemo(
    () => generateDorkQueries(config),
    [config]
  );

  const liveCliCommand = useMemo(
    () => buildCliCommandString(config),
    [config]
  );

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const syncConfigFromVisual = (partial: Partial<BuilderConfig>) => {
    const next = { ...config, ...partial };
    onChangeConfig(next);
    setCliInput(buildCliCommandString(next));
  };

  const handleRunVisualDiscovery = () => {
    const cleanDomain = normalizeDomain(config.domain) || 'example.com';
    const nextConfig = { ...config, domain: cleanDomain };
    onChangeConfig(nextConfig);
    const cmdStr = buildCliCommandString(nextConfig);
    setCliInput(cmdStr);

    const queries = generateDorkQueries(nextConfig);
    setLogs((prev) => [
      ...prev.slice(-7),
      {
        id: `log-${Date.now()}`,
        command: cmdStr,
        hasBanner: true,
        tone: 'success',
        lines: [
          `Phase 1 — Discovery & Listing for ${cleanDomain}`,
          `Generated ${queries.length} Google Dork quer${queries.length === 1 ? 'y' : 'ies'}.`,
          ...queries.slice(0, 4).map((q, idx) => `  [${String(idx + 1).padStart(2, '0')}] ${q.query}`),
          queries.length > 4 ? `  ... and ${queries.length - 4} more listed below.` : '',
          'Files are never auto-downloaded in Phase 1. Stage discovered URLs below for Phase 2 retrieval.',
        ].filter(Boolean),
      },
    ]);
  };

  const handleTerminalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = cliInput.trim();
    if (!raw) return;

    const parsed = parseCliCommand(raw);

    if (parsed.mode === 'clear') {
      setLogs([]);
      setCliInput('');
      return;
    }

    if (parsed.mode === 'help') {
      setLogs((prev) => [
        ...prev.slice(-7),
        {
          id: `log-${Date.now()}`,
          command: raw,
          hasBanner: true,
          tone: 'info',
          lines: [
            'Available Commands:',
            '  dork-knight -d <domain> -f <filetype>       List files for a filetype (Phase 1)',
            '  dork-knight -d <domain> -p <preset>         Run a specific bug bounty suite',
            '  dork-knight -d <domain> --all               Generate all 12 OSINT & dork suites',
            '  dork-knight retrieve --list                 Inspect staged URLs (Phase 2)',
            '  dork-knight retrieve --id 1,2               Download selected staged file IDs',
            '  clear                                       Clear terminal output',
          ],
        },
      ]);
      return;
    }

    if (parsed.mode === 'unknown') {
      setLogs((prev) => [
        ...prev.slice(-7),
        {
          id: `log-${Date.now()}`,
          command: raw,
          tone: 'error',
          lines: [parsed.error || 'Unrecognized command. Type `help` for syntax.'],
        },
      ]);
      return;
    }

    if (parsed.mode === 'retrieve') {
      if (parsed.retrieveAction === 'list') {
        if (stagedFiles.length === 0) {
          setLogs((prev) => [
            ...prev.slice(-7),
            {
              id: `log-${Date.now()}`,
              command: raw,
              tone: 'info',
              lines: [
                'Phase 2 — Retrieval Queue is empty.',
                'Stage discovered URLs from Phase 1 results or load sample PDFs to test retrieval.',
              ],
            },
          ]);
        } else {
          setLogs((prev) => [
            ...prev.slice(-7),
            {
              id: `log-${Date.now()}`,
              command: raw,
              tone: 'info',
              lines: [
                `Phase 2 — ${stagedFiles.length} Staged File(s) Ready for Retrieval:`,
                ...stagedFiles.map(
                  (f, idx) =>
                    `  [${String(idx + 1).padStart(2, '0')}] ${f.filename} (${f.extension}) · ${f.status}`
                ),
                'Run `dork-knight retrieve --id 1,2` or open Retrieval Queue tab.',
              ],
            },
          ]);
        }
        return;
      }

      if (parsed.retrieveAction === 'ids' && parsed.retrieveIds?.length) {
        onRetrieveByIds(parsed.retrieveIds);
        setLogs((prev) => [
          ...prev.slice(-7),
          {
            id: `log-${Date.now()}`,
            command: raw,
            tone: 'success',
            lines: [
              `Phase 2 — Triggered retrieval for file ID(s): ${parsed.retrieveIds?.join(', ')}`,
              'See Retrieval Queue tab for file status and manifest export.',
            ],
          },
        ]);
        return;
      }

      if (parsed.retrieveAction === 'all-docs') {
        const allIds = stagedFiles.map((_, idx) => idx + 1);
        onRetrieveByIds(allIds);
        setLogs((prev) => [
          ...prev.slice(-7),
          {
            id: `log-${Date.now()}`,
            command: raw,
            tone: 'success',
            lines: [
              `Phase 2 — Triggered retrieval for ${allIds.length} staged public document(s).`,
            ],
          },
        ]);
        return;
      }
    }

    // Phase 1 Discover mode from typed command
    const nextConfig: BuilderConfig = {
      ...config,
      domain: parsed.domain || config.domain || 'example.com',
      filetype: parsed.filetype ?? (parsed.preset ? 'none' : config.filetype),
      preset: parsed.preset ?? 'none',
      keyword: parsed.keyword ?? '',
      exclude: parsed.exclude ?? '',
      exactPhrase: parsed.exactPhrase ?? '',
      beforeDate: parsed.beforeDate ?? '',
      afterDate: parsed.afterDate ?? '',
    };
    onChangeConfig(nextConfig);
    const queries = generateDorkQueries(nextConfig);
    setLogs((prev) => [
      ...prev.slice(-7),
      {
        id: `log-${Date.now()}`,
        command: raw,
        hasBanner: true,
        tone: 'success',
        lines: [
          `Phase 1 — Discovery & Listing for ${nextConfig.domain}`,
          `Generated ${queries.length} Google Dork quer${queries.length === 1 ? 'y' : 'ies'}.`,
          ...queries.slice(0, 5).map((q, idx) => `  [${String(idx + 1).padStart(2, '0')}] ${q.query}`),
          'Zero auto-downloads performed. Review queries below and stage discovered URLs for Phase 2.',
        ],
      },
    ]);
  };

  const handleLoadSamples = () => {
    const cleanDomain = normalizeDomain(config.domain) || 'example.com';
    const samples = buildSampleDiscoveredFiles(cleanDomain, config.filetype);
    onStageFiles(samples);
    setLogs((prev) => [
      ...prev.slice(-7),
      {
        id: `log-${Date.now()}`,
        command: `stage-samples --domain ${cleanDomain} --filetype ${config.filetype}`,
        tone: 'success',
        lines: [
          `Staged ${samples.length} sample discovery URL(s) for ${cleanDomain} into Phase 2 Queue.`,
          'Switch to Retrieval Queue or run `dork-knight retrieve --list` to inspect.',
        ],
      },
    ]);
  };

  const handleStageManualUrl = (sourceQuery: string) => {
    setStageError('');
    const trimmed = manualUrlInput.trim();
    if (!trimmed) {
      setStageError('Enter a valid http:// or https:// URL found in your Google search.');
      return;
    }

    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        setStageError('Only http:// and https:// URLs are supported.');
        return;
      }
      const extMatch = parsed.pathname.split('.').pop()?.toLowerCase();
      const ext = extMatch && extMatch.length <= 6 && !extMatch.includes('/') ? extMatch : 'pdf';
      const newEntry: StagedFile = {
        id: `url-${Date.now()}`,
        url: trimmed,
        filename: extractFilenameFromUrl(trimmed, ext),
        extension: ext,
        domain: parsed.hostname,
        sourceQuery,
        discoveredAt: new Date().toISOString(),
        status: 'staged',
      };
      onStageFiles([newEntry]);
      setManualUrlInput('');
      setStagingQueryId(null);
    } catch {
      setStageError('Invalid URL format. Include https:// prefix.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Hero ASCII Banner */}
      <AsciiBanner />

      {/* Main 2-Column Split: Flag Builder + Interactive CLI Terminal */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Flag & Operator Builder */}
        <section className="lg:col-span-5 bg-[#111620] border border-[#232A3B] rounded-lg p-5 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-[#1E2534] pb-3">
              <div>
                <h2
                  className="text-base font-semibold text-slate-100"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Command Flag Builder
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Configure Phase 1 discovery flags without auto-downloading files.
                </p>
              </div>
              <button
                type="button"
                onClick={() => syncConfigFromVisual(DEFAULT_CONFIG)}
                className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200 px-2.5 py-1.5 rounded border border-[#232A3B] hover:border-slate-600 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            </div>

            {/* Domain (-d) */}
            <div>
              <label
                htmlFor="domain-input"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Target Domain <span className="font-mono text-amber-400">(-d)</span>
              </label>
              <input
                id="domain-input"
                type="text"
                value={config.domain}
                onChange={(e) => syncConfigFromVisual({ domain: e.target.value })}
                placeholder="example.com"
                className="w-full px-3 py-2 rounded-md bg-[#0B0E14] border border-[#232A3B] text-sm font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
            </div>

            {/* Filetype (-f) & Technique Suite (-p) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="filetype-select"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  Filetype <span className="font-mono text-amber-400">(-f)</span>
                </label>
                <select
                  id="filetype-select"
                  value={config.filetype}
                  onChange={(e) => syncConfigFromVisual({ filetype: e.target.value })}
                  className="w-full px-3 py-2 rounded-md bg-[#0B0E14] border border-[#232A3B] text-sm font-mono text-slate-100 focus:outline-none focus:border-amber-400"
                >
                  <option value="none">None (Preset only)</option>
                  <option value="all-docs">all-docs (PDF/Office/CSV)</option>
                  {FILETYPE_OPTIONS.map((ft) => (
                    <option key={ft.ext} value={ft.ext}>
                      {ft.ext} — {ft.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="preset-select"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  Dork Suite <span className="font-mono text-amber-400">(-p / --all)</span>
                </label>
                <select
                  id="preset-select"
                  value={config.preset}
                  onChange={(e) => syncConfigFromVisual({ preset: e.target.value })}
                  className="w-full px-3 py-2 rounded-md bg-[#0B0E14] border border-[#232A3B] text-sm font-mono text-slate-100 focus:outline-none focus:border-amber-400"
                >
                  <option value="none">Filetype Only</option>
                  <option value="all">All 12 Suites (--all)</option>
                  {DORK_CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.flag} — {cat.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Keyword (-k) & Exact Phrase (--exact) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="keyword-input"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  Keyword / Operator <span className="font-mono text-amber-400">(-k)</span>
                </label>
                <input
                  id="keyword-input"
                  type="text"
                  value={config.keyword}
                  onChange={(e) => syncConfigFromVisual({ keyword: e.target.value })}
                  placeholder='e.g. "annual" or inurl:v2'
                  className="w-full px-3 py-2 rounded-md bg-[#0B0E14] border border-[#232A3B] text-sm font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label
                  htmlFor="exact-input"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  Exact Phrase <span className="font-mono text-amber-400">(--exact)</span>
                </label>
                <input
                  id="exact-input"
                  type="text"
                  value={config.exactPhrase}
                  onChange={(e) => syncConfigFromVisual({ exactPhrase: e.target.value })}
                  placeholder="internal use only"
                  className="w-full px-3 py-2 rounded-md bg-[#0B0E14] border border-[#232A3B] text-sm font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>

            {/* Exclusions (-e) & Date Range */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label
                  htmlFor="exclude-input"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  Exclude <span className="font-mono text-amber-400">(-e)</span>
                </label>
                <input
                  id="exclude-input"
                  type="text"
                  value={config.exclude}
                  onChange={(e) => syncConfigFromVisual({ exclude: e.target.value })}
                  placeholder="www blog"
                  className="w-full px-3 py-2 rounded-md bg-[#0B0E14] border border-[#232A3B] text-sm font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                />
              </div>
              <div>
                <label
                  htmlFor="after-input"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  After Date
                </label>
                <input
                  id="after-input"
                  type="date"
                  value={config.afterDate}
                  onChange={(e) => syncConfigFromVisual({ afterDate: e.target.value })}
                  className="w-full px-2.5 py-2 rounded-md bg-[#0B0E14] border border-[#232A3B] text-xs font-mono text-slate-100 focus:outline-none focus:border-amber-400"
                />
              </div>
              <div>
                <label
                  htmlFor="before-input"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  Before Date
                </label>
                <input
                  id="before-input"
                  type="date"
                  value={config.beforeDate}
                  onChange={(e) => syncConfigFromVisual({ beforeDate: e.target.value })}
                  className="w-full px-2.5 py-2 rounded-md bg-[#0B0E14] border border-[#232A3B] text-xs font-mono text-slate-100 focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>

            {/* Proximity AROUND(N) */}
            <div>
              <span className="block text-xs font-medium text-slate-300 mb-1.5">
                Proximity Filter <span className="font-mono text-amber-400">(AROUND(N))</span>
              </span>
              <div className="grid grid-cols-12 gap-2">
                <input
                  type="text"
                  aria-label="Proximity first word"
                  value={config.aroundWordA}
                  onChange={(e) => syncConfigFromVisual({ aroundWordA: e.target.value })}
                  placeholder="word1"
                  className="col-span-5 px-3 py-2 rounded-md bg-[#0B0E14] border border-[#232A3B] text-xs font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                />
                <input
                  type="number"
                  min={1}
                  max={25}
                  aria-label="Proximity word distance"
                  value={config.aroundDistance}
                  onChange={(e) => syncConfigFromVisual({ aroundDistance: e.target.value })}
                  className="col-span-2 px-2 py-2 rounded-md bg-[#0B0E14] border border-[#232A3B] text-xs font-mono text-center text-slate-100 tabular-nums focus:outline-none focus:border-amber-400"
                />
                <input
                  type="text"
                  aria-label="Proximity second word"
                  value={config.aroundWordB}
                  onChange={(e) => syncConfigFromVisual({ aroundWordB: e.target.value })}
                  placeholder="word2"
                  className="col-span-5 px-3 py-2 rounded-md bg-[#0B0E14] border border-[#232A3B] text-xs font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>
          </div>

          {/* Primary Actions */}
          <div className="mt-5 pt-4 border-t border-[#1E2534] flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleRunVisualDiscovery}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-400 text-[#0B0E14] text-xs font-semibold hover:bg-amber-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Run Discovery</span>
            </button>

            <button
              type="button"
              onClick={handleLoadSamples}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#182030] border border-[#2A3347] text-slate-200 text-xs font-medium hover:bg-[#1F293D] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <FolderPlus className="w-3.5 h-3.5 text-amber-400" />
              <span>Stage Sample Results</span>
            </button>
          </div>
        </section>

        {/* Right: Interactive Command Terminal */}
        <section className="lg:col-span-7 bg-[#111620] border border-[#232A3B] rounded-lg flex flex-col overflow-hidden">
          {/* Terminal Top Strip */}
          <div className="px-4 py-3 border-b border-[#1E2534] flex items-center justify-between gap-4 bg-[#0D1119]">
            <div className="flex items-center gap-2 text-xs text-slate-300 font-medium">
              <Terminal className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Interactive Command Shell</span>
            </div>
            <button
              type="button"
              onClick={() => handleCopy('cli-str', liveCliCommand)}
              className="inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-amber-300 px-2.5 py-1 rounded border border-[#232A3B] hover:border-amber-400/50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {copiedId === 'cli-str' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Command</span>
                </>
              )}
            </button>
          </div>

          {/* Synchronized CLI Preview Bar */}
          <div className="px-4 py-2.5 bg-[#0B0E14] border-b border-[#1E2534] font-mono text-xs text-slate-300 overflow-x-auto whitespace-nowrap">
            <span className="text-amber-400 select-none">$ </span>
            <span>{liveCliCommand}</span>
          </div>

          {/* Scrollable Terminal Session Output */}
          <div className="flex-1 p-4 font-mono text-xs space-y-4 overflow-y-auto max-h-[340px] bg-[#0B0E14]/60">
            {logs.length === 0 ? (
              <p className="text-slate-500">
                Terminal cleared. Enter a command below or type <span className="text-slate-300">help</span>.
              </p>
            ) : (
              logs.map((entry) => (
                <div key={entry.id} className="space-y-1.5 border-b border-[#1A202E] pb-3 last:border-b-0">
                  <div className="text-slate-200">
                    <span className="text-amber-400">$ </span>
                    <span>{entry.command}</span>
                  </div>
                  {entry.hasBanner && (
                    <div className="text-[11px] text-slate-400 flex items-center gap-2 py-0.5">
                      <span className="text-amber-400">[BAT]</span>
                      <span className="text-slate-100 font-semibold">
                        THE <GoogleColoredDork /> KNIGHT
                      </span>
                      <span className="text-amber-400">[BAT]</span>
                    </div>
                  )}
                  <div
                    className={`space-y-0.5 leading-relaxed ${
                      entry.tone === 'error' ? 'text-red-400' : 'text-slate-300'
                    }`}
                  >
                    {entry.lines.map((line, idx) => (
                      <div key={idx} className="whitespace-pre-wrap break-all">
                        {line}
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Interactive Prompt Input */}
          <form
            onSubmit={handleTerminalSubmit}
            className="px-4 py-3 bg-[#0D1119] border-t border-[#1E2534] flex items-center gap-3"
          >
            <span className="font-mono text-xs text-amber-400 shrink-0 select-none">
              dork-knight&gt;
            </span>
            <input
              type="text"
              aria-label="Interactive CLI command prompt"
              value={cliInput}
              onChange={(e) => setCliInput(e.target.value)}
              placeholder="dork-knight -d domain.com -f pdf"
              className="flex-1 bg-transparent font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none"
            />
            <button
              type="submit"
              className="px-3 py-1.5 rounded bg-[#182030] border border-[#2A3347] text-xs font-medium text-slate-100 hover:border-amber-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Execute
            </button>
          </form>
        </section>
      </div>

      {/* Phase 1 Output Table: Generated Google Dork Queries */}
      <section className="bg-[#111620] border border-[#232A3B] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#1E2534] flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2
              className="text-base font-semibold text-slate-100"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Phase 1 Discovery Queries ({generatedQueries.length})
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Execute searches on Google first, then stage discovered document URLs for separate Phase 2 retrieval.
            </p>
          </div>
          <button
            type="button"
            onClick={onNavigateToManifest}
            className="text-xs font-medium text-amber-400 hover:text-amber-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Open Retrieval Queue ({stagedFiles.length} staged) →
          </button>
        </div>

        <div className="divide-y divide-[#1C2230]">
          {generatedQueries.map((item, idx) => (
            <div key={item.id} className="px-5 py-4 hover:bg-[#151B28] transition-colors">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                    <span className="font-mono tabular-nums text-amber-400">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="text-sm font-semibold text-slate-100">{item.name}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.risk}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.categoryId}</span>
                  </div>

                  <div className="font-mono text-xs text-sky-300 bg-[#0B0E14] border border-[#1E2534] rounded px-3 py-2 overflow-x-auto">
                    {item.query}
                  </div>

                  <p className="text-xs text-slate-400">
                    {item.description}{' '}
                    <span className="text-slate-500">Remediation: {item.remediation}</span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCopy(item.id, item.query)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#0B0E14] border border-[#232A3B] text-xs font-medium text-slate-200 hover:border-slate-500 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {copiedId === item.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Query</span>
                      </>
                    )}
                  </button>

                  <a
                    href={item.googleUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#182030] border border-[#2A3347] text-xs font-medium text-slate-100 hover:border-amber-400 transition-colors whitespace-nowrap shrink-0"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-amber-400" />
                    <span>Search on Google</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => {
                      setStagingQueryId(stagingQueryId === item.id ? null : item.id);
                      setStageError('');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#0B0E14] border border-[#232A3B] text-xs font-medium text-slate-200 hover:border-amber-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5 text-amber-400" />
                    <span>Stage Found URL</span>
                  </button>
                </div>
              </div>

              {/* Inline URL Staging Drawer for Phase 2 */}
              {stagingQueryId === item.id && (
                <div className="mt-3 pt-3 border-t border-[#1E2534] flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <input
                    type="url"
                    value={manualUrlInput}
                    onChange={(e) => setManualUrlInput(e.target.value)}
                    placeholder={`https://${normalizeDomain(config.domain) || 'example.com'}/report.pdf`}
                    className="flex-1 px-3 py-2 rounded-md bg-[#0B0E14] border border-[#2A3347] text-xs font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                  />
                  <button
                    type="button"
                    onClick={() => handleStageManualUrl(item.query)}
                    className="px-4 py-2 rounded-md bg-amber-400 text-[#0B0E14] text-xs font-semibold hover:bg-amber-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Add to Retrieval Queue
                  </button>
                  {stageError && <span className="text-xs text-red-400">{stageError}</span>}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
