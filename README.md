# 🧬 Project Acritarch — Agent-First Docs & MCP Gateway

<!-- github-badges:start -->
[![Stars](https://img.shields.io/github/stars/InforttsOrg/project-acritarch?style=flat-square&logo=github)](https://github.com/InforttsOrg/project-acritarch/stargazers) [![Forks](https://img.shields.io/github/forks/InforttsOrg/project-acritarch?style=flat-square&logo=github)](https://github.com/InforttsOrg/project-acritarch/network/members) [![Watchers](https://img.shields.io/github/watchers/InforttsOrg/project-acritarch?style=flat-square&logo=github)](https://github.com/InforttsOrg/project-acritarch/watchers) [![Issues](https://img.shields.io/github/issues/InforttsOrg/project-acritarch?style=flat-square)](https://github.com/InforttsOrg/project-acritarch/issues) [![Pull Requests](https://img.shields.io/github/issues-pr/InforttsOrg/project-acritarch?style=flat-square)](https://github.com/InforttsOrg/project-acritarch/pulls) [![Contributors](https://img.shields.io/github/contributors/InforttsOrg/project-acritarch?style=flat-square)](https://github.com/InforttsOrg/project-acritarch/graphs/contributors)

[![Last Commit](https://img.shields.io/github/last-commit/InforttsOrg/project-acritarch?style=flat-square)](https://github.com/InforttsOrg/project-acritarch/commits) [![Commit Activity](https://img.shields.io/github/commit-activity/m/InforttsOrg/project-acritarch?style=flat-square)](https://github.com/InforttsOrg/project-acritarch/pulse) [![Top Language](https://img.shields.io/github/languages/top/InforttsOrg/project-acritarch?style=flat-square)](https://github.com/InforttsOrg/project-acritarch) [![Repo Size](https://img.shields.io/github/repo-size/InforttsOrg/project-acritarch?style=flat-square)](https://github.com/InforttsOrg/project-acritarch) [![License](https://img.shields.io/github/license/InforttsOrg/project-acritarch?style=flat-square)](https://github.com/InforttsOrg/project-acritarch) [![Release](https://img.shields.io/github/v/release/InforttsOrg/project-acritarch?include_prereleases&style=flat-square)](https://github.com/InforttsOrg/project-acritarch/releases) [![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg?style=flat-square)](https://github.com/InforttsOrg/project-acritarch/pulls)

[![CI: Ci](https://github.com/InforttsOrg/project-acritarch/actions/workflows/ci.yml/badge.svg)](https://github.com/InforttsOrg/project-acritarch/actions/workflows/ci.yml)
<!-- github-badges:end -->

> **Status:** Operational — Swagger API Hub + MCP Gateway serving
> **Operational Domain:** `docs.infortts.site`
> **Private Container Network Port:** `8035`

---

## 🚀 Overview

Acritarch is the decentralized knowledge indexing engine and Model Context Protocol (MCP) gateway for the Infortts Autonomous Swarm. It translates architectural blueprints, code schemas, and active tasks into developer-friendly websites and LLM-scannable protocols, allowing Meeseeks to navigate the codebase with supreme precision.

---

## 📂 Project Directory Structure

```
projects/acritarch/
├── .version               # Semantic version tracking (single source of truth)
├── .github/workflows/ci.yml
├── LICENSE
├── README.md              # Project onboarding & setup instructions
├── dev.sh                 # Local dev orchestration script
├── validate-release.sh    # Release verification script
└── server/                # Python MCP Gateway
    ├── main.py            # FastAPI app: Swagger hub, service registry API, MCP JSON-RPC endpoint
    ├── registry.py        # Multi-service registry + aggregated OpenAPI 3.0 specifications
    ├── parser.py          # Markdown structure indexing compiler
    ├── requirements.txt
    └── test_server.py     # unittest suite run by the release gate
```

### HTTP Surface
| Method | Path | Purpose |
| ------ | ---- | ------- |
| `GET`  | `/health` | Liveness probe + indexed service count |
| `GET`  | `/docs` | Mobile-first Swagger UI hub (`?service=<service_id>`) |
| `GET`  | `/api/services` | Service registry listing (filter with `?category=`) |
| `GET`  | `/api/services/{service_id}` | Full metadata for one service |
| `GET`  | `/api/specs/{service_id}` | Aggregated OpenAPI 3.0 JSON spec |
| `GET`  | `/api/docs/{service_id}/markdown` | Indexed project markdown (README, MINDMAP, AGENTS, …) |
| `GET`  | `/api/search?q=` | Cross-ecosystem endpoint/description search |
| `POST` | `/mcp` | MCP JSON-RPC 2.0 gateway (`tools/list`, `tools/call`) |

---

## ⚡ Developer Setup & Orchestration

### 1. Requirements Compilation
* **Python SDK:** Python `3.10+`. Install server dependencies with `pip install -r server/requirements.txt`.
* **Swarm root:** markdown indexing resolves the swarm checkout automatically
  (`ACRITARCH_INFORTTS_ROOT` → `/opt/infortts` → `/Users/admin/rttss-sahil/inforttsOrg`). Set
  `ACRITARCH_INFORTTS_ROOT` if your checkout lives elsewhere.
* **Static Assets:** The Swagger UI hub is self-contained and served by the FastAPI app itself.

### 2. Run Local Stack
To run the Central Docs & MCP Gateway on port `8035`:
```bash
./dev.sh            # or ./dev.sh backend
./dev.sh install    # install server dependencies
./dev.sh clean      # remove caches
```

### 3. Release Verification
To verify Markdown parsing, run JSON-RPC schema tests without touching the version:
```bash
./validate-release.sh --test-only
```
Omitting `--test-only` performs the same validation and also bumps the patch
version in `.version` (the release path used by maintainers).

## Serverless (Cloudflare Worker + KV)

```bash
cd server
node --test worker.test.mjs                                   # run unit tests
python3 export-kv.py > /tmp/acritarch-kv.json                 # export registry & specs
wrangler kv bulk put --binding ACRITARCH_KV /tmp/acritarch-kv.json --remote
wrangler deploy                                               # deploy to Cloudflare Workers (acritarch-backend)
```

<!-- github-insights:start -->

---

## Star History

<a href="https://star-history.com/#InforttsOrg/project-acritarch&Date">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=InforttsOrg/project-acritarch&type=Date&theme=dark" />
    <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=InforttsOrg/project-acritarch&type=Date" />
    <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=InforttsOrg/project-acritarch&type=Date" />
  </picture>
</a>

## Contributors & Activity

<a href="https://github.com/InforttsOrg/project-acritarch/graphs/contributors">
  <img alt="Contributors" src="https://contrib.rocks/image?repo=InforttsOrg/project-acritarch" />
</a>

- [Pulse & Summary](https://github.com/InforttsOrg/project-acritarch/pulse) · [Commit Activity](https://github.com/InforttsOrg/project-acritarch/graphs/commit-activity) · [Contributors Graph](https://github.com/InforttsOrg/project-acritarch/graphs/contributors) · [Network Graph](https://github.com/InforttsOrg/project-acritarch/network) · [Issues](https://github.com/InforttsOrg/project-acritarch/issues) · [Pull Requests](https://github.com/InforttsOrg/project-acritarch/pulls)

<!-- github-insights:end -->
