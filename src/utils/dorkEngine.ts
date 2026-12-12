import { DORK_TEMPLATES, DorkTemplate, FILETYPE_OPTIONS, StagedFile } from '../data/dorkCatalog';

export interface BuilderConfig {
  domain: string;
  filetype: string; // 'none' | 'all-docs' | specific ext
  preset: string; // 'none' | 'all' | categoryId
  keyword: string;
  exclude: string;
  exactPhrase: string;
  beforeDate: string;
  afterDate: string;
  aroundWordA: string;
  aroundDistance: string;
  aroundWordB: string;
}

export interface GeneratedQuery {
  id: string;
  name: string;
  categoryId: string;
  query: string;
  googleUrl: string;
  description: string;
  remediation: string;
  risk: string;
  retrievableDocs: boolean;
}

export interface ParsedCommand {
  mode: 'discover' | 'retrieve' | 'help' | 'clear' | 'unknown';
  domain?: string;
  filetype?: string;
  preset?: string;
  keyword?: string;
  exclude?: string;
  exactPhrase?: string;
  beforeDate?: string;
  afterDate?: string;
  runAll?: boolean;
  retrieveAction?: 'list' | 'ids' | 'all-docs';
  retrieveIds?: number[];
  raw: string;
  error?: string;
}

export const DEFAULT_CONFIG: BuilderConfig = {
  domain: 'example.com',
  filetype: 'pdf',
  preset: 'none',
  keyword: '',
  exclude: '',
  exactPhrase: '',
  beforeDate: '',
  afterDate: '',
  aroundWordA: '',
  aroundDistance: '5',
  aroundWordB: '',
};

export function normalizeDomain(input: string): string {
  return input
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/\/.*$/, '')
    .toLowerCase();
}

export function buildGoogleSearchUrl(query: string): string {
  return `https://www.google.com/search?q=${encodeURIComponent(query)}`;
}

export function buildCliCommandString(config: BuilderConfig): string {
  const parts: string[] = ['python3 dork_knight.py'];
  const domain = normalizeDomain(config.domain) || 'example.com';
  parts.push(`-d ${domain}`);

  if (config.filetype && config.filetype !== 'none') {
    parts.push(`-f ${config.filetype}`);
  }
  if (config.preset === 'all') {
    parts.push('--all');
  } else if (config.preset && config.preset !== 'none') {
    parts.push(`-p ${config.preset}`);
  }
  if (config.keyword.trim()) {
    parts.push(`-k "${config.keyword.trim()}"`);
  }
  if (config.exactPhrase.trim()) {
    parts.push(`--exact "${config.exactPhrase.trim()}"`);
  }
  if (config.exclude.trim()) {
    parts.push(`-e "${config.exclude.trim()}"`);
  }
  if (config.afterDate.trim()) {
    parts.push(`--after ${config.afterDate.trim()}`);
  }
  if (config.beforeDate.trim()) {
    parts.push(`--before ${config.beforeDate.trim()}`);
  }
  if (config.aroundWordA.trim() && config.aroundWordB.trim()) {
    const dist = parseInt(config.aroundDistance, 10) || 5;
    parts.push(`--around "${config.aroundWordA.trim()}:${dist}:${config.aroundWordB.trim()}"`);
  }

  return parts.join(' ');
}

function appendGlobalModifiers(baseQuery: string, config: BuilderConfig): string {
  const tokens: string[] = [baseQuery];

  if (config.keyword.trim()) {
    const kw = config.keyword.trim();
    tokens.push(kw.includes(':') ? kw : `intext:"${kw}"`);
  }
  if (config.exactPhrase.trim()) {
    tokens.push(`"${config.exactPhrase.trim()}"`);
  }
  if (config.aroundWordA.trim() && config.aroundWordB.trim()) {
    const dist = Math.max(1, Math.min(25, parseInt(config.aroundDistance, 10) || 5));
    tokens.push(`${config.aroundWordA.trim()} AROUND(${dist}) ${config.aroundWordB.trim()}`);
  }
  if (config.exclude.trim()) {
    const exclusions = config.exclude
      .split(/[\s,]+/)
      .filter(Boolean)
      .map((term) => (term.startsWith('-') ? term : `-${term}`));
    tokens.push(...exclusions);
  }
  if (config.afterDate.trim()) {
    tokens.push(`after:${config.afterDate.trim()}`);
  }
  if (config.beforeDate.trim()) {
    tokens.push(`before:${config.beforeDate.trim()}`);
  }

  return tokens.join(' ');
}

export function generateDorkQueries(config: BuilderConfig): GeneratedQuery[] {
  const domain = normalizeDomain(config.domain) || 'example.com';
  const results: GeneratedQuery[] = [];

  // 1. Direct filetype query when -f is set
  if (config.filetype && config.filetype !== 'none') {
    if (config.filetype === 'all-docs') {
      const q = appendGlobalModifiers(
        `site:${domain} (filetype:pdf OR ext:docx OR ext:xlsx OR ext:pptx OR ext:csv OR ext:txt)`,
        config
      );
      results.push({
        id: 'custom-all-docs',
        name: 'All Public Document Formats',
        categoryId: 'documents',
        query: q,
        googleUrl: buildGoogleSearchUrl(q),
        description: 'Multi-extension document discovery across PDF, Office, CSV, and TXT files.',
        remediation: 'Verify all indexed files are intended for public distribution.',
        risk: 'Informational',
        retrievableDocs: true,
      });
    } else {
      const ftMeta = FILETYPE_OPTIONS.find((item) => item.ext === config.filetype);
      const q = appendGlobalModifiers(`site:${domain} filetype:${config.filetype}`, config);
      results.push({
        id: `custom-ft-${config.filetype}`,
        name: `${config.filetype.toUpperCase()} Discovery`,
        categoryId: 'documents',
        query: q,
        googleUrl: buildGoogleSearchUrl(q),
        description: ftMeta
          ? `Discovers indexed ${ftMeta.label} hosted on ${domain}.`
          : `Discovers indexed .${config.filetype} files on ${domain}.`,
        remediation: 'Ensure internal or sensitive files are protected with auth and noindex headers.',
        risk: ftMeta?.group === 'Logs & Config Audit' ? 'Sensitive Hygiene' : 'Informational',
        retrievableDocs: ftMeta ? ftMeta.retrievable : true,
      });
    }
  }

  // 2. Preset templates (specific category or all techniques)
  let templates: DorkTemplate[] = [];
  if (config.preset === 'all') {
    templates = DORK_TEMPLATES;
  } else if (config.preset && config.preset !== 'none') {
    templates = DORK_TEMPLATES.filter((t) => t.categoryId === config.preset);
  } else if (!config.filetype || config.filetype === 'none') {
    // Default fallback: show core document & attack surface overview
    templates = DORK_TEMPLATES.slice(0, 6);
  }

  for (const tpl of templates) {
    // Avoid duplicate if user already selected -f pdf and preset includes doc-pdf
    if (config.filetype === 'pdf' && tpl.id === 'doc-pdf') {
      continue;
    }
    const populated = tpl.template.replace(/\{domain\}/g, domain);
    const fullQuery = appendGlobalModifiers(populated, config);
    results.push({
      id: tpl.id,
      name: tpl.name,
      categoryId: tpl.categoryId,
      query: fullQuery,
      googleUrl: buildGoogleSearchUrl(fullQuery),
      description: tpl.description,
      remediation: tpl.remediation,
      risk: tpl.risk,
      retrievableDocs: Boolean(tpl.retrievableDocs),
    });
  }

  return results;
}

function tokenizeCliInput(input: string): string[] {
  const tokens: string[] = [];
  const regex = /"([^"]*)"|'([^']*)'|(\S+)/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(input)) !== null) {
    tokens.push(match[1] ?? match[2] ?? match[3]);
  }
  return tokens;
}

export function parseCliCommand(input: string): ParsedCommand {
  const trimmed = input.trim();
  if (!trimmed) {
    return { mode: 'help', raw: input };
  }

  const tokens = tokenizeCliInput(trimmed);
  let idx = 0;

  // Allow optional executable prefix
  const first = tokens[0]?.toLowerCase();
  if (first === 'python' || first === 'python3') {
    idx++;
  }
  const cmd = tokens[idx]?.toLowerCase();
  if (cmd === 'dork_knight.py' || cmd === 'dork-knight' || cmd === 'dork_knight' || cmd === 'tool.py') {
    idx++;
  } else if (cmd === 'help' || cmd === '--help' || cmd === '-h') {
    return { mode: 'help', raw: input };
  } else if (cmd === 'clear' || cmd === 'cls') {
    return { mode: 'clear', raw: input };
  }

  if (tokens[idx]?.toLowerCase() === 'retrieve') {
    idx++;
    let action: 'list' | 'ids' | 'all-docs' = 'list';
    const ids: number[] = [];

    for (let i = idx; i < tokens.length; i++) {
      const tok = tokens[i];
      if (tok === '--list' || tok === '-l') {
        action = 'list';
      } else if (tok === '--all-docs' || tok === '--all') {
        action = 'all-docs';
      } else if ((tok === '--id' || tok === '-i') && tokens[i + 1]) {
        action = 'ids';
        const parsedIds = tokens[++i]
          .split(',')
          .map((n) => parseInt(n.trim(), 10))
          .filter((n) => !Number.isNaN(n) && n > 0);
        ids.push(...parsedIds);
      }
    }

    return {
      mode: 'retrieve',
      retrieveAction: action,
      retrieveIds: ids,
      raw: input,
    };
  }

  const parsed: ParsedCommand = {
    mode: 'discover',
    raw: input,
  };

  for (let i = idx; i < tokens.length; i++) {
    const tok = tokens[i];
    if ((tok === '-d' || tok === '--domain') && tokens[i + 1]) {
      parsed.domain = normalizeDomain(tokens[++i]);
    } else if ((tok === '-f' || tok === '--filetype') && tokens[i + 1]) {
      parsed.filetype = tokens[++i].toLowerCase().replace(/^\./, '');
    } else if ((tok === '-p' || tok === '--preset') && tokens[i + 1]) {
      parsed.preset = tokens[++i].toLowerCase();
    } else if ((tok === '-k' || tok === '--keyword') && tokens[i + 1]) {
      parsed.keyword = tokens[++i];
    } else if ((tok === '-e' || tok === '--exclude') && tokens[i + 1]) {
      parsed.exclude = tokens[++i];
    } else if (tok === '--exact' && tokens[i + 1]) {
      parsed.exactPhrase = tokens[++i];
    } else if (tok === '--before' && tokens[i + 1]) {
      parsed.beforeDate = tokens[++i];
    } else if (tok === '--after' && tokens[i + 1]) {
      parsed.afterDate = tokens[++i];
    } else if (tok === '--all' || tok === '--all-techniques') {
      parsed.runAll = true;
      parsed.preset = 'all';
    } else if (tok === '-h' || tok === '--help') {
      return { mode: 'help', raw: input };
    }
  }

  if (!parsed.domain && !parsed.preset && !parsed.filetype) {
    return {
      mode: 'unknown',
      raw: input,
      error: 'Missing target domain. Example: dork-knight -d example.com -f pdf',
    };
  }

  return parsed;
}

export function sanitizeFilename(rawName: string): string {
  const clean = rawName
    .split('?')[0]
    .split('#')[0]
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/^\.+/, '');
  return clean || 'discovered_document';
}

export function extractFilenameFromUrl(url: string, fallbackExt = 'pdf'): string {
  try {
    const parsed = new URL(url);
    const segments = parsed.pathname.split('/').filter(Boolean);
    const last = segments[segments.length - 1];
    if (last && last.includes('.')) {
      return sanitizeFilename(last);
    }
    return sanitizeFilename(`${parsed.hostname}_doc.${fallbackExt}`);
  } catch {
    return sanitizeFilename(`document.${fallbackExt}`);
  }
}

export function buildSampleDiscoveredFiles(domain: string, filetype: string): StagedFile[] {
  const cleanDomain = normalizeDomain(domain) || 'example.com';
  const ext = filetype && filetype !== 'none' && filetype !== 'all-docs' ? filetype : 'pdf';
  const now = new Date().toISOString();

  if (ext === 'pdf') {
    return [
      {
        id: `sample-${Date.now()}-1`,
        url: `https://${cleanDomain}/docs/security-architecture-overview.pdf`,
        filename: 'security-architecture-overview.pdf',
        extension: 'pdf',
        domain: cleanDomain,
        sourceQuery: `site:${cleanDomain} filetype:pdf`,
        discoveredAt: now,
        status: 'staged',
        note: 'Sample discovery item for testing Phase 2 retrieval',
      },
      {
        id: `sample-${Date.now()}-2`,
        url: `https://${cleanDomain}/reports/annual-transparency-report-2025.pdf`,
        filename: 'annual-transparency-report-2025.pdf',
        extension: 'pdf',
        domain: cleanDomain,
        sourceQuery: `site:${cleanDomain} filetype:pdf`,
        discoveredAt: now,
        status: 'staged',
        note: 'Sample discovery item for testing Phase 2 retrieval',
      },
      {
        id: `sample-${Date.now()}-3`,
        url: `https://${cleanDomain}/assets/developer-api-guide-v2.pdf`,
        filename: 'developer-api-guide-v2.pdf',
        extension: 'pdf',
        domain: cleanDomain,
        sourceQuery: `site:${cleanDomain} filetype:pdf`,
        discoveredAt: now,
        status: 'staged',
        note: 'Sample discovery item for testing Phase 2 retrieval',
      },
    ];
  }

  return [
    {
      id: `sample-${Date.now()}-1`,
      url: `https://${cleanDomain}/public/exports/catalog-index.${ext}`,
      filename: `catalog-index.${ext}`,
      extension: ext,
      domain: cleanDomain,
      sourceQuery: `site:${cleanDomain} filetype:${ext}`,
      discoveredAt: now,
      status: 'staged',
      note: 'Sample discovery item for testing Phase 2 retrieval',
    },
    {
      id: `sample-${Date.now()}-2`,
      url: `https://${cleanDomain}/docs/release-notes-2025.${ext}`,
      filename: `release-notes-2025.${ext}`,
      extension: ext,
      domain: cleanDomain,
      sourceQuery: `site:${cleanDomain} filetype:${ext}`,
      discoveredAt: now,
      status: 'staged',
      note: 'Sample discovery item for testing Phase 2 retrieval',
    },
  ];
}
