import { Fragment, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  commandById,
  comparisonById,
  glossaryById,
  layerById,
  layers,
  resourceById,
  verificationFor,
  type Command,
  type LayerId,
  type Risk,
} from '../content';
import {
  recordVisit,
  setCompleted,
  setNote,
  setRating,
  toggleBookmark,
  useAppState,
  type Rating,
} from '../lib/store';
import { ratingHelp, ratingLabels } from '../lib/progress';
import { highlight } from './highlight';

// ───────────────────────── Icons (inline, decorative unless labelled)

export function Icon({ name, size = 16 }: { name: 'search' | 'copy' | 'check' | 'bookmark' | 'bookmark-fill' | 'menu' | 'sun' | 'moon' | 'auto' | 'warn' | 'shield' | 'eye' | 'pencil' | 'bolt'; size?: number }) {
  const p = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true };
  switch (name) {
    case 'search': return <svg {...p}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>;
    case 'copy': return <svg {...p}><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V5a2 2 0 0 1 2-2h8" /></svg>;
    case 'check': return <svg {...p}><path d="M20 6 9 17l-5-5" /></svg>;
    case 'bookmark': return <svg {...p}><path d="M6 3h12v18l-6-4-6 4z" /></svg>;
    case 'bookmark-fill': return <svg {...p} fill="currentColor"><path d="M6 3h12v18l-6-4-6 4z" /></svg>;
    case 'menu': return <svg {...p}><path d="M4 6h16M4 12h16M4 18h16" /></svg>;
    case 'sun': return <svg {...p}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>;
    case 'moon': return <svg {...p}><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /></svg>;
    case 'auto': return <svg {...p}><circle cx="12" cy="12" r="9" /><path d="M12 3v18" /><path d="M12 3a9 9 0 0 1 0 18" fill="currentColor" /></svg>;
    case 'warn': return <svg {...p}><path d="M12 3 2 21h20z" /><path d="M12 10v5M12 18h.01" /></svg>;
    case 'shield': return <svg {...p}><path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z" /></svg>;
    case 'eye': return <svg {...p}><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>;
    case 'pencil': return <svg {...p}><path d="M4 20h4L20 8l-4-4L4 16z" /></svg>;
    case 'bolt': return <svg {...p}><path d="M13 2 4 14h7l-1 8 9-12h-7z" /></svg>;
  }
}

// ───────────────────────── Page chrome

export function usePage(title: string, href?: string) {
  const loc = useLocation();
  const path = href ?? `#${loc.pathname}${loc.search}`;
  useEffect(() => {
    document.title = `${title} · Linux Systems Lab`;
    recordVisit(path, title);
  }, [title, path]);
}

export function Breadcrumbs({ items }: { items: { label: string; to?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="breadcrumbs">
      <ol>
        {items.map((it, i) => (
          <li key={i}>{it.to && i < items.length - 1 ? <Link to={it.to}>{it.label}</Link> : <span aria-current={i === items.length - 1 ? 'page' : undefined}>{it.label}</span>}</li>
        ))}
      </ol>
    </nav>
  );
}

export function PrevNext({ prev, next }: { prev?: { to: string; label: string }; next?: { to: string; label: string } }) {
  return (
    <nav className="prevnext" aria-label="Previous and next">
      <div>{prev && <Link to={prev.to}><span>Previous</span><span>{prev.label}</span></Link>}</div>
      <div className="next">{next && <Link to={next.to}><span>Next</span><span>{next.label}</span></Link>}</div>
    </nav>
  );
}

export function LayerChip({ layer }: { layer: LayerId }) {
  const l = layerById.get(layer)!;
  return (
    <Link to={`/stack?layer=${layer}`} className="chip" style={{ ['--layer' as string]: `var(--layer-${layer})` }} title={`Stack layer: ${l.name}`}>
      <span className="layer-dot" aria-hidden="true" />
      {l.name}
    </Link>
  );
}

export function StackRail({ layer }: { layer: LayerId }) {
  return (
    <div>
      <p className="panel-title">Where this sits in the stack</p>
      <div className="rail-stack">
        {[...layers].reverse().map((l) => (
          <Link key={l.id} to={`/stack?layer=${l.id}`} aria-current={l.id === layer ? 'true' : undefined} style={{ ['--layer' as string]: `var(--layer-${l.id})` }}>
            {l.short}
            {l.id === layer && <span className="visually-hidden"> (this page)</span>}
          </Link>
        ))}
      </div>
    </div>
  );
}

const riskText: Record<Risk, string> = {
  'read-only': 'Read-only',
  'low-risk': 'Low risk',
  'state-changing': 'State-changing',
  'high-risk': 'High risk',
};
const riskHelp: Record<Risk, string> = {
  'read-only': 'Only reads information; does not change the system.',
  'low-risk': 'Creates or changes files you own; easy to undo.',
  'state-changing': 'Changes system or user configuration; know how to undo it.',
  'high-risk': 'Can break login, boot, security or data. Use a disposable VM with a snapshot.',
};

export function RiskBadge({ risk }: { risk: Risk }) {
  return (
    <span className={`risk risk-${risk}`} title={riskHelp[risk]}>
      <Icon name={risk === 'read-only' ? 'eye' : risk === 'low-risk' ? 'pencil' : risk === 'state-changing' ? 'bolt' : 'warn'} size={12} />
      {riskText[risk]}
    </span>
  );
}

export function Callout({ kind = 'info', title, children }: { kind?: 'info' | 'warn' | 'danger' | 'ok'; title?: string; children: ReactNode }) {
  return (
    <div className={`callout callout-${kind}`} role={kind === 'danger' ? 'note' : undefined}>
      {title && <div className="callout-title">{kind === 'danger' || kind === 'warn' ? <Icon name={kind === 'danger' ? 'shield' : 'warn'} /> : null}{title}</div>}
      {children}
    </div>
  );
}

export function SafeLabBanner({ text }: { text?: string }) {
  return (
    <Callout kind="danger" title="Safe-lab rule: use a disposable VM">
      <p>
        {text ??
          'Changes to PAM, SELinux policy, udev rules, boot configuration, kernel parameters, system services or distribution packages can lock you out or weaken security.'}{' '}
        Do them in a Fedora virtual machine, take a snapshot first, and know how to revert it. Keep a root shell open when changing authentication. This site never runs commands for you.
      </p>
    </Callout>
  );
}

export function Deeper({ title = 'Deeper detail', children }: { title?: string; children: ReactNode }) {
  return (
    <details className="deeper">
      <summary>{title}</summary>
      <div>{children}</div>
    </details>
  );
}

// ───────────────────────── Prose: tiny safe Markdown subset

function inline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(`[^`]+`)|(\*\*[^*]+\*\*)|(\*[^*\s][^*]*\*)|(\[[^\]]+\]\([^)\s]+\))/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const t = m[0];
    if (m[1]) out.push(<code key={k++}>{t.slice(1, -1)}</code>);
    else if (m[2]) out.push(<strong key={k++}>{inline(t.slice(2, -2))}</strong>);
    else if (m[3]) out.push(<em key={k++}>{t.slice(1, -1)}</em>);
    else if (m[4]) {
      const [, label, href] = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(t)!;
      if (href.startsWith('#/')) out.push(<Link key={k++} to={href.slice(1)}>{label}</Link>);
      else if (/^https:\/\//.test(href)) out.push(<a key={k++} href={href} target="_blank" rel="noopener noreferrer">{label}</a>);
      else out.push(label);
    }
    last = m.index + t.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function Prose({ text }: { text: string }) {
  const blocks = text.split(/\n{2,}/);
  return (
    <>
      {blocks.map((b, i) => {
        const lines = b.split('\n');
        if (lines.every((l) => /^- /.test(l))) return <ul key={i}>{lines.map((l, j) => <li key={j}>{inline(l.slice(2))}</li>)}</ul>;
        if (lines.every((l) => /^\d+\. /.test(l))) return <ol key={i}>{lines.map((l, j) => <li key={j}>{inline(l.replace(/^\d+\. /, ''))}</li>)}</ol>;
        // A paragraph followed by a list in the same block
        const firstList = lines.findIndex((l) => /^(- |\d+\. )/.test(l));
        if (firstList > 0 && lines.slice(firstList).every((l) => /^(- |\d+\. )/.test(l))) {
          const ordered = /^\d+\. /.test(lines[firstList]);
          const items = lines.slice(firstList).map((l, j) => <li key={j}>{inline(l.replace(/^(- |\d+\. )/, ''))}</li>);
          return (
            <Fragment key={i}>
              <p>{inline(lines.slice(0, firstList).join(' '))}</p>
              {ordered ? <ol>{items}</ol> : <ul>{items}</ul>}
            </Fragment>
          );
        }
        return <p key={i}>{inline(b.replace(/\n/g, ' '))}</p>;
      })}
    </>
  );
}

// ───────────────────────── Code blocks

export function useCopy() {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback for browsers without async clipboard permission.
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
      } finally {
        document.body.removeChild(ta);
      }
    }
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 1600);
  }
  return { copied, copy };
}

export function CodeBlock({ code, lang = 'bash', title, risk }: { code: string; lang?: string; title?: string; risk?: Risk }) {
  const { copied, copy } = useCopy();
  const hasPlaceholder = /<[A-Z][A-Z0-9_-]*>/.test(code);
  return (
    <div className="code">
      <div className="code-head">
        <span className="chip-row">
          <span>{title ?? (lang === 'bash' ? 'shell' : lang)}</span>
          {risk && <RiskBadge risk={risk} />}
        </span>
        <button type="button" className="btn btn-ghost" onClick={() => copy(code)} aria-label={copied ? 'Copied to clipboard' : `Copy ${title ?? 'code'} to clipboard`}>
          <Icon name={copied ? 'check' : 'copy'} size={13} />
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre tabIndex={0} aria-label={title ? `${title} code` : 'Code'}>
        <code>{highlight(code, lang)}</code>
      </pre>
      {hasPlaceholder && <p className="xsmall muted" style={{ margin: 0, padding: '0 1rem 0.6rem' }}>Replace placeholders such as <code>&lt;PID&gt;</code> before running.</p>}
      <span className="visually-hidden" aria-live="polite">{copied ? 'Copied' : ''}</span>
    </div>
  );
}

export function CommandItem({ c, note }: { c: Command; note?: string }) {
  const danger = c.risk === 'high-risk' || c.risk === 'state-changing';
  return (
    <div>
      {danger && (
        <Callout kind={c.risk === 'high-risk' ? 'danger' : 'warn'} title={c.risk === 'high-risk' ? 'High-risk command' : 'This command changes state'}>
          <p>{c.risk === 'high-risk' ? 'Run only in a disposable VM with a snapshot.' : 'Know how to undo it before running.'}{c.rollback && <> Undo: <code>{c.rollback}</code></>}</p>
        </Callout>
      )}
      <CodeBlock code={c.cmd} risk={c.risk} title={c.needsRoot ? 'shell (needs root)' : 'shell'} />
      <div className="cmd-explain">
        <p style={{ marginBottom: '0.3rem' }}><strong>{c.purpose}</strong>{note ? <> {note}</> : null}</p>
        {c.explain && <p style={{ marginBottom: '0.3rem' }}>{c.explain}</p>}
        {c.observe && <p style={{ marginBottom: '0.3rem' }}><em>Expect:</em> {c.observe}</p>}
        <p className="xsmall muted">
          {c.pkg ? <>Package: <code>{c.pkg}</code>. </> : null}
          {c.tested ? 'Checked on the reference Fedora 44 system.' : 'Not run by the site authors — verify on your release.'}
        </p>
      </div>
    </div>
  );
}

export function CommandList({ items }: { items: { command: string; note?: string }[] }) {
  return (
    <div>
      {items.map((it) => {
        const c = commandById.get(it.command);
        return c ? <CommandItem key={it.command} c={c} note={it.note} /> : null;
      })}
    </div>
  );
}

// ───────────────────────── Glossary & resources

export function GlossaryTerms({ ids }: { ids: string[] }) {
  return (
    <dl className="kv" style={{ gridTemplateColumns: 'minmax(8rem, max-content) minmax(0,1fr)' }}>
      {ids.map((id) => {
        const g = glossaryById.get(id);
        if (!g) return null;
        return (
          <Fragment key={id}>
            <dt><Link to={`/glossary?term=${id}`}>{g.term}</Link></dt>
            <dd>{g.definition}</dd>
          </Fragment>
        );
      })}
    </dl>
  );
}

export function ResourceLinks({ ids }: { ids: string[] }) {
  return (
    <ul className="list-plain rows">
      {ids.map((id) => {
        const r = resourceById.get(id);
        if (!r) return null;
        const v = verificationFor(r);
        return (
          <li key={id} style={{ padding: '0.55rem 0' }}>
            <a href={r.url} target="_blank" rel="noopener noreferrer"><strong>{r.title}</strong></a>
            <span className="muted small"> — {r.publisher} · {r.format}{r.cost !== 'unknown' ? ` · ${r.cost}` : ''}</span>
            <div className="small">{r.summary}</div>
            <div className="xsmall muted">{v?.ok ? `Link verified ${v.checked}` : 'Link unverified'}</div>
          </li>
        );
      })}
    </ul>
  );
}

export function ComparisonTable({ id }: { id: string }) {
  const c = comparisonById.get(id);
  if (!c) return null;
  return (
    <figure style={{ margin: '1.2rem 0' }}>
      <figcaption className="panel-title">{c.a} vs {c.b}</figcaption>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th scope="col">Aspect</th><th scope="col">{c.a}</th><th scope="col">{c.b}</th></tr>
          </thead>
          <tbody>
            {c.rows.map((r) => (
              <tr key={r.aspect}><th scope="row">{r.aspect}</th><td>{r.a}</td><td>{r.b}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="small"><strong>Takeaway:</strong> {c.takeaway}</p>
    </figure>
  );
}

// ───────────────────────── Study controls

export function BookmarkButton({ href, title }: { href: string; title: string }) {
  const on = useAppState((s) => s.bookmarks.some((b) => b.href === href));
  return (
    <button type="button" className="btn btn-ghost" aria-pressed={on} onClick={() => toggleBookmark(href, title)}>
      <Icon name={on ? 'bookmark-fill' : 'bookmark'} />
      {on ? 'Saved' : 'Save'}
    </button>
  );
}

export function CompleteToggle({ id, label = 'Mark as complete' }: { id: string; label?: string }) {
  const done = useAppState((s) => !!s.completed[id]);
  return (
    <label className="check">
      <input type="checkbox" checked={done} onChange={(e) => setCompleted(id, e.target.checked)} />
      <span>{label}</span>
    </label>
  );
}

export function Checklist({ items, keyFor }: { items: string[]; keyFor: (i: number) => string }) {
  const completed = useAppState((s) => s.completed);
  return (
    <ul className="list-plain" style={{ display: 'grid', gap: '0.45rem' }}>
      {items.map((it, i) => (
        <li key={i}>
          <label className="check">
            <input type="checkbox" checked={!!completed[keyFor(i)]} onChange={(e) => setCompleted(keyFor(i), e.target.checked)} />
            <span>{it}</span>
          </label>
        </li>
      ))}
    </ul>
  );
}

export function RatingInput({ id }: { id: string }) {
  const value = useAppState((s) => s.ratings[id]);
  const name = useId();
  return (
    <fieldset>
      <legend>Mastery self-rating</legend>
      <div className="rating">
        {ratingLabels.map((label, i) => (
          <label key={i} title={ratingHelp[i]}>
            <input type="radio" name={name} checked={value === i} onChange={() => setRating(id, i as Rating)} />
            {i} · {label}
          </label>
        ))}
      </div>
      <p className="xsmall muted" style={{ margin: '0.5rem 0 0' }}>{value !== undefined ? ratingHelp[value] : 'Rate yourself honestly; you can change it any time.'}</p>
    </fieldset>
  );
}

export function NotesBox({ id, label = 'Your notes' }: { id: string; label?: string }) {
  const stored = useAppState((s) => s.notes[id] ?? '');
  const [text, setText] = useState(stored);
  const [saved, setSaved] = useState(true);
  const fieldId = useId();
  useEffect(() => {
    setText(stored);
  }, [stored]);
  useEffect(() => {
    if (saved) return;
    const t = window.setTimeout(() => {
      setNote(id, text);
      setSaved(true);
    }, 500);
    return () => window.clearTimeout(t);
  }, [text, saved, id]);
  return (
    <div className="field">
      <label htmlFor={fieldId}>{label}</label>
      <textarea
        id={fieldId}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setSaved(false);
        }}
        onBlur={() => {
          setNote(id, text);
          setSaved(true);
        }}
        placeholder="Observations, versions, questions… Saved in this browser only."
      />
      <span className="field-hint" aria-live="polite">{saved ? 'Saved locally' : 'Saving…'}</span>
    </div>
  );
}

export function StatusLabel({ state }: { state: 'done' | 'progress' | 'todo' }) {
  return (
    <span className={`status status-${state}`}>
      {state === 'done' ? <><Icon name="check" size={12} />Complete</> : state === 'progress' ? 'In progress' : 'Not started'}
    </span>
  );
}

export function ProgressBar({ value, max, label }: { value: number; max: number; label: string }) {
  const pct = max ? Math.round((value / max) * 100) : 0;
  return (
    <div className="progress" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} aria-valuetext={`${value} of ${max}`}>
      <span style={{ width: `${pct}%` }} />
    </div>
  );
}
