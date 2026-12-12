import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, Terminal } from 'lucide-react';
import { generatePythonCliSource } from '../utils/pythonCliGenerator';
import { AsciiBanner } from './AsciiBanner';

interface PythonCliViewProps {
  onDownloadCli: () => void;
}

export const PythonCliView: React.FC<PythonCliViewProps> = ({ onDownloadCli }) => {
  const [copiedSource, setCopiedSource] = useState(false);
  const sourceCode = useMemo(() => generatePythonCliSource(), []);
  const lines = useMemo(() => sourceCode.split('\n'), [sourceCode]);

  const handleCopySource = async () => {
    try {
      await navigator.clipboard.writeText(sourceCode);
      setCopiedSource(true);
      setTimeout(() => setCopiedSource(false), 1600);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="space-y-6">
      <AsciiBanner />

      {/* Two-Phase CLI Usage Guide */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="bg-[#111620] border border-[#232A3B] rounded-lg p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
            <Terminal className="w-4 h-4 text-amber-400" />
            <h2 style={{ fontFamily: 'var(--font-display)' }}>
              Phase 1: Discovery &amp; Listing Commands
            </h2>
          </div>
          <p className="text-xs text-slate-400">
            Generates Google Dorks, optionally opens browser searches or queries Google Custom Search JSON API, and writes <span className="font-mono text-slate-200">dork_manifest.json</span> without downloading files.
          </p>
          <div className="space-y-2 font-mono text-xs bg-[#0B0E14] border border-[#1E2534] rounded p-3 text-sky-300 overflow-x-auto">
            <div>python3 dork_knight.py -d example.com -f pdf</div>
            <div>python3 dork_knight.py -d example.com -p api_endpoints --open</div>
            <div>python3 dork_knight.py -d example.com --all</div>
            <div>python3 dork_knight.py -d example.com -f pdf --api</div>
            <div>python3 dork_knight.py -d example.com -f pdf --add-url https://example.com/guide.pdf</div>
          </div>
        </section>

        <section className="bg-[#111620] border border-[#232A3B] rounded-lg p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
            <Download className="w-4 h-4 text-amber-400" />
            <h2 style={{ fontFamily: 'var(--font-display)' }}>
              Phase 2: Separate Retrieval Commands
            </h2>
          </div>
          <p className="text-xs text-slate-400">
            Reads <span className="font-mono text-slate-200">dork_manifest.json</span> from Phase 1 and retrieves only the files you explicitly approve, saved safely inside <span className="font-mono text-slate-200">./downloads/&lt;domain&gt;/</span>.
          </p>
          <div className="space-y-2 font-mono text-xs bg-[#0B0E14] border border-[#1E2534] rounded p-3 text-emerald-300 overflow-x-auto">
            <div>python3 dork_knight.py retrieve --list</div>
            <div>python3 dork_knight.py retrieve --id 1,3 -o ./downloads</div>
            <div>python3 dork_knight.py retrieve --all-docs -m dork_manifest.json</div>
            <div className="text-slate-500"># Optional: set GOOGLE_CSE_API_KEY &amp; GOOGLE_CSE_CX for --api mode</div>
          </div>
        </section>
      </div>

      {/* Standalone Python Source Preview */}
      <section className="bg-[#111620] border border-[#232A3B] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#1E2534] flex flex-wrap items-center justify-between gap-4 bg-[#0D1119]">
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <span className="font-mono font-semibold text-slate-100">dork_knight.py</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums text-slate-400">{lines.length} lines</span>
            <span aria-hidden="true">·</span>
            <span className="text-slate-400">Python 3 Standard Library Only</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopySource}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#0B0E14] border border-[#232A3B] text-xs font-medium text-slate-200 hover:border-slate-500 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {copiedSource ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Copied Source</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Script</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onDownloadCli}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-amber-400 text-[#0B0E14] text-xs font-semibold hover:bg-amber-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download dork_knight.py</span>
            </button>
          </div>
        </div>

        <div className="max-h-[540px] overflow-auto bg-[#0B0E14] p-4 font-mono text-xs leading-relaxed">
          <table className="w-full border-collapse">
            <tbody>
              {lines.map((line, index) => (
                <tr key={index} className="hover:bg-[#131924]">
                  <td className="pr-4 text-right select-none text-slate-600 tabular-nums w-10 align-top">
                    {index + 1}
                  </td>
                  <td className="text-slate-200 whitespace-pre">{line}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
