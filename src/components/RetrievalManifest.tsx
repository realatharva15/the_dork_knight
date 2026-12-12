import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileDown,
  FolderPlus,
  Plus,
  Trash2,
} from 'lucide-react';
import { StagedFile } from '../data/dorkCatalog';
import {
  buildSampleDiscoveredFiles,
  extractFilenameFromUrl,
  normalizeDomain,
} from '../utils/dorkEngine';

interface RetrievalManifestProps {
  domain: string;
  filetype: string;
  stagedFiles: StagedFile[];
  onStageFiles: (files: StagedFile[]) => void;
  onRemoveFile: (id: string) => void;
  onClearAll: () => void;
  onRetrieveByIds: (ids: number[], markOnly?: boolean) => void;
}

export const RetrievalManifest: React.FC<RetrievalManifestProps> = ({
  domain,
  filetype,
  stagedFiles,
  onStageFiles,
  onRemoveFile,
  onClearAll,
  onRetrieveByIds,
}) => {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkUrlsText, setBulkUrlsText] = useState('');
  const [urlError, setUrlError] = useState('');
  const [copiedCmd, setCopiedCmd] = useState(false);

  const selectedIndices = useMemo(() => {
    const indices: number[] = [];
    stagedFiles.forEach((f, idx) => {
      if (selectedIds.has(f.id)) {
        indices.push(idx + 1);
      }
    });
    return indices;
  }, [stagedFiles, selectedIds]);

  const retrieveCliCommand = useMemo(() => {
    if (selectedIndices.length > 0) {
      return `python3 dork_knight.py retrieve --id ${selectedIndices.join(',')} -m dork_manifest.json -o ./downloads`;
    }
    return 'python3 dork_knight.py retrieve --all-docs -m dork_manifest.json -o ./downloads';
  }, [selectedIndices]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === stagedFiles.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(stagedFiles.map((f) => f.id)));
    }
  };

  const handleBulkAdd = (e: React.FormEvent) => {
    e.preventDefault();
    setUrlError('');
    const lines = bulkUrlsText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length === 0) {
      setUrlError('Paste one or more http(s) document URLs discovered during Phase 1.');
      return;
    }

    const added: StagedFile[] = [];
    for (const line of lines) {
      try {
        const parsed = new URL(line);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          continue;
        }
        const extRaw = parsed.pathname.split('.').pop()?.toLowerCase();
        const ext = extRaw && extRaw.length <= 6 && !extRaw.includes('/') ? extRaw : 'pdf';
        added.push({
          id: `manual-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          url: line,
          filename: extractFilenameFromUrl(line, ext),
          extension: ext,
          domain: parsed.hostname,
          sourceQuery: `site:${parsed.hostname} filetype:${ext}`,
          discoveredAt: new Date().toISOString(),
          status: 'staged',
        });
      } catch {
        setUrlError(`Invalid URL skipped: ${line}`);
      }
    }

    if (added.length > 0) {
      onStageFiles(added);
      setBulkUrlsText('');
    }
  };

  const handleExportManifestJson = () => {
    const cleanDomain = normalizeDomain(domain) || 'example.com';
    const payload = {
      domain: cleanDomain,
      generated_at: new Date().toISOString(),
      queries: [],
      discovered_files: stagedFiles.map((f, idx) => ({
        id: idx + 1,
        url: f.url,
        filename: f.filename,
        extension: f.extension,
        domain: f.domain,
        source_query: f.sourceQuery,
        status: f.status,
      })),
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'dork_manifest.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyRetrieveCmd = async () => {
    try {
      await navigator.clipboard.writeText(retrieveCliCommand);
      setCopiedCmd(true);
      setTimeout(() => setCopiedCmd(false), 1500);
    } catch {
      // Ignore
    }
  };

  const handleTriggerBrowserRetrieve = () => {
    const targetIndices =
      selectedIndices.length > 0
        ? selectedIndices
        : stagedFiles.map((_, idx) => idx + 1);
    onRetrieveByIds(targetIndices);
  };

  return (
    <div className="space-y-6">
      {/* Phase 2 Header & Action Bar */}
      <section className="bg-[#111620] border border-[#232A3B] rounded-lg p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1
              className="text-xl font-bold text-slate-100"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Phase 2 Retrieval Queue
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Discovered documents remain staged here without auto-downloading until you explicitly retrieve or export them.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                onStageFiles(
                  buildSampleDiscoveredFiles(
                    normalizeDomain(domain) || 'example.com',
                    filetype
                  )
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#182030] border border-[#2A3347] text-xs font-medium text-slate-200 hover:border-amber-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <FolderPlus className="w-3.5 h-3.5 text-amber-400" />
              <span>Load Sample Queue</span>
            </button>

            <button
              type="button"
              onClick={handleExportManifestJson}
              disabled={stagedFiles.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#182030] border border-[#2A3347] text-xs font-medium text-slate-200 hover:border-amber-400 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <FileDown className="w-3.5 h-3.5 text-amber-400" />
              <span>Export dork_manifest.json</span>
            </button>

            <button
              type="button"
              onClick={handleTriggerBrowserRetrieve}
              disabled={stagedFiles.length === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-amber-400 text-[#0B0E14] text-xs font-semibold hover:bg-amber-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>
                {selectedIndices.length > 0
                  ? `Retrieve Selected (${selectedIndices.length})`
                  : 'Retrieve All Staged'}
              </span>
            </button>
          </div>
        </div>

        {/* Synchronized Phase 2 CLI Command */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#0B0E14] border border-[#1E2534] rounded-md px-3.5 py-2.5">
          <div className="font-mono text-xs text-slate-200 overflow-x-auto whitespace-nowrap">
            <span className="text-amber-400 select-none">$ </span>
            <span>{retrieveCliCommand}</span>
          </div>
          <button
            type="button"
            onClick={handleCopyRetrieveCmd}
            className="inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-amber-300 shrink-0 cursor-pointer whitespace-nowrap"
          >
            {copiedCmd ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Phase 2 Command</span>
              </>
            )}
          </button>
        </div>
      </section>

      {/* Stage Discovered URLs Form */}
      <section className="bg-[#111620] border border-[#232A3B] rounded-lg p-5">
        <form onSubmit={handleBulkAdd} className="space-y-3">
          <div className="flex items-center justify-between">
            <label
              htmlFor="bulk-urls"
              className="text-sm font-semibold text-slate-100"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Stage Discovered URLs from Search Results
            </label>
            <span className="text-xs text-slate-400">One URL per line</span>
          </div>
          <textarea
            id="bulk-urls"
            rows={3}
            value={bulkUrlsText}
            onChange={(e) => setBulkUrlsText(e.target.value)}
            placeholder={`https://${normalizeDomain(domain) || 'example.com'}/reports/q4-overview.pdf\nhttps://${normalizeDomain(domain) || 'example.com'}/docs/api-guide.pdf`}
            className="w-full px-3 py-2 rounded-md bg-[#0B0E14] border border-[#232A3B] text-xs font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            {urlError ? (
              <span className="text-xs text-red-400">{urlError}</span>
            ) : (
              <span className="text-xs text-slate-500">
                Or use `python3 dork_knight.py -d domain.com -f pdf --api` to auto-populate `dork_manifest.json` via Google Custom Search.
              </span>
            )}
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#182030] border border-[#2A3347] text-xs font-medium text-slate-100 hover:border-amber-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5 text-amber-400" />
              <span>Stage URLs</span>
            </button>
          </div>
        </form>
      </section>

      {/* Staged Files Data Grid */}
      <section className="bg-[#111620] border border-[#232A3B] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#1E2534] flex items-center justify-between">
          <div className="text-sm font-semibold text-slate-100 tabular-nums">
            Staged Files ({stagedFiles.length})
          </div>
          {stagedFiles.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-red-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Queue</span>
            </button>
          )}
        </div>

        {stagedFiles.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm text-slate-300">No discovered documents staged yet.</p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Run a Phase 1 search in the Workbench, paste discovered PDF/document URLs above, or load sample records to test Phase 2 selective retrieval.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#232A3B] bg-[#0D1119] text-xs text-slate-400">
                  <th className="py-2.5 px-4 w-10">
                    <input
                      type="checkbox"
                      aria-label="Select all staged files"
                      checked={selectedIds.size === stagedFiles.length && stagedFiles.length > 0}
                      onChange={toggleSelectAll}
                      className="accent-amber-400 cursor-pointer"
                    />
                  </th>
                  <th className="py-2.5 px-3 font-medium">ID</th>
                  <th className="py-2.5 px-3 font-medium">Filename</th>
                  <th className="py-2.5 px-3 font-medium">Type</th>
                  <th className="py-2.5 px-3 font-medium">URL</th>
                  <th className="py-2.5 px-3 font-medium">Status</th>
                  <th className="py-2.5 px-4 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1C2230] text-xs">
                {stagedFiles.map((file, idx) => (
                  <tr key={file.id} className="hover:bg-[#151B28] transition-colors h-11">
                    <td className="px-4">
                      <input
                        type="checkbox"
                        aria-label={`Select ${file.filename}`}
                        checked={selectedIds.has(file.id)}
                        onChange={() => toggleSelect(file.id)}
                        className="accent-amber-400 cursor-pointer"
                      />
                    </td>
                    <td className="px-3 font-mono tabular-nums text-amber-400">
                      {String(idx + 1).padStart(2, '0')}
                    </td>
                    <td className="px-3 font-mono font-medium text-slate-100 whitespace-nowrap">
                      {file.filename}
                    </td>
                    <td className="px-3 font-mono text-slate-400 uppercase whitespace-nowrap">
                      {file.extension}
                    </td>
                    <td className="px-3 font-mono text-slate-400 max-w-xs truncate">
                      <a
                        href={file.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-sky-300 hover:underline"
                      >
                        {file.url}
                      </a>
                    </td>
                    <td className="px-3 whitespace-nowrap">
                      <span
                        className={
                          file.status === 'downloaded'
                            ? 'text-emerald-400 font-medium'
                            : 'text-slate-400'
                        }
                      >
                        {file.status === 'downloaded' ? 'Retrieved' : 'Staged'}
                      </span>
                    </td>
                    <td className="px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <a
                          href={file.url}
                          download={file.filename}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => onRetrieveByIds([idx + 1], true)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#182030] border border-[#2A3347] text-slate-100 hover:border-amber-400"
                        >
                          <ExternalLink className="w-3 h-3 text-amber-400" />
                          <span>Retrieve</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => onRemoveFile(file.id)}
                          aria-label={`Remove ${file.filename}`}
                          className="p-1 text-slate-500 hover:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
