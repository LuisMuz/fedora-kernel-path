# Linux Systems Lab — From Kernel to Distribution

A static, local-first learning site that teaches how a Fedora system works from the CPU/kernel boundary through userspace, desktop integration, security, native builds, RPM packaging, repositories and containers.

What it contains: a 16-week roadmap, 26 encyclopedia topics, 12 interactive diagrams, 16 labs, 12 diagnose-the-failure cases, 62 interview questions with model answers, a capstone workspace, a glossary (156 terms, 186 generated flashcards), a command reference (147 commands with risk labels, 107 run on the reference machine), 43 quiz questions, a resource library (107 links, 106 verified), and study tools: progress, self-ratings, notes, bookmarks, spaced-repetition flashcards, quizzes, an open-questions list, a lab journal and JSON export/import.

## Requirements

- Node.js 20 or newer (developed with Node 22) and npm.

## Develop

```bash
npm install
npm run dev          # http://localhost:5173
```

## Check and build

```bash
npm run lint         # ESLint
npm run typecheck    # TypeScript
npm test             # Vitest: content integrity, storage validation, search, components
npm run build        # production build in dist/
npm run check        # all of the above
npm run preview      # serve dist/ locally
```

## Deploy

`dist/` is plain static files with relative asset paths and hash-based routing (`#/weeks/3`), so it works from any host or sub-path without server rewrites:

- **GitHub Pages / Netlify / Cloudflare Pages / S3:** upload `dist/`.
- **Locally:** `npm run preview`, or any static file server pointed at `dist/`.

No backend, no account, no analytics, no external fonts or scripts.

## Where the content lives

Everything is typed data under `src/content/`; pages never hard-code lesson text. Search, flashcards, quizzes, the glossary and the command reference are generated from the same records.

| File | Contents |
|---|---|
| `types.ts` | The content schema (weeks, topics, labs, commands, resources, diagrams, cases…) |
| `weeks-1.ts`, `weeks-2.ts`, `weeks-3.ts` | The 16 weeks |
| `topics-a.ts`, `topics-b.ts` | The 26 encyclopedia topics |
| `labs.ts` | Labs; code samples are imported from `examples/` |
| `commands.ts` | Command reference with risk, explanation and “tested” flag |
| `glossary.ts` | Glossary (also generates flashcards) |
| `diagrams.ts` | Data for the interactive diagrams |
| `cases.ts` | Troubleshooting cases |
| `interview.ts`, `quiz.ts` | Interview bank and quiz bank |
| `capstone.ts`, `comparisons.ts`, `layers.ts`, `tools.ts` | Capstone, comparison tables, stack layers, tool data |
| `resources.ts` | External resources; verification results in `resource-verification.json` |

To add a lesson item, add a record to the relevant file and reference it by id (for example add a command to `commands.ts`, then list its id in a week’s `commands`). `npm test` fails on dangling references, duplicate ids, missing sections or unsafe command patterns.

### Example code

`examples/` holds the lab programs and packaging files, which the lab pages import directly so the site shows exactly the files that were tested:

- `examples/c/` — `forkwait.c`, `fdpass.c` (SCM_RIGHTS), `touchmem.c`
- `examples/lsl-hello/` — Meson project with a versioned shared library
- `examples/rpm/` — spec file and patch
- `examples/systemd/` — a user unit and its script

### Resource verification

```bash
npm run verify:resources
```

Fetches every URL (following redirects), records status and page title, checks YouTube links through oEmbed, merges browser checks from `docs/manual-verifications.json` (for sites that block automated clients), and writes `src/content/resource-verification.json` plus `docs/resource-verification-log.md`. A failing link is shown as “unverified” on the site.

## What is stored in the browser

One localStorage key, `lsl:v1`: completion state, self-ratings, notes, bookmarks, recently visited pages, flashcard schedule, quiz history, open questions, journal entries, interview answers, case progress, the version matrix and the theme preference. Nothing leaves the browser. Export/import is on **Study tools → Export & reset**; imports are validated and unknown fields dropped.

## Accuracy notes

Commands marked “checked” were run on Fedora 44 Workstation (kernel 7.2, systemd 259, GCC 16.2, DNF5 5.4, RPM 6.0, x86_64) on 2026-11-13. Each lab states which steps were and were not executed by the authors. See [`docs/IMPLEMENTATION.md`](docs/IMPLEMENTATION.md) for details and known limitations.

## License

[MIT](LICENSE) — this covers the site's code, its course content and the files in `examples/`. External resources linked from the site belong to their respective authors.
