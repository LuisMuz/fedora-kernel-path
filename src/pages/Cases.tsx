import { Link, useParams } from 'react-router-dom';
import { caseById, cases, topicById, type CaseOption } from '../content';
import { BookmarkButton, Breadcrumbs, Callout, CodeBlock, NotesBox, PrevNext, StatusLabel, usePage } from '../components/ui';
import { setCompleted, update, useAppState } from '../lib/store';
import { NotFound } from './NotFound';

const verdictText: Record<CaseOption['verdict'], string> = {
  best: 'Best next step',
  useful: 'Useful, but not the most direct',
  premature: 'Premature',
  unsafe: 'Unsafe',
};

export function CaseIndex() {
  usePage('Diagnose the failure');
  const progress = useAppState((s) => s.caseProgress);
  return (
    <div className="page">
      <h1>Diagnose the failure</h1>
      <p className="lede">Twelve realistic failures. Each starts from symptoms, gives you a first diagnostic action, and asks you to choose the next step before revealing why. The goal is a method you can reuse, not a list of fixes.</p>
      <Callout kind="info" title="The method in one line"><p>Observe the symptom precisely → find the boundary where expected and actual diverge → use the cheapest tool that observes that boundary → change one thing → verify.</p></Callout>
      <ol className="list-plain rows">
        {cases.map((c, i) => {
          const p = progress[c.id];
          return (
            <li key={c.id}>
              <Link to={`/cases/${c.id}`} className="row-link">
                <span className="row-title">{i + 1}. {c.title}</span>
                <span className="row-meta">{c.symptoms}</span>
                <span className="chip-row"><span className="chip">{c.difficulty}</span><StatusLabel state={p?.revealed ? 'done' : p ? 'progress' : 'todo'} /></span>
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function CasePage() {
  const { id } = useParams();
  const c = id ? caseById.get(id) : undefined;
  usePage(c ? `Case: ${c.title}` : 'Case not found');
  const progress = useAppState((s) => (id ? s.caseProgress[id] : undefined));
  if (!c) return <NotFound />;
  const p = progress ?? { stage: 0, picks: [], revealed: false };
  const i = cases.indexOf(c);

  function save(next: typeof p) {
    update((s) => ({ ...s, caseProgress: { ...s.caseProgress, [c!.id]: next } }));
    if (next.revealed) setCompleted(`case:${c!.id}`, true);
  }

  return (
    <article className="page">
      <Breadcrumbs items={[{ label: 'Diagnose the failure', to: '/cases' }, { label: c.title }]} />
      <header className="page-head">
        <div className="chip-row"><span className="chip">{c.difficulty}</span>{c.topics.map((t) => <Link key={t} className="chip" to={`/topics/${t}`}>{topicById.get(t)?.title.split(/[,:]/)[0]}</Link>)}</div>
        <h1>{c.title}</h1>
        <div className="btn-row"><BookmarkButton href={`#/cases/${c.id}`} title={`Case: ${c.title}`} /></div>
      </header>

      <h2>Symptoms</h2>
      <p>{c.symptoms}</p>
      <p className="small"><strong>Environment:</strong> {c.environment}</p>

      <h2>First diagnostic action</h2>
      <p>{c.firstAction.action}</p>
      {c.firstAction.code && <CodeBlock code={c.firstAction.code} risk="read-only" />}
      <Callout kind="info" title="What it shows (illustrative)"><p>{c.firstAction.reveals}</p></Callout>

      {c.stages.map((st, si) => {
        if (si > p.stage) return null;
        const pick = p.picks[si];
        const answered = pick !== undefined;
        return (
          <section key={si} aria-labelledby={`stage-${si}`}>
            <h2 id={`stage-${si}`}>Decision {si + 1}</h2>
            {st.clue && <p className="small"><strong>New evidence:</strong> {st.clue}</p>}
            <p><strong>{st.prompt}</strong></p>
            <div className="option-list" role="group" aria-label={`Options for decision ${si + 1}`}>
              {st.options.map((o, oi) => (
                <div key={oi}>
                  <button
                    type="button"
                    className="option"
                    aria-pressed={pick === oi}
                    disabled={answered}
                    onClick={() => {
                      const picks = [...p.picks];
                      picks[si] = oi;
                      save({ ...p, picks });
                    }}
                  >
                    {o.label}
                  </button>
                  {answered && (
                    <p className="option-feedback">
                      <strong className={`verdict-${o.verdict}`}>{verdictText[o.verdict]}{pick === oi ? ' (your choice)' : ''}:</strong> {o.why}
                    </p>
                  )}
                </div>
              ))}
            </div>
            {answered && (
              <div className="btn-row">
                {st.options[pick].verdict !== 'best' && <span className="small muted">Several options can be reasonable; compare your reasoning with the explanations above.</span>}
                {si === p.stage && si < c.stages.length - 1 && (
                  <button type="button" className="btn btn-primary" onClick={() => save({ ...p, stage: si + 1 })}>Continue to the next decision</button>
                )}
                <button type="button" className="btn btn-ghost" onClick={() => { const picks = p.picks.slice(0, si); save({ stage: si, picks, revealed: false }); }}>Change this answer</button>
              </div>
            )}
          </section>
        );
      })}

      <section aria-labelledby="solution">
        <h2 id="solution">Solution</h2>
        {p.revealed ? (
          <>
            <Callout kind="ok" title="Root cause and fix"><p>{c.solution}</p></Callout>
            <p><strong>How to verify:</strong> {c.verify}</p>
            <h3>What else could cause this?</h3>
            <ul>{c.otherCauses.map((o) => <li key={o}>{o}</li>)}</ul>
            <p><strong>Method to remember:</strong> {c.method}</p>
          </>
        ) : (
          <>
            <p className="small muted">The solution stays hidden until you have committed to your decisions or ask for it.</p>
            <button type="button" className="btn" onClick={() => save({ ...p, revealed: true })}>
              {p.picks.length >= c.stages.length ? 'Reveal the solution' : 'Show the solution now'}
            </button>
          </>
        )}
      </section>

      <NotesBox id={`case:${c.id}`} label="Your reasoning notes" />
      {(p.picks.length > 0 || p.revealed) && <button type="button" className="btn btn-ghost" onClick={() => { save({ stage: 0, picks: [], revealed: false }); setCompleted(`case:${c.id}`, false); }}>Restart this case</button>}

      <PrevNext prev={cases[i - 1] && { to: `/cases/${cases[i - 1].id}`, label: cases[i - 1].title }} next={cases[i + 1] && { to: `/cases/${cases[i + 1].id}`, label: cases[i + 1].title }} />
    </article>
  );
}
