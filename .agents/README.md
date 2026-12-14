# Job Co-Pilot (`job-copilot-matcher`) Agents Directory

This directory contains specialized AI agents designed to automate, orchestrate, and enforce branch hygiene, Node.js pipeline integrity, dashboard/resume UI quality, application security, atomic PowerShell commits, and Pull Request quality across the **AI Job Co-Pilot & Application CRM** (`index.js`, `server.js`, `profile.json`, and `lib/*.js`).

```text
.agents/
├── accounts.local.md                                  # Symmetric peer account handoff notes (local-only)
├── pipeline-state.md                                  # Runtime state ledger (SSOT & crash-recovery, local-only)
├── README.md                                          # Multi-agent directory overview & pipeline map
├── tasks/                                             # Local-only task specifications
│
└── agents/
    ├── orchestrator/
    │   └── pipeline-orchestrator.md                   # Master orchestrator governing the end-to-end lifecycle
    │
    ├── planning/
    │   └── task-batch-planner.md                      # Decomposes tasks into <= 100-250 line verifiable batches
    │
    ├── architecture/
    │   ├── pipeline-backend-reviewer.md               # Audits index.js, server.js, profile.json & lib/* modules
    │   └── dashboard-frontend-reviewer.md             # Audits generated dashboard DOM/JS, CRM state & bookmarklet
    │
    ├── security/
    │   ├── security-auditor.md                        # Audits XSS escaping, URL/shell safety, path traversal & secrets
    │   └── security-vulnerability-fixer.md            # Implements minimal root-cause patches & verification checks
    │
    ├── ui/
    │   └── resume-dashboard-ui-reviewer.md            # Audits A4 PDF ATS resume layout & Kanban dashboard UX/a11y
    │
    ├── git/
    │   ├── git-branch-crafter.md                      # Drafts compliant branch creation commands from main
    │   ├── git-branch-evaluator.md                    # Audits branch rules & executes branch switch before work
    │   ├── git-commit-crafter.md                      # Drafts atomic Conventional Commits for PowerShell
    │   └── git-commit-evaluator.md                    # Audits commits & executes approved PowerShell commands
    │
    └── pr/
        ├── pr-drafter.md                              # Drafts PR title, description & origin push commands from git log
        └── pr-evaluator.md                            # Audits PR vs git diff & opens PR targeting main via gh CLI
```

---

## End-to-End Orchestrated Pipeline

```mermaid
flowchart TD
    Orchestrator["pipeline-orchestrator\n(Master Supervisor)"] --> BranchCraft["0a. git-branch-crafter\n(Propose compliant branch name)"]
    BranchCraft --> BranchEval["0b. git-branch-evaluator\n(Audit branch rule & switch before work)"]
    BranchEval --> Planner["1. task-batch-planner\n(Cap: 100-250 lines/batch)"]

    subgraph BatchLoop ["Per-Batch Execution & Quality Gate"]
        Planner --> Implement["Implement Batch Changes"]
        Implement --> ReviewGate["2a. Architecture / UI Reviewer\n(pipeline-backend / dashboard-frontend / resume-dashboard-ui)"]
        ReviewGate -->|Violations Found| Implement
        ReviewGate -->|Passed| SecurityAudit["2b. security-auditor\n(XSS, URL/exec, path traversal & secret checkup)"]
        SecurityAudit -->|Critical/High Found| SecurityFix["2c. security-vulnerability-fixer\n(Patch + regression verification)"]
        SecurityFix --> SecurityAudit
        SecurityAudit -->|Clean| CommitCraft["3. git-commit-crafter\n(Draft atomic conventional commits)"]
        CommitCraft --> CommitEval["4. git-commit-evaluator\n(Audit rules & execute on approval)"]
        CommitEval -->|Rejected| CommitCraft
    end

    CommitEval -->|Next Batch| Planner
    CommitEval -->|All Batches Done| PRDraft["5. pr-drafter\n(Draft PR from git log)"]

    subgraph PRLoop ["Pull Request Finalization Gate"]
        PRDraft --> PREval["6. pr-evaluator\n(Audit PR vs diff & push/create PR)"]
        PREval -->|Changes Required| PRDraft
    end

    PREval --> UserHandOff["7. User Notification & Manual Merge Gate\n(Human reviewer is the ONLY one who merges)"]
```

---

## Agent Roster

### 0. Orchestration (`orchestrator/`)
- **[`pipeline-orchestrator`](file:///c:/Users/user/OneDrive/Desktop/JOBS/.agents/agents/orchestrator/pipeline-orchestrator.md)**: Supervises the end-to-end lifecycle: enforces branch creation off `main` before any edit, coordinates batch planning, runs architecture/UI and security checkup loops, manages atomic PowerShell commits, and stops before PR merge so only the human developer merges.

### 1. Git Branch Gate (`git/` — Mandatory Pre-Implementation Step)
- **[`git-branch-crafter`](file:///c:/Users/user/OneDrive/Desktop/JOBS/.agents/agents/git/git-branch-crafter.md)**: Inspects `git status`, `git branch`, and `origin/main` sync, proposing a compliant `<type>/<kebab-case-slug>` branch before coding begins.
- **[`git-branch-evaluator`](file:///c:/Users/user/OneDrive/Desktop/JOBS/.agents/agents/git/git-branch-evaluator.md)**: Validates branch naming, protected-branch isolation (blocks direct work on `main`), and PowerShell syntax, then executes branch creation and confirms active branch status.

### 2. Planning (`planning/`)
- **[`task-batch-planner`](file:///c:/Users/user/OneDrive/Desktop/JOBS/.agents/agents/planning/task-batch-planner.md)**: Splits scraper, scoring, AI tailoring, PDF/HTML generation, server, and UI tasks into focused, verifiable batches capped at 100-250 lines and initializes `.agents/pipeline-state.md`.

### 3. Architecture, Security & UI (`architecture/`, `security/`, `ui/`)
- **[`pipeline-backend-reviewer`](file:///c:/Users/user/OneDrive/Desktop/JOBS/.agents/agents/architecture/pipeline-backend-reviewer.md)**: Audits `index.js`, `server.js`, `profile.json`, and `lib/*.js` (`fetcher`, `matcher`, `groqTailor`, `pdfCompiler`, `notifier`, `autofill`, `coverLetterBuilder`, `recruiterFinder`) for CommonJS module boundaries, offline fallbacks, matcher precision, and error resilience.
- **[`dashboard-frontend-reviewer`](file:///c:/Users/user/OneDrive/Desktop/JOBS/.agents/agents/architecture/dashboard-frontend-reviewer.md)**: Audits the generated Kanban dashboard DOM/JS (`index.js`), `localStorage` CRM state (`sidharth_job_crm_fde_state`), `/api/autofill` fetch integration, modal behavior, and `lib/bookmarklet.js`.
- **[`resume-dashboard-ui-reviewer`](file:///c:/Users/user/OneDrive/Desktop/JOBS/.agents/agents/ui/resume-dashboard-ui-reviewer.md)**: Audits `lib/resumeBuilder.js` (single-column A4 `@page` print CSS & 1-page ATS fit) and `index.js` dashboard styling (dark theme contrast, responsive layout, modal & accordion accessibility).
- **[`security-auditor`](file:///c:/Users/user/OneDrive/Desktop/JOBS/.agents/agents/security/security-auditor.md)**: Performs security audits across HTML/JS interpolation XSS risks, scraped URL scheme validation, `child_process.exec` command injection in `autofill.js`, `server.js` path traversal, `.env` secret hygiene, and `npm audit --omit=dev`.
- **[`security-vulnerability-fixer`](file:///c:/Users/user/OneDrive/Desktop/JOBS/.agents/agents/security/security-vulnerability-fixer.md)**: Applies minimal root-cause security patches, adds reproducible Node verification checks, and verifies syntax and runtime safety.

### 4. Git Commit Lifecycle (`git/`)
- **[`git-commit-crafter`](file:///c:/Users/user/OneDrive/Desktop/JOBS/.agents/agents/git/git-commit-crafter.md)**: Crafts atomic Conventional Commits scoped cleanly to JOBS modules (`fetcher`, `matcher`, `resume`, `pdf`, `tailor`, `server`, `dashboard`, `autofill`, `agents`) using Windows PowerShell `;` chaining.
- **[`git-commit-evaluator`](file:///c:/Users/user/OneDrive/Desktop/JOBS/.agents/agents/git/git-commit-evaluator.md)**: Audits staging hygiene, Conventional Commits formatting, and forbidden files (`.env*`, `.agents/pipeline-state.md`, `.agents/*.local.md`, `.agents/tasks/`, accidental `output/` runtime artifacts), then executes approved commits.

### 5. Pull Request Lifecycle (`pr/`)
- **[`pr-drafter`](file:///c:/Users/user/OneDrive/Desktop/JOBS/.agents/agents/pr/pr-drafter.md)**: Drafts PR titles, summaries, module impact notes, and `origin/main` sync commands from committed git history.
- **[`pr-evaluator`](file:///c:/Users/user/OneDrive/Desktop/JOBS/.agents/agents/pr/pr-evaluator.md)**: Verifies PR accuracy against `git diff origin/main..HEAD`, enforces push to `origin` (`SidharthT-TechExpert/JOB-BOT`) targeting `main`, confirms Node syntax/verification checks, and creates the PR via `gh`.

---

## Quota Handoff & Cross-Session Resume

To handle token/quota limits cleanly across sessions (including manual UI account switches):
1. Every batch updates `.agents/pipeline-state.md` (Section 1 checklist + Section 6 resume checkpoint with branch, latest commit SHA, next batch, and copy-paste resume prompt).
2. In a new session or account, prompt `Read .agents/pipeline-state.md and resume pipeline-orchestrator from Batch <N> on branch <branch>.` to continue seamlessly without duplicating completed work.
