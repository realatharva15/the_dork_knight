export function generatePythonCliSource(): string {
  return `#!/usr/bin/env python3
"""
The Dork Knight — Two-Phase Google Dorking & OSINT Document Discovery CLI
-------------------------------------------------------------------------
Phase 1 (Discovery): Build comprehensive Google Dork queries, open searches
or query Google Custom Search JSON API, and stage discovered document URLs
into a local manifest without automatically downloading any files.

Phase 2 (Retrieval): Explicitly inspect and selectively retrieve staged public
documents (PDF, DOCX, XLSX, CSV, TXT, etc.) from the manifest.

Use strictly for authorized bug bounty scopes, OSINT research, and defensive
attack-surface audits.
"""

from __future__ import annotations

import argparse
import datetime
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import webbrowser
from pathlib import Path
from typing import Dict, List, Optional

# ---------------------------------------------------------------------------
# ANSI Colors (Truecolor with graceful NO_COLOR support)
# ---------------------------------------------------------------------------
USE_COLOR = sys.stdout.isatty() and os.environ.get("NO_COLOR") is None

RESET = "\\033[0m"
BOLD = "\\033[1m"
DIM = "\\033[2m"
GOLD = "\\033[38;2;234;179;8m"
SLATE = "\\033[38;2;148;163;184m"
WHITE = "\\033[38;2;241;245;249m"
CYAN = "\\033[38;2;56;189;248m"
GREEN = "\\033[38;2;52;211;153m"
RED = "\\033[38;2;248;113;113m"

# Classic Google 4-color palette for "Dork"
G_BLUE = "\\033[38;2;66;133;244m"
G_RED = "\\033[38;2;234;67;53m"
G_YELLOW = "\\033[38;2;251;188;5m"
G_GREEN = "\\033[38;2;52;168;83m"


def c(text: str, color: str) -> str:
    if not USE_COLOR:
        return text
    return f"{color}{text}{RESET}"


def print_banner() -> None:
    bat_left = [
        "    _,    _   _    ,_    ",
        " .o888P     Y8o8Y     Y888o. ",
        " d88888      888      88888b ",
        "d888888b_  _d888b_  _d888888b",
        "88888888888888888888888888888",
        "Y8888P'Y888P'Y8P'Y888P'Y8888P",
        "  'Y'   'Y'   '   'Y'   'Y'  ",
    ]
    bat_right = bat_left

    dork_colored = (
        c("D", BOLD + G_BLUE)
        + c("o", BOLD + G_RED)
        + c("r", BOLD + G_YELLOW)
        + c("k", BOLD + G_GREEN)
    )
    title_line = f"  {c('THE', BOLD + WHITE)} {dork_colored} {c('KNIGHT', BOLD + WHITE)}  "
    sub_line = c("  Authorized OSINT & Two-Phase Google Dorking CLI  ", SLATE)

    print()
    for i in range(len(bat_left)):
        left = c(bat_left[i], GOLD)
        right = c(bat_right[i], GOLD)
        if i == 2:
            mid = title_line.center(34 if not USE_COLOR else 34 + (len(title_line) - len("  THE Dork KNIGHT  ")))
        elif i == 4:
            mid = sub_line.center(34 if not USE_COLOR else 34 + (len(sub_line) - len("  Authorized OSINT & Two-Phase Google Dorking CLI  ")))
        else:
            mid = " " * 34
        print(f"  {left}   {mid}   {right}")
    print()


# ---------------------------------------------------------------------------
# Comprehensive Dork Catalog (All 12 Professional Bug Bounty & OSINT Suites)
# ---------------------------------------------------------------------------
SAFE_DOC_EXTENSIONS = {
    "pdf", "doc", "docx", "xls", "xlsx", "ppt", "pptx",
    "csv", "txt", "json", "xml", "yaml", "yml", "rtf", "odt",
}

DORK_SUITES: Dict[str, List[Dict[str, str]]] = {
    "documents": [
        {
            "name": "Indexed PDF Documents",
            "query": "site:{domain} filetype:pdf",
            "purpose": "Inventory public PDFs, manuals, and whitepapers.",
        },
        {
            "name": "Office Documents (DOCX/XLSX/PPTX)",
            "query": "site:{domain} (ext:doc OR ext:docx OR ext:xls OR ext:xlsx OR ext:ppt OR ext:pptx)",
            "purpose": "Audit indexed spreadsheets, presentations, and Word docs.",
        },
        {
            "name": "Structured Datasets (CSV/JSON/XML/YAML)",
            "query": "site:{domain} (ext:csv OR ext:json OR ext:xml OR ext:yaml)",
            "purpose": "Locate public structured data feeds and manifests.",
        },
        {
            "name": "Internal Classification Markers",
            "query": 'site:{domain} filetype:pdf ("internal use only" OR "confidential" OR "draft" OR "not for distribution")',
            "purpose": "Flag PDFs containing internal-only markers for defensive remediation.",
        },
        {
            "name": "Plain Text Notes",
            "query": "site:{domain} ext:txt -inurl:robots.txt",
            "purpose": "Discover indexed readme, changelog, and text artifacts.",
        },
    ],
    "directories": [
        {
            "name": "Apache / Nginx AutoIndex Listings",
            "query": 'site:{domain} intitle:"index of"',
            "purpose": "Detect browsable directory listings.",
        },
        {
            "name": "Upload & Archive Directories",
            "query": 'site:{domain} intitle:"index of" ("parent directory" OR "uploads" OR "backups" OR "files")',
            "purpose": "Identify exposed media or archive folder indexes.",
        },
        {
            "name": "IIS / Servlet Directory Listings",
            "query": 'site:{domain} intitle:"Directory Listing For" OR intext:"[To Parent Directory]"',
            "purpose": "Spot IIS or Java servlet directory browsing.",
        },
    ],
    "api_endpoints": [
        {
            "name": "Swagger / OpenAPI Documentation",
            "query": 'site:{domain} (inurl:swagger OR inurl:api-docs OR inurl:openapi OR intitle:"Swagger UI")',
            "purpose": "Map publicly indexed REST API specifications.",
        },
        {
            "name": "GraphQL Playgrounds",
            "query": 'site:{domain} (inurl:graphql OR inurl:graphiql OR intitle:"GraphQL Playground")',
            "purpose": "Check for exposed GraphQL introspection interfaces.",
        },
        {
            "name": "Versioned REST & WSDL Endpoints",
            "query": 'site:{domain} (inurl:"/api/v1" OR inurl:"/api/v2" OR ext:wsdl OR inurl:"?wsdl")',
            "purpose": "Discover legacy v1/v2 API routes and SOAP contracts.",
        },
    ],
    "auth_portals": [
        {
            "name": "Login & Authentication Portals",
            "query": 'site:{domain} (inurl:login OR inurl:signin OR inurl:auth OR intitle:"Sign In")',
            "purpose": "Enumerate login surfaces for MFA & SSO consistency checks.",
        },
        {
            "name": "Administrative Panels",
            "query": 'site:{domain} (inurl:admin OR inurl:administrator OR inurl:portal OR intitle:"Admin Panel")',
            "purpose": "Locate publicly reachable administrative consoles.",
        },
        {
            "name": "SSO / SAML / OAuth Endpoints",
            "query": "site:{domain} (inurl:sso OR inurl:saml OR inurl:oauth OR inurl:authorize)",
            "purpose": "Map identity federation and OAuth endpoints.",
        },
    ],
    "subdomains": [
        {
            "name": "Non-WWW Subdomain Enumeration",
            "query": "site:*.{domain} -site:www.{domain}",
            "purpose": "Discover indexed subdomains beyond www.",
        },
        {
            "name": "Staging, Dev, QA & UAT Hosts",
            "query": "site:{domain} (inurl:staging OR inurl:dev OR inurl:qa OR inurl:uat OR inurl:sandbox OR inurl:test)",
            "purpose": "Identify pre-production environments indexed by search engines.",
        },
    ],
    "cloud_storage": [
        {
            "name": "AWS S3 Buckets",
            "query": 'site:s3.amazonaws.com "{domain}" OR site:s3-*.amazonaws.com "{domain}"',
            "purpose": "Audit indexed S3 buckets referencing the target domain.",
        },
        {
            "name": "GCP Storage & Azure Blobs",
            "query": '(site:storage.googleapis.com OR site:blob.core.windows.net OR site:digitaloceanspaces.com) "{domain}"',
            "purpose": "Audit multi-cloud public object store references.",
        },
        {
            "name": "Public Cloud Document Shares",
            "query": '(site:drive.google.com OR site:docs.google.com OR site:sharepoint.com) "{domain}"',
            "purpose": "Detect overly broad link-sharing permissions.",
        },
    ],
    "parameters": [
        {
            "name": "Redirect & Return Parameters",
            "query": 'site:{domain} (inurl:"?redirect=" OR inurl:"?next=" OR inurl:"?url=" OR inurl:"?return=" OR inurl:"?dest=")',
            "purpose": "Catalog redirection parameters for validation audits.",
        },
        {
            "name": "File & Template Parameters",
            "query": 'site:{domain} (inurl:"?file=" OR inurl:"?doc=" OR inurl:"?path=" OR inurl:"?template=" OR inurl:"?page=")',
            "purpose": "Identify file-serving query parameters.",
        },
        {
            "name": "ID & Search Query Parameters",
            "query": 'site:{domain} (inurl:"?id=" OR inurl:"?q=" OR inurl:"?search=" OR inurl:"?callback=")',
            "purpose": "Inventory dynamic query endpoints.",
        },
    ],
    "config_audit": [
        {
            "name": "Config & Dotfile Hygiene Audit",
            "query": 'site:{domain} (inurl:".env" OR inurl:".git/config" OR inurl:".htaccess" OR inurl:"web.config")',
            "purpose": "Defensive check for exposed config/VCS metadata.",
        },
        {
            "name": "Backup & Archive Audit",
            "query": "site:{domain} (ext:bak OR ext:old OR ext:sql OR ext:zip OR ext:tar OR ext:gz)",
            "purpose": "Verify deployment backups are not left in webroots.",
        },
        {
            "name": "Log & Diagnostic Endpoints",
            "query": 'site:{domain} (ext:log OR intitle:"phpinfo()" OR inurl:"server-status")',
            "purpose": "Spot exposed runtime logs and diagnostic pages.",
        },
    ],
    "errors": [
        {
            "name": "SQL & Database Errors",
            "query": 'site:{domain} ("SQL syntax" OR "Warning: mysql_" OR "PostgreSQL query failed" OR "ORA-00")',
            "purpose": "Identify unhandled SQL error pages.",
        },
        {
            "name": "Runtime Stack Traces",
            "query": 'site:{domain} ("Traceback (most recent call last)" OR "Fatal error:" OR "NullReferenceException" OR "Stack Trace:")',
            "purpose": "Detect production apps running with verbose debug traces.",
        },
    ],
    "code_leaks": [
        {
            "name": "GitHub / GitLab / Bitbucket References",
            "query": '(site:github.com OR site:gitlab.com OR site:bitbucket.org) "{domain}"',
            "purpose": "Review public repositories mentioning the target domain.",
        },
        {
            "name": "Paste Sites & Public Boards",
            "query": '(site:pastebin.com OR site:trello.com OR site:jsfiddle.net OR site:codepen.io) "{domain}"',
            "purpose": "Spot accidentally public Trello boards or code pastes.",
        },
    ],
    "cms_stack": [
        {
            "name": "WordPress Footprint",
            "query": "site:{domain} (inurl:wp-content OR inurl:wp-json OR inurl:xmlrpc.php)",
            "purpose": "Inventory WordPress paths and REST endpoints.",
        },
        {
            "name": "Jira, Confluence, Jenkins, Grafana & Kibana",
            "query": 'site:{domain} (inurl:confluence OR inurl:jira OR intitle:"Dashboard [Jenkins]" OR intitle:"Grafana" OR intitle:"Kibana")',
            "purpose": "Audit internal engineering tools for proper access controls.",
        },
    ],
    "governance": [
        {
            "name": "RFC 9116 security.txt & Policies",
            "query": 'site:{domain} (inurl:"/.well-known/security.txt" OR inurl:security.txt OR "vulnerability disclosure")',
            "purpose": "Confirm authorized reporting contacts and scope.",
        },
        {
            "name": "Robots.txt & Sitemap Indexes",
            "query": "site:{domain} (inurl:robots.txt OR inurl:sitemap.xml)",
            "purpose": "Review crawler directives and indexed sitemaps.",
        },
    ],
}


def normalize_domain(raw: str) -> str:
    cleaned = raw.strip().lower()
    cleaned = re.sub(r"^https?://", "", cleaned)
    cleaned = cleaned.split("/")[0]
    return cleaned


def google_search_url(query: str) -> str:
    return "https://www.google.com/search?q=" + urllib.parse.quote_plus(query)


def sanitize_filename(name: str) -> str:
    base = name.split("?")[0].split("#")[0]
    base = re.sub(r"[^a-zA-Z0-9._-]", "_", base).lstrip(".")
    return base or "discovered_document"


def extract_filename(url: str, fallback_ext: str = "pdf") -> str:
    parsed = urllib.parse.urlparse(url)
    parts = [p for p in parsed.path.split("/") if p]
    if parts and "." in parts[-1]:
        return sanitize_filename(parts[-1])
    host = sanitize_filename(parsed.netloc or "target")
    return f"{host}_document.{fallback_ext}"


def append_modifiers(
    base_query: str,
    keyword: Optional[str] = None,
    exact: Optional[str] = None,
    exclude: Optional[str] = None,
    after_date: Optional[str] = None,
    before_date: Optional[str] = None,
    around: Optional[str] = None,
) -> str:
    tokens = [base_query]
    if keyword:
        tokens.append(keyword if ":" in keyword else f'intext:"{keyword}"')
    if exact:
        tokens.append(f'"{exact}"')
    if around and ":" in around:
        parts = around.split(":", 2)
        if len(parts) == 3 and parts[1].isdigit():
            tokens.append(f"{parts[0]} AROUND({parts[1]}) {parts[2]}")
    if exclude:
        for item in re.split(r"[\\s,]+", exclude.strip()):
            if item:
                tokens.append(item if item.startswith("-") else f"-{item}")
    if after_date:
        tokens.append(f"after:{after_date}")
    if before_date:
        tokens.append(f"before:{before_date}")
    return " ".join(tokens)


def query_google_cse(query: str, api_key: str, cx: str, num: int = 10) -> List[Dict[str, str]]:
    """Query the official Google Custom Search JSON API (no scraping)."""
    params = urllib.parse.urlencode({
        "key": api_key,
        "cx": cx,
        "q": query,
        "num": min(max(1, num), 10),
    })
    endpoint = f"https://www.googleapis.com/customsearch/v1?{params}"
    req = urllib.request.Request(endpoint, headers={"User-Agent": "TheDorkKnight/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            payload = json.loads(resp.read().decode("utf-8"))
            items = payload.get("items", [])
            results = []
            for item in items:
                link = item.get("link")
                if link:
                    results.append({
                        "url": link,
                        "title": item.get("title", ""),
                        "snippet": item.get("snippet", ""),
                    })
            return results
    except urllib.error.HTTPError as exc:
        print(c(f"  [!] Google CSE API HTTP {exc.code}: {exc.reason}", RED))
    except Exception as exc:
        print(c(f"  [!] Google CSE request failed: {exc}", RED))
    return []


def load_manifest(path: Path) -> Dict:
    if path.exists():
        try:
            return json.loads(path.read_text(encoding="utf-8"))
        except Exception:
            pass
    return {"domain": "", "generated_at": "", "queries": [], "discovered_files": []}


def save_manifest(path: Path, data: Dict) -> None:
    path.write_text(json.dumps(data, indent=2), encoding="utf-8")


# ---------------------------------------------------------------------------
# Phase 1: Discovery (Lists queries & stages URLs — NEVER auto-downloads)
# ---------------------------------------------------------------------------
def run_discovery(args: argparse.Namespace) -> int:
    domain = normalize_domain(args.domain)
    manifest_path = Path(args.manifest)
    manifest = load_manifest(manifest_path)

    queries: List[Dict[str, str]] = []

    if args.filetype:
        ft = args.filetype.lower().lstrip(".")
        if ft == "all-docs":
            raw_q = f"site:{domain} (filetype:pdf OR ext:docx OR ext:xlsx OR ext:pptx OR ext:csv OR ext:txt)"
        else:
            raw_q = f"site:{domain} filetype:{ft}"
        full_q = append_modifiers(
            raw_q, args.keyword, args.exact, args.exclude, args.after, args.before, args.around
        )
        queries.append({
            "suite": "filetype",
            "name": f"Filetype Discovery (.{ft})",
            "query": full_q,
            "google_url": google_search_url(full_q),
        })

    selected_suites: List[str] = []
    if args.all:
        selected_suites = list(DORK_SUITES.keys())
    elif args.preset:
        if args.preset not in DORK_SUITES:
            print(c(f"[!] Unknown preset '{args.preset}'. Available: {', '.join(DORK_SUITES.keys())}", RED))
            return 1
        selected_suites = [args.preset]
    elif not args.filetype:
        selected_suites = ["documents"]

    for suite_key in selected_suites:
        for tpl in DORK_SUITES[suite_key]:
            if args.filetype == "pdf" and tpl["query"] == "site:{domain} filetype:pdf":
                continue
            raw_q = tpl["query"].replace("{domain}", domain)
            full_q = append_modifiers(
                raw_q, args.keyword, args.exact, args.exclude, args.after, args.before, args.around
            )
            queries.append({
                "suite": suite_key,
                "name": tpl["name"],
                "query": full_q,
                "google_url": google_search_url(full_q),
            })

    print(c(f"Phase 1 — Discovery & Listing for {domain}", BOLD + WHITE))
    print(c("No files are downloaded in Phase 1. Discovered URLs are staged for Phase 2.", SLATE))
    print()

    api_key = args.api_key or os.environ.get("GOOGLE_CSE_API_KEY", "")
    cx = args.cx or os.environ.get("GOOGLE_CSE_CX", "")
    existing_urls = {entry["url"] for entry in manifest.get("discovered_files", [])}
    staged_files = list(manifest.get("discovered_files", []))

    for idx, q in enumerate(queries, start=1):
        suite_label = f"({q['suite']})"
        print(f"  {c(f'[{idx:02d}]', GOLD)} {c(q['name'], BOLD + WHITE)} {c(suite_label, SLATE)}")
        print(f"       Dork : {c(q['query'], CYAN)}")
        print(f"       Link : {c(q['google_url'], SLATE)}")

        if args.open:
            webbrowser.open(q["google_url"])
            time.sleep(0.4)

        if args.api:
            if not api_key or not cx:
                print(c("       [!] --api requires GOOGLE_CSE_API_KEY and GOOGLE_CSE_CX.", RED))
            else:
                hits = query_google_cse(q["query"], api_key, cx, num=args.limit)
                for hit in hits:
                    url = hit["url"]
                    if url not in existing_urls:
                        existing_urls.add(url)
                        ext = Path(urllib.parse.urlparse(url).path).suffix.lstrip(".").lower() or (args.filetype or "html")
                        staged_files.append({
                            "id": len(staged_files) + 1,
                            "url": url,
                            "filename": extract_filename(url, ext),
                            "extension": ext,
                            "domain": domain,
                            "source_query": q["query"],
                            "title": hit.get("title", ""),
                            "status": "staged",
                        })
                        print(f"       {c('+', GREEN)} Staged: {url}")
        print()

    # Optional manual URL staging via --add-url
    if args.add_url:
        for raw_url in args.add_url:
            parsed = urllib.parse.urlparse(raw_url)
            if parsed.scheme in {"http", "https"} and raw_url not in existing_urls:
                existing_urls.add(raw_url)
                ext = Path(parsed.path).suffix.lstrip(".").lower() or (args.filetype or "pdf")
                staged_files.append({
                    "id": len(staged_files) + 1,
                    "url": raw_url,
                    "filename": extract_filename(raw_url, ext),
                    "extension": ext,
                    "domain": domain,
                    "source_query": "manual-stage",
                    "title": "",
                    "status": "staged",
                })
                print(f"  {c('+', GREEN)} Staged manual URL: {raw_url}")

    manifest["domain"] = domain
    manifest["generated_at"] = datetime.datetime.now(datetime.timezone.utc).isoformat()
    manifest["queries"] = queries
    manifest["discovered_files"] = staged_files
    save_manifest(manifest_path, manifest)

    print(c(f"Saved {len(queries)} queries and {len(staged_files)} staged URLs to {manifest_path}", GREEN))
    print(c(f"Next step (Phase 2): python3 {Path(sys.argv[0]).name} retrieve --list -m {manifest_path}", GOLD))
    print()
    return 0


# ---------------------------------------------------------------------------
# Phase 2: Retrieval (Explicit, user-triggered download of staged documents)
# ---------------------------------------------------------------------------
def download_file(url: str, dest_dir: Path, filename: str, max_mb: int = 50) -> bool:
    parsed = urllib.parse.urlparse(url)
    if parsed.scheme not in {"http", "https"}:
        print(c(f"  [!] Skipping unsupported URL scheme: {url}", RED))
        return False

    safe_name = sanitize_filename(filename)
    dest_dir.mkdir(parents=True, exist_ok=True)
    target = (dest_dir / safe_name).resolve()
    if not str(target).startswith(str(dest_dir.resolve())):
        print(c(f"  [!] Blocked unsafe path traversal for {filename}", RED))
        return False

    req = urllib.request.Request(url, headers={"User-Agent": "TheDorkKnight/1.0"})
    max_bytes = max_mb * 1024 * 1024

    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            content_len = resp.headers.get("Content-Length")
            if content_len and int(content_len) > max_bytes:
                print(c(f"  [!] Skipped {safe_name}: exceeds {max_mb}MB safety limit.", RED))
                return False

            data = bytearray()
            while True:
                chunk = resp.read(65536)
                if not chunk:
                    break
                data.extend(chunk)
                if len(data) > max_bytes:
                    print(c(f"  [!] Aborted {safe_name}: stream exceeded {max_mb}MB limit.", RED))
                    return False

            target.write_bytes(bytes(data))
            print(f"  {c('OK', GREEN)} Downloaded {safe_name} ({len(data):,} bytes) -> {target}")
            return True
    except Exception as exc:
        print(c(f"  [!] Failed {url}: {exc}", RED))
        return False


def run_retrieve(args: argparse.Namespace) -> int:
    manifest_path = Path(args.manifest)
    if not manifest_path.exists():
        print(c(f"[!] Manifest not found: {manifest_path}. Run Phase 1 discovery first.", RED))
        return 1

    manifest = load_manifest(manifest_path)
    files: List[Dict] = manifest.get("discovered_files", [])

    if not files:
        print(c("[!] No staged files found in manifest.", SLATE))
        print(c("    Run Phase 1 with --api (Google CSE) or --add-url <URL> to stage discovered files.", SLATE))
        return 0

    if args.list or (not args.id and not args.all_docs):
        print(c(f"Phase 2 — Staged Files in {manifest_path}", BOLD + WHITE))
        print()
        for entry in files:
            ext = entry.get("extension", "unknown")
            status = entry.get("status", "staged")
            print(f"  [{entry['id']:02d}] {c(entry['filename'], BOLD + WHITE)} ({ext}) · {status}")
            print(f"       {c(entry['url'], SLATE)}")
        print()
        print(c("To retrieve specific files: python3 dork_knight.py retrieve --id 1,2", GOLD))
        print(c("To retrieve all public docs: python3 dork_knight.py retrieve --all-docs", GOLD))
        return 0

    target_ids: Optional[set] = None
    if args.id:
        target_ids = {int(x.strip()) for x in args.id.split(",") if x.strip().isdigit()}

    out_dir = Path(args.out) / sanitize_filename(manifest.get("domain") or "retrieved")
    downloaded_count = 0

    for entry in files:
        ext = entry.get("extension", "").lower()
        if target_ids is not None and entry["id"] not in target_ids:
            continue
        if args.all_docs and ext not in SAFE_DOC_EXTENSIONS:
            print(c(f"  [-] Skipping non-document extension '.{ext}' ({entry['filename']}) in --all-docs mode.", SLATE))
            continue

        ok = download_file(entry["url"], out_dir, entry["filename"])
        if ok:
            entry["status"] = "downloaded"
            downloaded_count += 1

    save_manifest(manifest_path, manifest)
    print()
    print(c(f"Phase 2 complete: {downloaded_count} file(s) saved under {out_dir}", GREEN))
    return 0


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="dork_knight.py",
        description="The Dork Knight — Two-Phase Google Dorking & OSINT Document Discovery Tool",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog=(
            "Examples:\\n"
            "  Phase 1 (List PDFs only):   python3 dork_knight.py -d example.com -f pdf\\n"
            "  Phase 1 (All techniques):   python3 dork_knight.py -d example.com --all\\n"
            "  Phase 1 (Stage via CSE):    python3 dork_knight.py -d example.com -f pdf --api\\n"
            "  Phase 1 (Stage manual URL): python3 dork_knight.py -d example.com -f pdf --add-url https://example.com/guide.pdf\\n"
            "  Phase 2 (List staged):      python3 dork_knight.py retrieve --list\\n"
            "  Phase 2 (Download IDs):     python3 dork_knight.py retrieve --id 1,2 -o ./downloads\\n"
        ),
    )

    subparsers = parser.add_subparsers(dest="command")

    # Phase 2 subcommand: retrieve
    ret = subparsers.add_parser("retrieve", help="Phase 2: Inspect and retrieve previously staged documents")
    ret.add_argument("-m", "--manifest", default="dork_manifest.json", help="Path to discovery manifest JSON")
    ret.add_argument("-l", "--list", action="store_true", help="List staged files without downloading")
    ret.add_argument("-i", "--id", help="Comma-separated file IDs to download (e.g. 1,3)")
    ret.add_argument("--all-docs", action="store_true", help="Download all staged public document filetypes")
    ret.add_argument("-o", "--out", default="./downloads", help="Output directory (default: ./downloads)")

    # Phase 1 flags (top-level)
    parser.add_argument("-d", "--domain", help="Target domain (e.g. example.com)")
    parser.add_argument("-f", "--filetype", help="File extension to dork (e.g. pdf, docx, xlsx, all-docs)")
    parser.add_argument("-p", "--preset", help=f"Dork suite preset ({', '.join(DORK_SUITES.keys())})")
    parser.add_argument("--all", action="store_true", help="Generate all 12 bug bounty & OSINT dork suites")
    parser.add_argument("-k", "--keyword", help="Additional keyword or intext filter")
    parser.add_argument("--exact", help="Exact quoted phrase filter")
    parser.add_argument("-e", "--exclude", help="Space or comma-separated terms to exclude (e.g. www,blog)")
    parser.add_argument("--after", help="Filter results indexed after YYYY-MM-DD")
    parser.add_argument("--before", help="Filter results indexed before YYYY-MM-DD")
    parser.add_argument("--around", help="Proximity filter formatted as word1:distance:word2")
    parser.add_argument("-m", "--manifest", default="dork_manifest.json", help="Manifest JSON output path")
    parser.add_argument("--open", action="store_true", help="Open generated Google Search queries in default browser")
    parser.add_argument("--api", action="store_true", help="Query Google Custom Search JSON API and stage results")
    parser.add_argument("--api-key", help="Google Custom Search API key (or GOOGLE_CSE_API_KEY env)")
    parser.add_argument("--cx", help="Google Custom Search Engine ID (or GOOGLE_CSE_CX env)")
    parser.add_argument("--limit", type=int, default=10, help="Max API results per query (1-10)")
    parser.add_argument("--add-url", action="append", help="Manually stage a discovered URL into the manifest")
    parser.add_argument("--no-color", action="store_true", help="Disable ANSI color output")

    return parser


def main() -> int:
    global USE_COLOR
    parser = build_parser()
    args = parser.parse_args()

    if getattr(args, "no_color", False):
        USE_COLOR = False

    print_banner()

    if args.command == "retrieve":
        return run_retrieve(args)

    if not args.domain:
        parser.print_help()
        return 0

    return run_discovery(args)


if __name__ == "__main__":
    raise SystemExit(main())
`;
}
