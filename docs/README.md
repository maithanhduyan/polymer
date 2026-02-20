# docs/

This directory is the shared workspace for all AI agents. The Super Agent monitors all contents.

## Structure

```
docs/
├── reports/          # PM phase reports (read by Super Agent)
├── issues/           # Tracked issues and blockers
│   ├── open/         # Active issues
│   └── resolved/     # Closed issues (history)
├── specs/            # BA specifications
├── logs/             # Agent activity logs (MANDATORY for all agents)
│   ├── project-manager/
│   ├── business-analyst/
│   ├── frontend-dev/
│   ├── backend-dev/
│   ├── tester/
│   ├── game-designer/
│   ├── issues-devops/
│   ├── asset-creator/
│   └── super-agent/
└── decisions/        # Architecture Decision Records (ADRs)
```

## Rules

1. Every agent MUST maintain their activity log in `logs/{agent-name}/phase-N.md`
2. PM MUST write phase reports in `reports/phase-N-report.md`
3. BA MUST publish specs in `specs/`
4. Issues and blockers MUST be tracked in `issues/`
5. The Super Agent reviews all contents to govern agent quality
