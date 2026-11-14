import { useState } from 'react';
import { Link } from 'react-router-dom';
import { cases, diagrams, labs, layers, parts, topics, weeks, type LayerId, type Week } from '../content';
import { LayerDetail } from '../components/Strata';
import { RiskBadge, usePage } from '../components/ui';
import { useAppState, type AppState } from '../lib/store';
import { nextWeek, overallProgress, todaysLab, weekProgress } from '../lib/progress';

const pad2 = (n: number) => String(n).padStart(2, '0');
/** dmesg-style timestamp, e.g. "[    1.204118]". Purely decorative. */
const ts = (seconds: number) => `[${seconds.toFixed(6).padStart(12)}]`;
/** First clause of a week title: "Memory management and virtual memory" → "Memory management…" style short label. */
const shortTitle = (t: string) => t.split(/[,:]/)[0];

const phaseTag: Record<number, string> = {
  1: 'firmware → kernel',
  2: 'init → userspace',
  3: 'toolchain → packages',
  4: 'multi-user.target',
};

const studyLoop = [
  ['Explain', 'it in your own words without notes.'],
  ['Locate', 'it: which layer owns it and what it depends on.'],
  ['Inspect', 'it with a command, log, trace or small program.'],
  ['Change it safely', 'in a disposable VM or a user-level environment.'],
  ['Troubleshoot', 'what could fail, how you would isolate the layer, how you would verify the fix.'],
] as const;

type WeekState = 'done' | 'progress' | 'current' | 'todo';

function weekState(s: AppState, w: Week, next: Week): WeekState {
  const wp = weekProgress(s, w);
  if (wp.complete) return 'done';
  if (w.week === next.week) return 'current';
  return wp.done > 0 ? 'progress' : 'todo';
}

const stateToken: Record<WeekState, { tok: string; label: string }> = {
  done: { tok: '[  OK  ]', label: 'complete' },
  current: { tok: '[ .... ]', label: 'booting' },
  progress: { tok: '[ ** ]', label: 'in progress' },
  todo: { tok: '[      ]', label: 'not started' },
};

function BootLog({ s }: { s: AppState }) {
  const prog = overallProgress(s);
  const next = nextWeek(s);
  const allDone = prog.weeksComplete === prog.weeksTotal;
  const wp = weekProgress(s, next);
  const done = weeks.filter((w) => s.completed[`week:${w.week}`]);
  const queued = weeks.filter((w) => w.week > next.week && !s.completed[`week:${w.week}`]).slice(0, 3);
  const hours = Math.round(weeks.reduce((a, w) => a + w.estimatedMinutes, 0) / 60);
  let t = 0.000412;
  const tick = () => (t += 0.137311);

  return (
    <figure className="term" aria-label="Course status, written as a boot log">
      <div className="term-bar" aria-hidden="true">
        <b>journalctl -b --unit=course</b>
        <span>tty1</span>
        <span className="term-live">● live</span>
      </div>
      <div className="term-body">
        <div className="log-line"><span className="ts">{ts(0)}</span> <span className="tag" style={{ ['--layer' as string]: 'var(--layer-hardware)' }}>firmware:</span> UEFI handoff → course image <em>lsl-16w</em> ({weeks.length} units, ~{hours} h)</div>
        <div className="log-line"><span className="ts">{ts(t)}</span> <span className="tag" style={{ ['--layer' as string]: 'var(--layer-kernel)' }}>kernel:</span> Command line: <em>level=practitioner pace=6-8h/wk</em></div>
        <div className="log-line"><span className="ts">{ts(tick())}</span> <span className="tag" style={{ ['--layer' as string]: 'var(--layer-kernel)' }}>kernel:</span> Mapped {labs.length} labs · {cases.length} failure cases · {diagrams.length} diagrams · {topics.length} topics</div>
        <div className="log-line"><span className="ts">{ts(tick())}</span> <span className="tag" style={{ ['--layer' as string]: 'var(--layer-userspace)' }}>ld.so:</span> loaded progress from this browser ({s.bookmarks.length} saved, {Object.keys(s.ratings).length} rated)</div>
        {done.length === 0 ? (
          <div className="log-line"><span className="ok-tok">[  OK  ]</span> Reached target <em>course-bootstrap.target</em></div>
        ) : (
          done.slice(-3).map((w) => (
            <div className="log-line" key={w.week}><span className="ok-tok">[  OK  ]</span> Reached target <em>wk{pad2(w.week)}.target</em> — {shortTitle(w.title)}</div>
          ))
        )}
        {allDone ? (
          <div className="here">&gt; all {weeks.length} targets reached · <b>capstone &amp; interview defense</b> <span className="cursor" aria-hidden="true" /></div>
        ) : (
          <>
            <div className="log-line"><span className="ts">{ts(tick())}</span> <span className="tag" style={{ ['--layer' as string]: 'var(--layer-integration)' }}>systemd[1]:</span> Starting <em>wk{pad2(next.week)}.target</em> — {shortTitle(next.title)}…</div>
            <div className="here">
              <span>&gt; you are here:</span> <b>week {pad2(next.week)}</b> <span className="here-title">· {next.title}</span>
              <span className="cursor" aria-hidden="true" />
            </div>
            <div className="log-line wait"><span className="wait-tok">[ *** ]</span> A start job is running for wk{pad2(next.week)}.target ({wp.done} of {wp.total} tasks)</div>
            {queued.length > 0 && (
              <div className="log-line wait"><span>[  ..  ]</span> Queued: {queued.map((w) => `wk${pad2(w.week)}.target ${shortTitle(w.title).toLowerCase()}`).join(' · ')}</div>
            )}
          </>
        )}
      </div>
    </figure>
  );
}

function BootStages({ current }: { current: LayerId }) {
  const [open, setOpen] = useState<LayerId | null>(null);
  const ordered = [...layers].sort((a, b) => a.order - b.order);
  return (
    <>
      <div className="stages" role="list" aria-label="Layers of a Linux system in boot order, from hardware to operations">
        {ordered.map((l) => {
          const wk = weeks.filter((w) => w.layer === l.id).map((w) => w.week);
          const span = !wk.length
            ? 'cross-cutting'
            : wk.length > 2 && wk[wk.length - 1] - wk[0] === wk.length - 1
              ? `wk ${pad2(wk[0])}–${pad2(wk[wk.length - 1])}`
              : `wk ${wk.map(pad2).join(', ')}`;
          const expanded = open === l.id;
          return (
            <div role="listitem" key={l.id} className="stage-cell">
              <button
                type="button"
                className="stage"
                data-current={l.id === current || undefined}
                aria-expanded={expanded}
                aria-controls="stage-detail"
                style={{ ['--layer' as string]: `var(--layer-${l.id})` }}
                onClick={() => setOpen(expanded ? null : l.id)}
              >
                <span className="stage-n" aria-hidden="true">{pad2(l.order)}</span>
                <span className="stage-name">{l.name}</span>
                <span className="stage-eg">{l.examples[0].replace(/`/g, '')}</span>
                <span className="stage-wk">{span}{l.id === current && <span className="stage-cur"> ◂ booting</span>}</span>
              </button>
            </div>
          );
        })}
      </div>
      <div className="stage-foot" aria-hidden="true">
        <span>power-on ──────────▶</span>
        <span>open a stage for responsibilities, interfaces and diagnose-with commands</span>
      </div>
      {open && <LayerDetail id={open} panelId="stage-detail" />}
    </>
  );
}

export function Home() {
  usePage('Dashboard', '#/');
  const s = useAppState((st) => st);
  const prog = overallProgress(s);
  const next = nextWeek(s);
  const lab = todaysLab(s);
  const started = prog.weeksComplete > 0 || Object.keys(s.completed).length > 0;
  const totalHours = Math.round(weeks.reduce((a, w) => a + w.estimatedMinutes, 0) / 60);
  const labWeek = lab ? weeks.find((w) => w.labs.includes(lab.id)) : undefined;
  const labCmd = lab?.steps.flatMap((st) => st.commands ?? [])[0]?.code;
  const recent = s.recent.filter((r) => r.href !== '#/');

  return (
    <div className="page-wide home">
      <div className="eyebrow"><b>§00</b> /boot/dashboard</div>
      <section className="boot-hero" aria-labelledby="home-title">
        <div>
          <h1 id="home-title">How a Fedora system works, <span className="hl">layer by layer</span></h1>
          <p className="lede">
            A 16-week course for software engineers who want to become Linux systems practitioners: explain each layer, inspect it on Fedora, change it safely, and troubleshoot across boundaries — from the CPU and kernel up to RPM packaging and containers.
          </p>
          <p className="target">target: systems practitioner, not kernel developer · ~{totalHours} h + labs · 6–8 h/week</p>
          <div className="btn-row hero-actions">
            <Link className="btn btn-primary" to={`/weeks/${next.week}`}>
              $ {started ? `continue week ${pad2(next.week)}` : 'start week 01'} <kbd aria-hidden="true">⏎</kbd>
            </Link>
            <Link className="btn" to="/roadmap">see the roadmap</Link>
          </div>
          <div className="unit-status">
            <div className="unit-status-head"><span className="unit-dot" aria-hidden="true" />lsl-course.service — Linux Systems Lab</div>
            <dl>
              <dt>Loaded:</dt><dd>{prog.weeksTotal} weeks · {prog.labsTotal} labs · 4 phases</dd>
              <dt>Active:</dt><dd>{prog.weeksComplete === prog.weeksTotal ? <span className="ok">active (running)</span> : <span className="acc">{started ? 'activating (start)' : 'inactive (dead)'}</span>}</dd>
              <dt>Weeks:</dt><dd><span className="ok">{prog.weeksComplete}</span>/{prog.weeksTotal} complete</dd>
              <dt>Labs:</dt><dd><span className="ok">{prog.labsDone}</span>/{prog.labsTotal} done</dd>
              <dt>Self-rated:</dt><dd>{Object.keys(s.ratings).length} topics</dd>
            </dl>
            <div className="bus" role="progressbar" aria-label="Course progress" aria-valuemin={0} aria-valuemax={prog.weeksTotal} aria-valuenow={prog.weeksComplete} aria-valuetext={`${prog.weeksComplete} of ${prog.weeksTotal} weeks complete`}>
              {weeks.map((w) => (
                <span key={w.week} data-on={!!s.completed[`week:${w.week}`] || undefined} style={{ ['--layer' as string]: `var(--layer-${w.layer})` }} />
              ))}
            </div>
          </div>
        </div>
        <BootLog s={s} />
      </section>

      <section className="home-section" aria-labelledby="stack-h">
        <div className="eyebrow"><b>§01</b> boot stages · hardware → operations</div>
        <h2 id="stack-h" className="visually-hidden">The stack you will learn</h2>
        <BootStages current={next.layer} />
      </section>

      <section className="home-section" aria-labelledby="unit-h">
        <div className="eyebrow"><b>§02</b> next unit · journals</div>
        <div className="unit-split">
          <div className="unit">
            {lab ? (
              <>
                <span className="unit-label">▶ next unit{labWeek ? ` · week ${pad2(labWeek.week)}` : ''}</span>
                <h3 id="unit-h"><Link to={`/labs/${lab.id}`}>{lab.title}</Link></h3>
                <p>{lab.goal}</p>
                <div className="chip-row">
                  <RiskBadge risk={lab.risk} />
                  <span className="chip">~{lab.minutes} min</span>
                  {labWeek && <span className="chip" style={{ ['--layer' as string]: `var(--layer-${labWeek.layer})` }}><span className="layer-dot" aria-hidden="true" />{labWeek.layer}</span>}
                  <span className="chip">{lab.vmRequired ? 'VM required' : 'no VM needed'}</span>
                </div>
                {labCmd && <div className="unit-cmd"><span className="p">$</span> {labCmd} <span className="p"># first command in this lab</span></div>}
              </>
            ) : (
              <>
                <span className="unit-label">▶ next unit</span>
                <h3 id="unit-h">All labs are marked done</h3>
                <p>Revisit one in a fresh VM, or work on the <Link to="/capstone">capstone</Link>.</p>
              </>
            )}
          </div>
          <div className="journals">
            <section className="journal" aria-labelledby="recent-h">
              <h3 className="journal-h" id="recent-h"><span>journal: recently visited</span><span>{Math.min(recent.length, 6)} {recent.length === 1 ? 'entry' : 'entries'}</span></h3>
              <div className="journal-b">
                {recent.length ? (
                  <ul className="list-plain">{recent.slice(0, 6).map((r) => <li key={r.href}><Link to={r.href.slice(1)}>{r.title}</Link></li>)}</ul>
                ) : (
                  <p><span className="nil">-- No entries --</span><br />Pages you open will appear here.</p>
                )}
              </div>
            </section>
            <section className="journal" aria-labelledby="saved-h">
              <h3 className="journal-h" id="saved-h"><span>journal: saved</span><span>{s.bookmarks.length} {s.bookmarks.length === 1 ? 'entry' : 'entries'}</span></h3>
              <div className="journal-b">
                {s.bookmarks.length ? (
                  <>
                    <ul className="list-plain">{s.bookmarks.slice(0, 6).map((b) => <li key={b.href}><Link to={b.href.slice(1)}>{b.title}</Link></li>)}</ul>
                    {s.bookmarks.length > 6 && <Link to="/study">All saved items</Link>}
                  </>
                ) : (
                  <p><span className="nil">-- No entries --</span><br />Use “Save” on any lesson, topic or lab to keep it here.</p>
                )}
              </div>
            </section>
          </div>
        </div>
        <div className="warnlog" role="note">
          <span className="warnlog-tok">[ WARN ]</span>
          <span>
            <strong>Safe-lab rule:</strong> most labs only read system state. Labs that change PAM, SELinux policy, udev rules, boot configuration, kernel parameters, system services or installed packages are marked and must be done in a disposable VM — take a snapshot first and know how to revert it. This site never runs commands for you.
          </span>
        </div>
      </section>

      <section className="home-section" aria-labelledby="roadmap-h">
        <div className="eyebrow"><b>§03</b> /etc/roadmap · {weeks.length} targets</div>
        <h2 id="roadmap-h">Roadmap at a glance</h2>
        <p className="section-sub">Four phases, booted in order. Each week is a target; its colour is the stack layer it lives in.</p>
        {[1, 2, 3, 4].map((p) => {
          const ws = weeks.filter((w) => w.part === p);
          const doneCount = ws.filter((w) => s.completed[`week:${w.week}`]).length;
          return (
            <div className="phase" key={p}>
              <h3 className="phase-head">
                <span className="phase-id">PHASE {p}</span>
                <span className="phase-name">{parts[p]}</span>
                <span className="phase-tag" aria-hidden="true">{phaseTag[p]}</span>
                <span className="phase-segs" role="img" aria-label={`${doneCount} of ${ws.length} weeks complete`}>
                  {ws.map((w) => <span key={w.week} data-on={!!s.completed[`week:${w.week}`] || undefined} style={{ ['--layer' as string]: `var(--layer-${w.layer})` }} />)}
                </span>
              </h3>
              <div className="phase-rows">
                {ws.map((w) => {
                  const st = weekState(s, w, next);
                  const wp = weekProgress(s, w);
                  return (
                    <Link key={w.week} to={`/weeks/${w.week}`} className="entry" data-state={st} style={{ ['--layer' as string]: `var(--layer-${w.layer})` }}>
                      <span className="entry-tick" aria-hidden="true" />
                      <span className="entry-num" aria-label={`Week ${w.week}`}>{pad2(w.week)}</span>
                      <span className="entry-body">
                        <span className="entry-title">{w.title}</span>
                        <span className="entry-meta"><span className="entry-layer">{w.layer}</span> · {w.hours} · {w.labs.length} lab{w.labs.length === 1 ? '' : 's'}{wp.done > 0 && !wp.complete ? ` · ${wp.done}/${wp.total} tasks` : ''}</span>
                      </span>
                      <span className="entry-status"><span className="tok" aria-hidden="true">{stateToken[st].tok}</span> {stateToken[st].label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </section>

      <section className="home-section" aria-labelledby="how-h">
        <div className="eyebrow"><b>§04</b> study loop · per topic</div>
        <h2 id="how-h">How to study each topic</h2>
        <p className="section-sub">Run these five stages for every topic, in order.</p>
        <ol className="inits">
          {studyLoop.map(([t, d], i) => (
            <li key={t} className="init">
              <span className="init-n">init {i + 1}</span>
              <span className="init-t">{t}</span>
              <span className="init-d">{d}</span>
            </li>
          ))}
        </ol>
        <p className="counts"><b>{labs.length}</b> labs · <b>{cases.length}</b> failure cases · <b>{diagrams.length}</b> interactive diagrams · <b>{topics.length}</b> encyclopedia topics · interview bank</p>
      </section>
    </div>
  );
}
