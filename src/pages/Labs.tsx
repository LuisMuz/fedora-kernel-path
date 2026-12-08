import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { labById, labs, topicById, type Risk } from '../content';
import {
  BookmarkButton,
  Breadcrumbs,
  Callout,
  CodeBlock,
  CompleteToggle,
  NotesBox,
  PrevNext,
  Prose,
  RiskBadge,
  SafeLabBanner,
  StatusLabel,
  usePage,
} from '../components/ui';
import { useAppState } from '../lib/store';
import { NotFound } from './NotFound';

export function LabIndex() {
  usePage('Lab library');
  const completed = useAppState((s) => s.completed);
  const [risk, setRisk] = useState<Risk | ''>('');
  const [status, setStatus] = useState<'' | 'done' | 'todo'>('');
  const list = useMemo(
    () => labs.filter((l) => (!risk || l.risk === risk) && (!status || (status === 'done') === !!completed[`lab:${l.id}`])),
    [risk, status, completed],
  );
  return (
    <div className="page-wide">
      <div className="page">
        <h1>Lab library</h1>
        <p className="lede">Hands-on exercises from the guide’s lab catalogue. Each one states its goal, environment, risk, exact commands, what to look for, what to conclude and how to clean up.</p>
        <p className="small muted">These are exercises for you to do. Marking a lab complete only records your own progress in this browser.</p>
      </div>
      <SafeLabBanner />
      <div className="toolbar" aria-label="Filter labs">
        <div className="field"><label htmlFor="lr">Risk</label>
          <select id="lr" value={risk} onChange={(e) => setRisk(e.target.value as Risk | '')}>
            <option value="">Any risk</option><option value="read-only">Read-only</option><option value="low-risk">Low risk</option><option value="state-changing">State-changing</option><option value="high-risk">High risk</option>
          </select>
        </div>
        <div className="field"><label htmlFor="ls">Status</label>
          <select id="ls" value={status} onChange={(e) => setStatus(e.target.value as '' | 'done' | 'todo')}>
            <option value="">All</option><option value="todo">Not done</option><option value="done">Done</option>
          </select>
        </div>
      </div>
      <p className="small muted" aria-live="polite">{list.length} lab{list.length === 1 ? '' : 's'}</p>
      <div className="table-wrap">
        <table>
          <thead><tr><th scope="col">Lab</th><th scope="col">Skills</th><th scope="col">Deliverable</th><th scope="col">Risk</th><th scope="col">Status</th></tr></thead>
          <tbody>
            {list.map((l) => (
              <tr key={l.id}>
                <td><Link to={`/labs/${l.id}`}><strong>{l.title}</strong></Link><div className="xsmall muted">Week {l.weeks.join(', ')} · ~{l.minutes} min{l.optional ? ' · optional' : ''}{l.vmRequired ? ' · VM' : ''}</div></td>
                <td>{l.skills}</td>
                <td>{l.deliverable}</td>
                <td><RiskBadge risk={l.risk} /></td>
                <td><StatusLabel state={completed[`lab:${l.id}`] ? 'done' : 'todo'} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function LabPage() {
  const { id } = useParams();
  const l = id ? labById.get(id) : undefined;
  usePage(l ? `Lab: ${l.title}` : 'Lab not found');
  if (!l) return <NotFound />;
  const i = labs.indexOf(l);
  return (
    <article className="page">
      <Breadcrumbs items={[{ label: 'Labs', to: '/labs' }, { label: l.title }]} />
      <header className="page-head">
        <div className="chip-row">
          <RiskBadge risk={l.risk} />
          {l.vmRequired && <span className="chip">VM snapshot required for some steps</span>}
          <span className="chip">~{l.minutes} min</span>
          {l.optional && <span className="chip">Optional, advanced</span>}
          {l.weeks.map((w) => <Link key={w} className="chip" to={`/weeks/${w}`}>Week {w}</Link>)}
        </div>
        <h1>{l.title}</h1>
        <p className="lede">{l.goal}</p>
        <div className="btn-row"><BookmarkButton href={`#/labs/${l.id}`} title={`Lab: ${l.title}`} /></div>
      </header>

      {(l.vmRequired || l.risk === 'high-risk') && <SafeLabBanner text={l.safeLabBanner} />}

      <dl className="kv">
        <dt>Skills</dt><dd>{l.skills}</dd>
        <dt>Deliverable</dt><dd>{l.deliverable}</dd>
        <dt>Prerequisites</dt><dd>{l.prerequisites.join('; ')}</dd>
        <dt>Environment</dt><dd>{l.environment}</dd>
        <dt>Tested on</dt><dd>{l.testedOn}</dd>
        <dt>Topics</dt><dd>{l.topics.map((t, k) => <span key={t}>{k > 0 && ' · '}<Link to={`/topics/${t}`}>{topicById.get(t)?.title.split(/[,:]/)[0]}</Link></span>)}</dd>
      </dl>

      <h2>Steps</h2>
      <ol className="list-plain">
        {l.steps.map((s, si) => (
          <li key={si} style={{ marginBottom: '1.8rem' }}>
            <h3 className="step-head" style={{ marginTop: '1rem' }}><span className="step-num" aria-hidden="true">{si + 1}</span><span><span className="visually-hidden">Step {si + 1}: </span>{s.title}</span></h3>
            {s.warning && <Callout kind="danger" title="Before you run this"><p>{s.warning}</p></Callout>}
            {s.intro && <Prose text={s.intro} />}
            {s.file && (
              <>
                <p className="small" style={{ marginBottom: 0 }}>Create <code>{s.file.path}</code>:</p>
                <CodeBlock code={s.file.content} lang={s.file.lang} title={s.file.path} />
              </>
            )}
            {s.commands?.map((c, ci) => (
              <div key={ci}>
                {(c.risk === 'high-risk' || c.risk === 'state-changing') && (
                  <p className="small" style={{ margin: '0.6rem 0 -0.4rem', color: c.risk === 'high-risk' ? 'var(--danger)' : 'var(--warn)', fontWeight: 700 }}>
                    {c.risk === 'high-risk' ? 'High risk: VM only.' : 'Changes state: make sure you know the cleanup step.'}
                  </p>
                )}
                <CodeBlock code={c.code} risk={c.risk} />
                <p className="cmd-explain">{c.explain}</p>
              </div>
            ))}
            <Callout kind="info" title="What to look for"><p>{s.observe}</p></Callout>
          </li>
        ))}
      </ol>

      <h2>What you should conclude</h2>
      <ul>{l.conclusions.map((c) => <li key={c}>{c}</li>)}</ul>

      <h2>Cleanup and rollback</h2>
      {l.cleanup.map((c, k) => (
        <div key={k}>
          <p>{c.explain}</p>
          {c.code && <CodeBlock code={c.code} title="cleanup" />}
        </div>
      ))}

      <h2>Reflection questions</h2>
      <ol>{l.reflection.map((r) => <li key={r}>{r}</li>)}</ol>

      <h2>Your lab record</h2>
      <p className="small muted">Record environment, versions, commands and observations. For a fuller write-up use the <Link to="/study/journal">learning journal</Link>. Remove secrets and personal data from pasted output.</p>
      <NotesBox id={`lab:${l.id}`} label="Lab notes" />
      <div className="panel"><CompleteToggle id={`lab:${l.id}`} label="I completed this lab" /></div>

      <PrevNext prev={labs[i - 1] && { to: `/labs/${labs[i - 1].id}`, label: labs[i - 1].title }} next={labs[i + 1] && { to: `/labs/${labs[i + 1].id}`, label: labs[i + 1].title }} />
    </article>
  );
}
