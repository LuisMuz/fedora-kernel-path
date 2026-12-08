# Implementation summary

## Architecture

- **Stack:** Vite 8 + React 19 + TypeScript (strict), React Router 7 with hash routing, MiniSearch for full-text search, Vitest + Testing Library, ESLint. Fonts (Atkinson Hyperlegible Next, JetBrains Mono) are bundled through Fontsource, so the site makes no third-party requests.
- **Static-first:** `npm run build` produces `dist/` with relative paths; no server, account or backend.
- **Content layer:** typed records in `src/content/` (schema in `types.ts`). Pages render data; search documents, flashcards, quiz scopes, glossary and command reference are derived from the same records. Lab code is imported from `examples/` with Vite `?raw`, so displayed code is the tested code.
- **State:** `src/lib/store.ts` — one versioned localStorage document, a `useSyncExternalStore` hook, cross-tab sync, and `sanitize()` that validates both stored and imported data.
- **Design:** a "kernel console" look — monospace system chrome, square edges, a faint grid, and the dashboard drawn as a boot log. The Linux stack is seven layers (hardware → operations), each with its own vivid colour; every lesson, topic, diagram node and glossary term carries a layer, shown as colour *and* text. Dark theme: near-black with amber; light theme: warm paper with burnt orange, with all text colours at or above WCAG AA contrast. The sidebar marks the current page with a bracket-corner focus frame and a per-letter hover wave (disabled under reduced motion). Tokens live at the top of `src/styles/app.css`; the theme follows the OS preference until changed.

## Implemented

| Brief section | Status |
|---|---|
| A. Dashboard | Boot-sequence hero: a dmesg-style log built from real progress, unit status and a 16-segment progress bus; boot stages (the seven-layer stack explorer); next unit with today’s lab and its first command; recent and saved journals; safe-lab warning; roadmap grouped by phase with per-week status; study loop |
| B. Roadmap | All 16 weeks with objectives, prerequisites (linked), time, concepts with collapsible depth, vocabulary, mental model + diagram, explained commands with risk labels, labs, expected observations, mistakes, checkpoint with hints/model answers, resources, checklist, 0–3 self-rating, notes |
| C. Encyclopedia | All 26 topics with every required field plus distribution notes |
| D. Diagrams | All 12, keyboard-navigable (arrow keys, Home/End), step-through, inline details, full text alternatives, layer shown as text |
| E. Labs | 16 labs (the 14 required plus boot inspection and demand paging), with risk, VM requirement, safe-lab banner, commands, explanations, observations, conclusions, cleanup, reflection and an honest “tested on” statement |
| F. Troubleshooting | 12 cases, branching decisions with verdicts (best/useful/premature/unsafe), solution hidden until committed or requested, “what else could cause this?”, progress saved |
| G. Interview | 62 questions across six areas and three levels, four question kinds, hints, model answers, criteria, misconceptions, follow-ups, 4-way self-assessment; mock interview with rubric check; “original question” framework page with a draft area |
| H. Glossary & commands | 156 terms with aliases, layer, related terms, references; 147 commands in 12 groups with risk labels, copy buttons and placeholder warnings |
| I. Resources | 107 resources in the seven requested categories with publisher, format, tags, difficulty, cost (only when known), summary, link and verification date |
| J. Study tools | Completion per week/lab/topic/checklist item, 0–3 ratings, notes, bookmarks, Leitner flashcards from the glossary, quiz with hints/explanations/score history, open-questions list, lab journal, JSON export/import with validation, reset with confirmation |
| K. Capstone | 12 stages with tasks, evidence, commands, acceptance checks and progress, sample layout, acceptance tests, rubric, stretch goals |
| Interactive features (§6) | Stack explorer, boot simulator, “Who owns this?”, SELinux decision visualizer (toy model), D-Bus message explorer (incl. FD passing), ELF loader walkthrough, RPM pipeline, failure simulator, risk labels everywhere, interview answer recorder with rubric, version matrix (reference values from the test machine), glossary flashcards |

## Verification performed

- `npm run check`: ESLint clean, TypeScript clean, 27 tests passing, production build succeeds.
- Tests enforce: 16 weeks and 26 topics with all fields, all required labs, 12 diagrams/cases, referential integrity across every id, unique ids, verification records for every resource, and no unsafe command patterns (curl-pipe-to-shell, `setenforce 0`, `chmod -R 777`, `rm -rf /`).
- Browser checks (Chrome): crawled all 290 internal routes at 390 px width — no dead links, no horizontal overflow, no runtime errors; no React warnings in development mode; verified persistence across reload, quiz scoring and history, case flow, import validation (bad JSON, non-export, valid file) and reset confirmation; light/dark themes; diagram keyboard navigation.
- Commands: 107 commands were executed on the reference machine (Fedora 44 Workstation, kernel 7.2.14, systemd 259, GCC 16.2.1, glibc 2.43, DNF5 5.4.6, RPM 6.0.2, Mock 6.9, Podman 5.8.9/crun 1.28, x86_64) on 2026-11-13. The C examples, the Meson project, `rpmbuild -ba` for releases 1 and 2 with a patch, `createrepo_c` and `dnf repoquery --repofrompath` were all run end to end. The user unit was validated with `systemd-analyze --user verify`.
- Resources: 106 of 107 links verified (`docs/resource-verification-log.md`).

## Limitations (honest list)

- **Not executed by the authors:** steps needing a VM, root changes, hardware events or large downloads — SELinux denial lab in a VM, udev rule creation, package install/upgrade/remove, `.repo` configuration, Mock builds, container runs, `strace`/`perf`/`bpftrace` output (those tools were not installed on the reference machine). Each lab says which steps these are.
- **One unverified link:** the libfprint GitLab repository presents a human-verification challenge to automated and assisted browsers; it was not bypassed, so the site labels it “unverified”. Ian Lance Taylor’s linker series (airs.com) returned 403 and was removed.
- **Toy models:** the SELinux visualizer uses seven illustrative rules, not Fedora policy; diagrams are simplified and say where.
- **Version matrix:** reference values come from one machine on one date; it does not fetch release data.
- **Interview recorder:** typed answers only (no audio) and self-assessment against a rubric; nothing grades text automatically.
- **Single bundle:** the JavaScript bundle is ~950 kB (≈300 kB gzipped) because all content ships in one chunk. Acceptable for a study tool; route-level code splitting would reduce first load.
- **Storage:** localStorage only; clearing site data deletes progress unless exported.
