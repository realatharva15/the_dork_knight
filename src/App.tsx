import React, { useEffect, useState } from 'react';
import { DorkEncyclopedia } from './components/DorkEncyclopedia';
import { PythonCliView } from './components/PythonCliView';
import { RetrievalManifest } from './components/RetrievalManifest';
import { TerminalWorkbench } from './components/TerminalWorkbench';
import { ActiveTab, TopBar } from './components/TopBar';
import { StagedFile } from './data/dorkCatalog';
import { BuilderConfig, DEFAULT_CONFIG } from './utils/dorkEngine';
import { generatePythonCliSource } from './utils/pythonCliGenerator';

const STORAGE_FILES_KEY = 'dork_knight_staged_files_v1';
const STORAGE_CONFIG_KEY = 'dork_knight_builder_config_v1';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('workbench');

  const [config, setConfig] = useState<BuilderConfig>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_CONFIG_KEY);
      if (saved) {
        return { ...DEFAULT_CONFIG, ...JSON.parse(saved) };
      }
    } catch {
      // Ignore storage errors
    }
    return DEFAULT_CONFIG;
  });

  const [stagedFiles, setStagedFiles] = useState<StagedFile[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_FILES_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch {
      // Ignore storage errors
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CONFIG_KEY, JSON.stringify(config));
    } catch {
      // Ignore
    }
  }, [config]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_FILES_KEY, JSON.stringify(stagedFiles));
    } catch {
      // Ignore
    }
  }, [stagedFiles]);

  const handleStageFiles = (incoming: StagedFile[]) => {
    setStagedFiles((prev) => {
      const existingUrls = new Set(prev.map((item) => item.url));
      const uniqueNew = incoming.filter((item) => !existingUrls.has(item.url));
      return [...prev, ...uniqueNew];
    });
  };

  const handleRemoveFile = (id: string) => {
    setStagedFiles((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearAllFiles = () => {
    setStagedFiles([]);
  };

  const handleRetrieveByIds = (ids: number[], markOnly = false) => {
    const idSet = new Set(ids);
    const targets: StagedFile[] = [];

    setStagedFiles((prev) =>
      prev.map((item, idx) => {
        if (idSet.has(idx + 1)) {
          targets.push(item);
          return { ...item, status: 'downloaded' };
        }
        return item;
      })
    );

    if (markOnly) return;

    // Initiate safe explicit user-triggered file downloads/opens in browser
    targets.forEach((file, i) => {
      setTimeout(() => {
        const anchor = document.createElement('a');
        anchor.href = file.url;
        anchor.download = file.filename;
        anchor.target = '_blank';
        anchor.rel = 'noopener noreferrer';
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
      }, i * 180);
    });
  };

  const handleDownloadPythonCli = () => {
    const source = generatePythonCliSource();
    const blob = new Blob([source], { type: 'text/x-python' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'dork_knight.py';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleLoadPresetInWorkbench = (categoryId: string) => {
    setConfig((prev) => ({
      ...prev,
      preset: categoryId,
      filetype: categoryId === 'documents' ? 'pdf' : 'none',
    }));
    setActiveTab('workbench');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0E14] text-slate-100">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        stagedCount={stagedFiles.length}
        onDownloadCli={handleDownloadPythonCli}
      />

      <main className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 py-6">
        {activeTab === 'workbench' && (
          <TerminalWorkbench
            config={config}
            onChangeConfig={setConfig}
            stagedFiles={stagedFiles}
            onStageFiles={handleStageFiles}
            onRetrieveByIds={handleRetrieveByIds}
            onNavigateToManifest={() => setActiveTab('manifest')}
          />
        )}

        {activeTab === 'catalog' && (
          <DorkEncyclopedia
            domain={config.domain}
            onDomainChange={(nextDomain) =>
              setConfig((prev) => ({ ...prev, domain: nextDomain }))
            }
            onLoadPresetInWorkbench={handleLoadPresetInWorkbench}
          />
        )}

        {activeTab === 'manifest' && (
          <RetrievalManifest
            domain={config.domain}
            filetype={config.filetype}
            stagedFiles={stagedFiles}
            onStageFiles={handleStageFiles}
            onRemoveFile={handleRemoveFile}
            onClearAll={handleClearAllFiles}
            onRetrieveByIds={handleRetrieveByIds}
          />
        )}

        {activeTab === 'python' && (
          <PythonCliView onDownloadCli={handleDownloadPythonCli} />
        )}
      </main>

      <footer className="border-t border-[#1C2230] py-4 px-4 sm:px-6">
        <div className="max-w-[1360px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>The Dork Knight · Authorized OSINT &amp; Defensive Attack-Surface Auditing</span>
          <span>Two-phase workflow: discover first, retrieve explicitly.</span>
        </div>
      </footer>
    </div>
  );
}
