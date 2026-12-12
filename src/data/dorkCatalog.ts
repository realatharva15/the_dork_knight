export type RiskCategory = 'Informational' | 'Exposure Audit' | 'Attack Surface' | 'Sensitive Hygiene';

export interface GoogleOperator {
  id: string;
  operator: string;
  syntax: string;
  category: 'Scope & Location' | 'Content & Title' | 'Files & Links' | 'Boolean & Temporal';
  summary: string;
  example: string;
  notes: string;
}

export interface DorkTemplate {
  id: string;
  categoryId: string;
  name: string;
  flag: string;
  template: string;
  description: string;
  auditPurpose: string;
  remediation: string;
  risk: RiskCategory;
  retrievableDocs?: boolean;
}

export interface DorkCategory {
  id: string;
  name: string;
  flag: string;
  summary: string;
}

export interface FiletypeOption {
  ext: string;
  label: string;
  group: 'Documents' | 'Data & Specs' | 'Logs & Config Audit';
  retrievable: boolean;
}

export interface StagedFile {
  id: string;
  url: string;
  filename: string;
  extension: string;
  domain: string;
  sourceQuery: string;
  discoveredAt: string;
  status: 'staged' | 'downloaded' | 'skipped';
  note?: string;
}

export const FILETYPE_OPTIONS: FiletypeOption[] = [
  { ext: 'pdf', label: 'PDF Documents', group: 'Documents', retrievable: true },
  { ext: 'docx', label: 'Word (DOCX)', group: 'Documents', retrievable: true },
  { ext: 'doc', label: 'Word Legacy (DOC)', group: 'Documents', retrievable: true },
  { ext: 'xlsx', label: 'Excel (XLSX)', group: 'Documents', retrievable: true },
  { ext: 'xls', label: 'Excel Legacy (XLS)', group: 'Documents', retrievable: true },
  { ext: 'pptx', label: 'PowerPoint (PPTX)', group: 'Documents', retrievable: true },
  { ext: 'csv', label: 'CSV Datasets', group: 'Data & Specs', retrievable: true },
  { ext: 'txt', label: 'Plain Text (TXT)', group: 'Data & Specs', retrievable: true },
  { ext: 'json', label: 'JSON Schemas', group: 'Data & Specs', retrievable: true },
  { ext: 'xml', label: 'XML Feeds', group: 'Data & Specs', retrievable: true },
  { ext: 'yaml', label: 'YAML Manifests', group: 'Data & Specs', retrievable: true },
  { ext: 'rtf', label: 'Rich Text (RTF)', group: 'Documents', retrievable: true },
  { ext: 'odt', label: 'OpenDocument (ODT)', group: 'Documents', retrievable: true },
  { ext: 'log', label: 'Log Files (LOG)', group: 'Logs & Config Audit', retrievable: false },
  { ext: 'conf', label: 'Config Files (CONF)', group: 'Logs & Config Audit', retrievable: false },
  { ext: 'bak', label: 'Backup Artifacts (BAK)', group: 'Logs & Config Audit', retrievable: false },
  { ext: 'sql', label: 'SQL Dumps (SQL)', group: 'Logs & Config Audit', retrievable: false },
  { ext: 'env', label: 'Environment Files (ENV)', group: 'Logs & Config Audit', retrievable: false },
];

export const GOOGLE_OPERATORS: GoogleOperator[] = [
  {
    id: 'op-site',
    operator: 'site:',
    syntax: 'site:example.com',
    category: 'Scope & Location',
    summary: 'Restricts search results strictly to a domain, subdomain, or TLD.',
    example: 'site:*.example.com -www',
    notes: 'Supports wildcard subdomains and TLD-only queries like site:gov or site:edu.',
  },
  {
    id: 'op-filetype',
    operator: 'filetype:',
    syntax: 'filetype:pdf',
    category: 'Files & Links',
    summary: 'Matches indexed files of a specific extension or MIME format.',
    example: 'site:example.com filetype:pdf',
    notes: 'Combine multiple formats with OR inside parentheses: (filetype:pdf OR filetype:docx).',
  },
  {
    id: 'op-ext',
    operator: 'ext:',
    syntax: 'ext:xlsx',
    category: 'Files & Links',
    summary: 'Alias for filetype: that filters strictly by URL file extension.',
    example: 'site:example.com ext:csv',
    notes: 'Often catches non-standard extensions such as yaml, conf, or json.',
  },
  {
    id: 'op-inurl',
    operator: 'inurl:',
    syntax: 'inurl:admin',
    category: 'Scope & Location',
    summary: 'Finds pages whose URL path or query string contains the specified term.',
    example: 'site:example.com inurl:swagger',
    notes: 'Useful for locating API paths, login routes, and parameter names.',
  },
  {
    id: 'op-allinurl',
    operator: 'allinurl:',
    syntax: 'allinurl:api v1 users',
    category: 'Scope & Location',
    summary: 'Requires every listed keyword to appear in the indexed URL.',
    example: 'site:example.com allinurl:portal reset',
    notes: 'Applies to all trailing terms; place at the end of a query.',
  },
  {
    id: 'op-intitle',
    operator: 'intitle:',
    syntax: 'intitle:"index of"',
    category: 'Content & Title',
    summary: 'Matches text inside the HTML <title> tag of indexed pages.',
    example: 'site:example.com intitle:"index of"',
    notes: 'Primary operator for identifying directory auto-indexes and admin dashboards.',
  },
  {
    id: 'op-allintitle',
    operator: 'allintitle:',
    syntax: 'allintitle:admin dashboard',
    category: 'Content & Title',
    summary: 'Requires every specified term to appear in the page HTML title.',
    example: 'site:example.com allintitle:system status',
    notes: 'Cannot be mixed cleanly after unrelated operators; keep allintitle terms together.',
  },
  {
    id: 'op-intext',
    operator: 'intext:',
    syntax: 'intext:"confidential"',
    category: 'Content & Title',
    summary: 'Searches strictly inside the rendered body text of a page or document.',
    example: 'site:example.com filetype:pdf intext:"internal use only"',
    notes: 'Google indexes text extracted from PDFs and Office documents.',
  },
  {
    id: 'op-allintext',
    operator: 'allintext:',
    syntax: 'allintext:api documentation token',
    category: 'Content & Title',
    summary: 'Requires all listed terms to appear in the document body.',
    example: 'site:example.com allintext:swagger authorization bearer',
    notes: 'Helpful for narrowing down developer documentation pages.',
  },
  {
    id: 'op-inanchor',
    operator: 'inanchor:',
    syntax: 'inanchor:"download report"',
    category: 'Files & Links',
    summary: 'Matches words appearing in inbound hyperlink anchor text pointing to a page.',
    example: 'site:example.com inanchor:"annual report"',
    notes: 'Reveals linked files even when the target filename itself is opaque.',
  },
  {
    id: 'op-allinanchor',
    operator: 'allinanchor:',
    syntax: 'allinanchor:security whitepaper',
    category: 'Files & Links',
    summary: 'Requires all specified words to exist in inbound anchor text.',
    example: 'site:example.com allinanchor:investor presentation',
    notes: 'Effective for discovering buried PDF links across corporate sites.',
  },
  {
    id: 'op-cache',
    operator: 'cache:',
    syntax: 'cache:example.com/page',
    category: 'Files & Links',
    summary: 'Displays Google’s most recent cached snapshot of a URL (where available).',
    example: 'cache:example.com',
    notes: 'Useful during OSINT verification to check previously indexed content.',
  },
  {
    id: 'op-related',
    operator: 'related:',
    syntax: 'related:example.com',
    category: 'Scope & Location',
    summary: 'Surfaces web properties algorithmically related to the target domain.',
    example: 'related:example.com',
    notes: 'Helps map peer organizations, partner portals, or subsidiaries.',
  },
  {
    id: 'op-link',
    operator: 'link:',
    syntax: 'link:example.com',
    category: 'Files & Links',
    summary: 'Legacy operator to inspect pages referencing a specific domain or URL.',
    example: '"example.com" -site:example.com',
    notes: 'Modern queries often pair quoted domain mentions with -site:domain.com for broader backlink OSINT.',
  },
  {
    id: 'op-info',
    operator: 'info:',
    syntax: 'info:example.com',
    category: 'Scope & Location',
    summary: 'Returns summary metadata Google holds for a specific root URL.',
    example: 'info:example.com',
    notes: 'Quickly checks canonical indexing of the root property.',
  },
  {
    id: 'op-define',
    operator: 'define:',
    syntax: 'define:"term"',
    category: 'Content & Title',
    summary: 'Retrieves glossary or dictionary context for technical terminology.',
    example: 'define:OSINT',
    notes: 'Helpful when pivoting across unfamiliar acronyms discovered in reports.',
  },
  {
    id: 'op-before',
    operator: 'before:',
    syntax: 'before:2025-01-01',
    category: 'Boolean & Temporal',
    summary: 'Restricts results to pages indexed or dated prior to YYYY-MM-DD.',
    example: 'site:example.com filetype:pdf before:2024-06-01',
    notes: 'Useful for uncovering legacy archives and older report revisions.',
  },
  {
    id: 'op-after',
    operator: 'after:',
    syntax: 'after:2025-01-01',
    category: 'Boolean & Temporal',
    summary: 'Restricts results to pages indexed or published after YYYY-MM-DD.',
    example: 'site:example.com filetype:pdf after:2025-01-01',
    notes: 'Combine with before: to isolate a precise publication window.',
  },
  {
    id: 'op-around',
    operator: 'AROUND(N)',
    syntax: 'word1 AROUND(5) word2',
    category: 'Boolean & Temporal',
    summary: 'Matches two terms appearing within N words of each other.',
    example: 'site:example.com "api" AROUND(4) "deprecated"',
    notes: 'Must be uppercase AROUND(N) to invoke Google proximity matching.',
  },
  {
    id: 'op-exact',
    operator: '"exact phrase"',
    syntax: '"exact phrase"',
    category: 'Boolean & Temporal',
    summary: 'Forces verbatim phrase matching without stemming or word reordering.',
    example: 'site:example.com "not for public distribution"',
    notes: 'Essential for isolating specific boilerplate banners and error strings.',
  },
  {
    id: 'op-exclude',
    operator: '-term',
    syntax: '-www -blog',
    category: 'Boolean & Temporal',
    summary: 'Excludes subdomains, paths, filetypes, or words from search output.',
    example: 'site:example.com -site:www.example.com -site:support.example.com',
    notes: 'Iteratively chain exclusions to uncover forgotten subdomains.',
  },
  {
    id: 'op-boolean',
    operator: 'OR / () / * / ..',
    syntax: '(pdf OR docx) 2023..2026',
    category: 'Boolean & Temporal',
    summary: 'Combines grouped alternatives, wildcards (*), and numeric ranges (..).',
    example: 'site:example.com (ext:pdf OR ext:xlsx) "report" 2024..2026',
    notes: 'OR must be capitalized; parentheses group complex multi-operator expressions.',
  },
];

export const DORK_CATEGORIES: DorkCategory[] = [
  {
    id: 'documents',
    name: 'Document & Report Discovery',
    flag: 'documents',
    summary: 'Enumerate indexed PDFs, spreadsheets, slide decks, and public text artifacts.',
  },
  {
    id: 'directories',
    name: 'Open Directory Listings',
    flag: 'directories',
    summary: 'Detect web server auto-index listings exposing browsable folder trees.',
  },
  {
    id: 'api_endpoints',
    name: 'API Specs & Endpoints',
    flag: 'api_endpoints',
    summary: 'Locate Swagger UI, OpenAPI schemas, GraphQL endpoints, and WSDL definitions.',
  },
  {
    id: 'auth_portals',
    name: 'Login & Admin Portals',
    flag: 'auth_portals',
    summary: 'Map authentication gateways, administrative consoles, and SSO endpoints.',
  },
  {
    id: 'subdomains',
    name: 'Subdomain & Dev Environments',
    flag: 'subdomains',
    summary: 'Discover non-www subdomains, staging clusters, QA portals, and sandboxes.',
  },
  {
    id: 'cloud_storage',
    name: 'Cloud Storage & Buckets',
    flag: 'cloud_storage',
    summary: 'Audit public S3, GCS, Azure Blob, and DigitalOcean Spaces references.',
  },
  {
    id: 'parameters',
    name: 'URL Parameters & Routes',
    flag: 'parameters',
    summary: 'Identify dynamic query parameters commonly audited in bug bounty scopes.',
  },
  {
    id: 'config_audit',
    name: 'Config, Backup & Log Audits',
    flag: 'config_audit',
    summary: 'Defensive hygiene checks for inadvertently indexed configs, logs, and backups.',
  },
  {
    id: 'errors',
    name: 'Error & Stack Trace Audits',
    flag: 'errors',
    summary: 'Spot indexed framework exceptions, SQL warnings, and verbose debug pages.',
  },
  {
    id: 'code_leaks',
    name: 'External Repo & Paste Mentions',
    flag: 'code_leaks',
    summary: 'Find third-party code hosts, public boards, and paste sites referencing the domain.',
  },
  {
    id: 'cms_stack',
    name: 'CMS & Platform Fingerprints',
    flag: 'cms_stack',
    summary: 'Identify indexed WordPress, Drupal, Jira, Confluence, Grafana, and CI consoles.',
  },
  {
    id: 'governance',
    name: 'Security & Governance Files',
    flag: 'governance',
    summary: 'Locate security.txt, robots.txt, sitemaps, and vulnerability disclosure policies.',
  },
];

export const DORK_TEMPLATES: DorkTemplate[] = [
  // 1. Documents
  {
    id: 'doc-pdf',
    categoryId: 'documents',
    name: 'Indexed PDF Documents',
    flag: 'pdf',
    template: 'site:{domain} filetype:pdf',
    description: 'Lists all publicly indexed PDF files hosted under the target domain.',
    auditPurpose: 'Inventory public whitepapers, manuals, reports, and inadvertently published PDFs.',
    remediation: 'Add X-Robots-Tag: noindex headers and require authentication for internal documents.',
    risk: 'Informational',
    retrievableDocs: true,
  },
  {
    id: 'doc-office-suite',
    categoryId: 'documents',
    name: 'Office Documents (DOCX / XLSX / PPTX)',
    flag: 'office',
    template: 'site:{domain} (ext:doc OR ext:docx OR ext:xls OR ext:xlsx OR ext:ppt OR ext:pptx)',
    description: 'Discovers Microsoft Office documents and spreadsheets indexed on the target.',
    auditPurpose: 'Audit metadata leakage (author names, internal paths) or internal spreadsheets.',
    remediation: 'Scrub document metadata prior to publishing and move internal sheets behind SSO.',
    risk: 'Exposure Audit',
    retrievableDocs: true,
  },
  {
    id: 'doc-datasets',
    categoryId: 'documents',
    name: 'Structured Datasets (CSV / JSON / XML)',
    flag: 'datasets',
    template: 'site:{domain} (ext:csv OR ext:json OR ext:xml OR ext:yaml)',
    description: 'Surfaces public data exports, configuration feeds, and structured manifests.',
    auditPurpose: 'Verify no internal data exports or unauthenticated API dumps are indexed.',
    remediation: 'Restrict export endpoints to authenticated sessions and enforce proper Content-Disposition.',
    risk: 'Exposure Audit',
    retrievableDocs: true,
  },
  {
    id: 'doc-sensitive-markers',
    categoryId: 'documents',
    name: 'Internal Classification Markers in PDFs',
    flag: 'internal_docs',
    template: 'site:{domain} filetype:pdf ("internal use only" OR "confidential" OR "draft" OR "not for distribution")',
    description: 'Searches indexed PDF text for internal classification banners.',
    auditPurpose: 'Flag sensitive corporate or technical PDFs mistakenly placed in public directories.',
    remediation: 'Remove exposed files from public webroots and submit URL removal requests to search engines.',
    risk: 'Sensitive Hygiene',
    retrievableDocs: true,
  },
  {
    id: 'doc-text-notes',
    categoryId: 'documents',
    name: 'Plain Text & Readme Files',
    flag: 'txt',
    template: 'site:{domain} ext:txt -inurl:robots.txt',
    description: 'Discovers indexed plain-text notes, changelogs, and documentation files.',
    auditPurpose: 'Locate forgotten readme.txt, changelog.txt, or version disclosure files.',
    remediation: 'Exclude build/release notes from production web servers.',
    risk: 'Informational',
    retrievableDocs: true,
  },

  // 2. Directories
  {
    id: 'dir-index-of',
    categoryId: 'directories',
    name: 'Apache / Nginx Directory Listings',
    flag: 'dir_index',
    template: 'site:{domain} intitle:"index of"',
    description: 'Finds directories with AutoIndex enabled exposing raw folder listings.',
    auditPurpose: 'Detect misconfigured web server directory browsing.',
    remediation: 'Disable Options -Indexes in Apache or autoindex off in Nginx.',
    risk: 'Exposure Audit',
  },
  {
    id: 'dir-parent',
    categoryId: 'directories',
    name: 'Parent Directory & Archive Folders',
    flag: 'dir_archives',
    template: 'site:{domain} intitle:"index of" ("parent directory" OR "uploads" OR "backups" OR "files")',
    description: 'Targets browsable upload, media, and archive folders.',
    auditPurpose: 'Identify unauthenticated access to uploaded files or archive directories.',
    remediation: 'Disable directory listing globally and enforce explicit index files or access controls.',
    risk: 'Exposure Audit',
  },
  {
    id: 'dir-s3-listing',
    categoryId: 'directories',
    name: 'IIS / Generic Directory Browsing',
    flag: 'dir_iis',
    template: 'site:{domain} intitle:"Directory Listing For" OR intext:"[To Parent Directory]"',
    description: 'Matches IIS and servlet container directory browsing output.',
    auditPurpose: 'Catch non-Apache web server directory index exposures.',
    remediation: 'Turn off Directory Browsing in IIS / Tomcat default servlets.',
    risk: 'Exposure Audit',
  },

  // 3. API Endpoints
  {
    id: 'api-swagger',
    categoryId: 'api_endpoints',
    name: 'Swagger & OpenAPI Documentation',
    flag: 'swagger',
    template: 'site:{domain} (inurl:swagger OR inurl:api-docs OR inurl:openapi OR intitle:"Swagger UI")',
    description: 'Locates publicly indexed Swagger UI portals and OpenAPI JSON/YAML specs.',
    auditPurpose: 'Map documented and shadow REST API endpoints within authorized scope.',
    remediation: 'Gate internal API documentation behind VPN or developer authentication.',
    risk: 'Attack Surface',
    retrievableDocs: true,
  },
  {
    id: 'api-graphql',
    categoryId: 'api_endpoints',
    name: 'GraphQL Playgrounds & Endpoints',
    flag: 'graphql',
    template: 'site:{domain} (inurl:graphql OR inurl:graphiql OR intitle:"GraphQL Playground")',
    description: 'Finds exposed GraphQL interfaces and interactive schema consoles.',
    auditPurpose: 'Verify introspection is disabled in production and auth is enforced.',
    remediation: 'Disable GraphiQL/Playground and schema introspection in production environments.',
    risk: 'Attack Surface',
  },
  {
    id: 'api-routes',
    categoryId: 'api_endpoints',
    name: 'Versioned REST & WSDL Endpoints',
    flag: 'api_routes',
    template: 'site:{domain} (inurl:"/api/v1" OR inurl:"/api/v2" OR ext:wsdl OR inurl:"?wsdl")',
    description: 'Discovers versioned REST endpoints and legacy SOAP WSDL contracts.',
    auditPurpose: 'Identify deprecated API versions (v1/v2) that may lack current security controls.',
    remediation: 'Retire legacy API versions and enforce consistent gateway authentication.',
    risk: 'Attack Surface',
  },

  // 4. Auth Portals
  {
    id: 'auth-login',
    categoryId: 'auth_portals',
    name: 'Login & Sign-In Portals',
    flag: 'login',
    template: 'site:{domain} (inurl:login OR inurl:signin OR inurl:auth OR intitle:"Sign In")',
    description: 'Enumerates public authentication portals across subdomains.',
    auditPurpose: 'Map all authentication surfaces for MFA, rate-limiting, and SSO consistency checks.',
    remediation: 'Enforce MFA, rate limiting, and unified SSO across all public login portals.',
    risk: 'Attack Surface',
  },
  {
    id: 'auth-admin',
    categoryId: 'auth_portals',
    name: 'Administrative & Control Panels',
    flag: 'admin',
    template: 'site:{domain} (inurl:admin OR inurl:administrator OR inurl:portal OR intitle:"Admin Panel")',
    description: 'Identifies administrative portals and management dashboards.',
    auditPurpose: 'Ensure administrative interfaces are restricted by IP allowlist or zero-trust proxy.',
    remediation: 'Remove admin panels from public internet exposure or enforce hardware-key MFA.',
    risk: 'Exposure Audit',
  },
  {
    id: 'auth-sso',
    categoryId: 'auth_portals',
    name: 'SSO / SAML / OAuth Endpoints',
    flag: 'sso',
    template: 'site:{domain} (inurl:sso OR inurl:saml OR inurl:oauth OR inurl:authorize)',
    description: 'Surfaces identity federation, SAML metadata, and OAuth authorization routes.',
    auditPurpose: 'Audit identity provider endpoints and redirect_uri configurations.',
    remediation: 'Use strict exact-match redirect_uri validation and disable unused OAuth flows.',
    risk: 'Attack Surface',
  },

  // 5. Subdomains
  {
    id: 'sub-wildcard',
    categoryId: 'subdomains',
    name: 'Non-WWW Subdomain Enumeration',
    flag: 'subdomains',
    template: 'site:*.{domain} -site:www.{domain}',
    description: 'Enumerates indexed subdomains excluding the primary www host.',
    auditPurpose: 'Discover forgotten departmental subdomains or legacy microsites.',
    remediation: 'Maintain a continuous DNS & asset inventory and decommission stale subdomains.',
    risk: 'Informational',
  },
  {
    id: 'sub-nonprod',
    categoryId: 'subdomains',
    name: 'Staging, Dev, QA & UAT Hosts',
    flag: 'nonprod',
    template: 'site:{domain} (inurl:staging OR inurl:dev OR inurl:qa OR inurl:uat OR inurl:sandbox OR inurl:test)',
    description: 'Detects indexed pre-production and test environments.',
    auditPurpose: 'Flag staging/dev apps that are publicly reachable without access controls.',
    remediation: 'Place all non-production environments behind VPN or mutual TLS and add noindex.',
    risk: 'Exposure Audit',
  },

  // 6. Cloud Storage
  {
    id: 'cloud-aws-s3',
    categoryId: 'cloud_storage',
    name: 'AWS S3 Bucket References',
    flag: 's3',
    template: 'site:s3.amazonaws.com "{domain}" OR site:s3-*.amazonaws.com "{domain}"',
    description: 'Checks Google’s index for AWS S3 URLs associated with the target domain.',
    auditPurpose: 'Audit whether organization S3 buckets have unintended public object indexing.',
    remediation: 'Enable S3 Block Public Access at the account and bucket levels.',
    risk: 'Exposure Audit',
  },
  {
    id: 'cloud-gcp-azure',
    categoryId: 'cloud_storage',
    name: 'Google Cloud & Azure Blob Storage',
    flag: 'cloud_blobs',
    template: '(site:storage.googleapis.com OR site:blob.core.windows.net OR site:digitaloceanspaces.com) "{domain}"',
    description: 'Searches indexed GCS buckets, Azure Blobs, and DO Spaces mentioning the target.',
    auditPurpose: 'Identify publicly indexed multi-cloud object storage containers.',
    remediation: 'Enforce Uniform Bucket-Level Access and disable anonymous container listing.',
    risk: 'Exposure Audit',
  },
  {
    id: 'cloud-drive-share',
    categoryId: 'cloud_storage',
    name: 'Public Cloud Document Shares',
    flag: 'cloud_shares',
    template: '(site:drive.google.com OR site:docs.google.com OR site:sharepoint.com) "{domain}"',
    description: 'Discovers publicly shared cloud documents referencing the organization domain.',
    auditPurpose: 'Detect overly permissive "Anyone with the link" document sharing.',
    remediation: 'Audit external sharing policies in Workspace / M365 admin consoles.',
    risk: 'Sensitive Hygiene',
  },

  // 7. Parameters
  {
    id: 'param-redirect',
    categoryId: 'parameters',
    name: 'Redirect & Return URL Parameters',
    flag: 'param_redirect',
    template: 'site:{domain} (inurl:"?redirect=" OR inurl:"?next=" OR inurl:"?url=" OR inurl:"?return=" OR inurl:"?dest=")',
    description: 'Finds indexed URLs carrying redirection query parameters.',
    auditPurpose: 'Identify open-redirect and OAuth callback candidates during authorized testing.',
    remediation: 'Validate redirect targets against an explicit allowlist of relative paths or trusted hosts.',
    risk: 'Attack Surface',
  },
  {
    id: 'param-file-path',
    categoryId: 'parameters',
    name: 'File, Document & Template Parameters',
    flag: 'param_file',
    template: 'site:{domain} (inurl:"?file=" OR inurl:"?doc=" OR inurl:"?path=" OR inurl:"?template=" OR inurl:"?page=")',
    description: 'Surfaces endpoints accepting file or path identifiers in query strings.',
    auditPurpose: 'Catalog file-serving routes for strict path canonicalization audits.',
    remediation: 'Map file parameters to opaque database IDs rather than raw filesystem paths.',
    risk: 'Attack Surface',
  },
  {
    id: 'param-search-id',
    categoryId: 'parameters',
    name: 'ID, Search & Callback Parameters',
    flag: 'param_query',
    template: 'site:{domain} (inurl:"?id=" OR inurl:"?q=" OR inurl:"?search=" OR inurl:"?callback=")',
    description: 'Lists parameterized pages for input validation, IDOR, and reflection review.',
    auditPurpose: 'Inventory dynamic query surfaces for authorization and output-encoding checks.',
    remediation: 'Enforce server-side object authorization and contextual output escaping.',
    risk: 'Attack Surface',
  },

  // 8. Config & Backup Audits (Defensive Self-Audit)
  {
    id: 'cfg-env-git',
    categoryId: 'config_audit',
    name: 'Environment & VCS Metadata Audit',
    flag: 'config_env',
    template: 'site:{domain} (inurl:".env" OR inurl:".git/config" OR inurl:".htaccess" OR inurl:"web.config")',
    description: 'Checks if search engines have indexed server configuration or repository files.',
    auditPurpose: 'Defensive hygiene check for exposed .env or .git metadata.',
    remediation: 'Deny HTTP access to dotfiles at the reverse proxy and rotate any exposed credentials immediately.',
    risk: 'Sensitive Hygiene',
  },
  {
    id: 'cfg-backups-sql',
    categoryId: 'config_audit',
    name: 'Backup & Archive Artifact Audit',
    flag: 'config_backups',
    template: 'site:{domain} (ext:bak OR ext:old OR ext:sql OR ext:zip OR ext:tar OR ext:gz)',
    description: 'Audits whether compressed archives, SQL exports, or .bak files are indexed.',
    auditPurpose: 'Ensure deployment scripts do not leave archive artifacts inside public webroots.',
    remediation: 'Store backups in private encrypted buckets outside public serving paths.',
    risk: 'Sensitive Hygiene',
  },
  {
    id: 'cfg-logs-phpinfo',
    categoryId: 'config_audit',
    name: 'Application Logs & Diagnostic Pages',
    flag: 'config_logs',
    template: 'site:{domain} (ext:log OR intitle:"phpinfo()" OR inurl:"server-status")',
    description: 'Detects exposed runtime log files, phpinfo diagnostics, and Apache server-status.',
    auditPurpose: 'Verify diagnostic endpoints are disabled in production.',
    remediation: 'Disable mod_status, remove phpinfo scripts, and ship logs to a central collector.',
    risk: 'Sensitive Hygiene',
  },

  // 9. Errors & Stack Traces
  {
    id: 'err-sql-db',
    categoryId: 'errors',
    name: 'Database & SQL Error Messages',
    flag: 'err_sql',
    template: 'site:{domain} ("SQL syntax" OR "Warning: mysql_" OR "PostgreSQL query failed" OR "ORA-00")',
    description: 'Identifies indexed pages containing verbose database error output.',
    auditPurpose: 'Spot unhandled database exceptions leaking schema details.',
    remediation: 'Return generic error pages in production and log stack traces server-side only.',
    risk: 'Exposure Audit',
  },
  {
    id: 'err-app-trace',
    categoryId: 'errors',
    name: 'Framework Stack Traces & Debug Output',
    flag: 'err_stack',
    template: 'site:{domain} ("Traceback (most recent call last)" OR "Fatal error:" OR "NullReferenceException" OR "Stack Trace:")',
    description: 'Finds indexed Python, PHP, .NET, and Java runtime tracebacks.',
    auditPurpose: 'Detect production services accidentally running with DEBUG=True.',
    remediation: 'Disable debug mode in production and configure custom 500 error handlers.',
    risk: 'Exposure Audit',
  },

  // 10. Code & Paste Mentions
  {
    id: 'leak-github-gitlab',
    categoryId: 'code_leaks',
    name: 'GitHub & GitLab Public References',
    flag: 'repos',
    template: '(site:github.com OR site:gitlab.com OR site:bitbucket.org) "{domain}"',
    description: 'Searches major public code repositories for references to the target domain.',
    auditPurpose: 'Identify public repositories referencing internal endpoints or staging hosts.',
    remediation: 'Enable secret scanning and review public employee/vendor repositories.',
    risk: 'Exposure Audit',
  },
  {
    id: 'leak-pastes-boards',
    categoryId: 'code_leaks',
    name: 'Paste Sites & Public Project Boards',
    flag: 'pastes',
    template: '(site:pastebin.com OR site:trello.com OR site:jsfiddle.net OR site:codepen.io) "{domain}"',
    description: 'Checks indexed paste services and public Kanban boards for domain mentions.',
    auditPurpose: 'Detect accidentally public Trello boards or code snippets mentioning internal URLs.',
    remediation: 'Audit board visibility settings and rotate any accidentally shared tokens.',
    risk: 'Sensitive Hygiene',
  },

  // 11. CMS & Stack Fingerprints
  {
    id: 'cms-wordpress',
    categoryId: 'cms_stack',
    name: 'WordPress Content & XML-RPC',
    flag: 'wordpress',
    template: 'site:{domain} (inurl:wp-content OR inurl:wp-json OR inurl:xmlrpc.php)',
    description: 'Identifies WordPress installations, REST APIs, and plugin paths.',
    auditPurpose: 'Inventory CMS footprint for patch management and plugin hardening.',
    remediation: 'Keep core/plugins updated and disable unused XML-RPC endpoints.',
    risk: 'Informational',
  },
  {
    id: 'cms-atlassian-dev',
    categoryId: 'cms_stack',
    name: 'Jira, Confluence & CI/CD Portals',
    flag: 'devtools',
    template: 'site:{domain} (inurl:confluence OR inurl:jira OR intitle:"Dashboard [Jenkins]" OR intitle:"Grafana" OR intitle:"Kibana")',
    description: 'Detects indexed engineering collaboration, CI/CD, and observability tools.',
    auditPurpose: 'Confirm internal engineering tools are not exposed without authentication.',
    remediation: 'Require SSO authentication and restrict internal dashboards to corporate networks.',
    risk: 'Exposure Audit',
  },

  // 12. Governance & Security Files
  {
    id: 'gov-security-txt',
    categoryId: 'governance',
    name: 'Security.txt & Vulnerability Policies',
    flag: 'security_txt',
    template: 'site:{domain} (inurl:"/.well-known/security.txt" OR inurl:security.txt OR "vulnerability disclosure")',
    description: 'Finds the target’s RFC 9116 security.txt and bug bounty / disclosure policy.',
    auditPurpose: 'Confirm official reporting contacts and authorized testing scope before testing.',
    remediation: 'Maintain an accurate /.well-known/security.txt per RFC 9116.',
    risk: 'Informational',
    retrievableDocs: true,
  },
  {
    id: 'gov-robots-sitemap',
    categoryId: 'governance',
    name: 'Robots.txt & Sitemap Indexes',
    flag: 'robots',
    template: 'site:{domain} (inurl:robots.txt OR inurl:sitemap.xml)',
    description: 'Locates crawler directives and XML sitemaps indexed across subdomains.',
    auditPurpose: 'Review disallowed paths and verify sensitive routes are protected by auth, not robots.txt.',
    remediation: 'Never rely on robots.txt Disallow for access control; enforce server-side authentication.',
    risk: 'Informational',
    retrievableDocs: true,
  },
];
