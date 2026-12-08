import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { labById, topicById, weekByNumber, weeks } from '../content';
import { Diagram } from '../components/Diagram';
import {
  BookmarkButton,
  Breadcrumbs,
  Callout,
  Checklist,
  CommandList,
  ComparisonTable,
  CompleteToggle,
  Deeper,
  GlossaryTerms,
  LayerChip,
  NotesBox,
  PrevNext,
  RatingInput,
  ResourceLinks,
  RiskBadge,
  StackRail,
  usePage,
} from '../components/ui';
import { weekChecklistKey } from '../lib/progress';
import { NotFound } from './NotFound';

function CheckpointQ({ q, hint, answer, n }: { q: string; hint: string; answer: string; n: number }) {
  const [showHint, setShowHint] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);
  return (
    <li style={{ marginBottom: '1rem' }}>
      <p style={{ marginBottom: '0.4rem' }}><strong>{q}</strong></p>
      <div className="btn-row">
        <button type="button" className="btn" aria-expanded={showHint} onClick={() => setShowHint((v) => !v)}>{showHint ? 'Hide hint' : 'Show hint'}</button>
        <button type="button" className="btn" aria-expanded={showAnswer} onClick={() => setShowAnswer((v) => !v)}>{showAnswer ? 'Hide model answer' : 'I have answered — show model answer'}</button>
      </div>
      {showHint && <p className="small" style={{ marginTop: '0.5rem' }}><em>Hint:</em> {hint}</p>}
      {showAnswer && <Callout kind="ok" title={`Model answer ${n}`}><p>{answer}</p></Callout>}
    </li>
  );
}

export function WeekPage() {
  const { week } = useParams();
  const w = weekByNumber.get(Number(week));
  usePage(w ? `Week ${w.week}: ${w.title}` : 'Week not found');
  if (!w) return <NotFound />;
  const prev = weekByNumber.get(w.week - 1);
  const next = weekByNumber.get(w.week + 1);
  const href = `#/weeks/${w.week}`;

  return (
    <div className="with-rail">
      <article>
        <Breadcrumbs items={[{ label: 'Roadmap', to: '/roadmap' }, { label: `Week ${w.week}` }]} />
        <header className="page-head">
          <div className="chip-row">
            <LayerChip layer={w.layer} />
            <span className="chip">Part {w.part}</span>
            <span className="chip">{w.hours}</span>
            <span className="chip">{w.difficulty}</span>
          </div>
          <h1>Week {w.week}: {w.title}</h1>
          <p className="lede">{w.summary}</p>
          <div className="btn-row"><BookmarkButton href={href} title={`Week ${w.week}: ${w.title}`} /></div>
        </header>

        <section aria-labelledby="obj">
          <h2 id="obj">Learning objectives</h2>
          <ul>{w.objectives.map((o) => <li key={o}>{o}</li>)}</ul>
        </section>

        <section aria-labelledby="pre">
          <h2 id="pre">Prerequisites</h2>
          <ul>
            {w.prerequisites.map((p, i) => (
              <li key={i}>
                {p.week ? <Link to={`/weeks/${p.week}`}>Week {p.week}: {weekByNumber.get(p.week)?.title}</Link> : null}
                {p.topic ? <Link to={`/topics/${p.topic}`}>{topicById.get(p.topic)?.title}</Link> : null}
                {(p.week || p.topic) && ' — '}
                {p.note}
              </li>
            ))}
          </ul>
          <p className="small muted">Estimated time: about {Math.round(w.estimatedMinutes / 60)} hours including labs.</p>
        </section>

        <section aria-labelledby="concepts">
          <h2 id="concepts">Concepts</h2>
          {w.concepts.map((c) => (
            <div key={c.title}>
              <h3>{c.title}</h3>
              <p>{c.body}</p>
              {c.deeper && <Deeper><p>{c.deeper}</p></Deeper>}
            </div>
          ))}
          <p className="small">
            Go deeper in the encyclopedia:{' '}
            {w.topics.map((t, i) => <span key={t}>{i > 0 && ' · '}<Link to={`/topics/${t}`}>{topicById.get(t)?.title}</Link></span>)}
          </p>
        </section>

        <section aria-labelledby="model">
          <h2 id="model">Mental model</h2>
          <Callout kind="info"><p>{w.mentalModel}</p></Callout>
          {w.diagramId && <Diagram id={w.diagramId} />}
          {w.comparisons?.map((c) => <ComparisonTable key={c} id={c} />)}
        </section>

        <section aria-labelledby="vocab">
          <h2 id="vocab">Key vocabulary</h2>
          <GlossaryTerms ids={w.vocabulary} />
        </section>

        <section aria-labelledby="cmds">
          <h2 id="cmds">Fedora commands, explained</h2>
          <p className="small muted">Each command shows its risk level. Read-only commands are safe on your workstation. Install missing tools with <code>sudo dnf install &lt;package&gt;</code>.</p>
          <CommandList items={w.commands} />
        </section>

        <section aria-labelledby="labs">
          <h2 id="labs">Hands-on lab{w.labs.length > 1 ? 's' : ''}</h2>
          <ul className="list-plain rows">
            {w.labs.map((id) => {
              const l = labById.get(id)!;
              return (
                <li key={id} style={{ padding: '0.7rem 0' }}>
                  <Link to={`/labs/${id}`}><strong>{l.title}</strong></Link>
                  <p className="small" style={{ margin: '0.2rem 0' }}>{l.goal}</p>
                  <div className="chip-row"><RiskBadge risk={l.risk} /><span className="chip">~{l.minutes} min</span>{l.vmRequired && <span className="chip">VM required</span>}</div>
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="expected">
          <h2 id="expected">Expected observations</h2>
          <p className="small muted">These describe the kind of result to look for. Exact output depends on your hardware, release and configuration.</p>
          <ul>{w.expected.map((e) => <li key={e}>{e}</li>)}</ul>
        </section>

        <section aria-labelledby="mistakes">
          <h2 id="mistakes">Common mistakes and troubleshooting</h2>
          <div className="table-wrap">
            <table>
              <thead><tr><th scope="col">Mistake</th><th scope="col">Do this instead</th></tr></thead>
              <tbody>{w.mistakes.map((m) => <tr key={m.mistake}><td>{m.mistake}</td><td>{m.fix}</td></tr>)}</tbody>
            </table>
          </div>
        </section>

        <section aria-labelledby="checkpoint">
          <h2 id="checkpoint">Checkpoint</h2>
          <p className="small muted">Answer out loud or in your notes first, then compare.</p>
          <ol>{w.checkpoint.map((c, i) => <CheckpointQ key={i} n={i + 1} {...c} />)}</ol>
          <p className="small">More practice: <Link to={`/study/quiz?week=${w.week}`}>quiz for week {w.week}</Link> · <Link to="/study/flashcards">flashcards</Link></p>
        </section>

        <section aria-labelledby="res">
          <h2 id="res">Curated resources</h2>
          <ResourceLinks ids={w.resources} />
        </section>

        <section aria-labelledby="done">
          <h2 id="done">Completion</h2>
          <Checklist items={w.checklist} keyFor={(i) => weekChecklistKey(w.week, i)} />
          <div style={{ margin: '1rem 0' }}><RatingInput id={`week:${w.week}`} /></div>
          <NotesBox id={`week:${w.week}`} label={`Notes for week ${w.week}`} />
          <div className="panel"><CompleteToggle id={`week:${w.week}`} label={`Week ${w.week} is complete`} /></div>
        </section>

        <PrevNext
          prev={prev ? { to: `/weeks/${prev.week}`, label: `Week ${prev.week}: ${prev.title}` } : undefined}
          next={next ? { to: `/weeks/${next.week}`, label: `Week ${next.week}: ${next.title}` } : { to: '/capstone', label: 'Capstone workspace' }}
        />
      </article>
      <aside className="rail" aria-label="Lesson tools">
        <StackRail layer={w.layer} />
        <nav aria-label="On this page">
          <p className="panel-title">On this page</p>
          <ul className="list-plain small" style={{ display: 'grid', gap: '0.2rem' }}>
            {[['obj', 'Objectives'], ['pre', 'Prerequisites'], ['concepts', 'Concepts'], ['model', 'Mental model'], ['vocab', 'Vocabulary'], ['cmds', 'Commands'], ['labs', 'Labs'], ['expected', 'Expected observations'], ['mistakes', 'Common mistakes'], ['checkpoint', 'Checkpoint'], ['res', 'Resources'], ['done', 'Completion']].map(([id, label]) => (
              <li key={id}><a href={`#${id}`} onClick={(e) => { e.preventDefault(); document.getElementById(id)?.scrollIntoView(); }}>{label}</a></li>
            ))}
          </ul>
        </nav>
        <div>
          <p className="panel-title">All weeks</p>
          <select aria-label="Jump to week" value={w.week} onChange={(e) => { window.location.hash = `#/weeks/${e.target.value}`; }}>
            {weeks.map((x) => <option key={x.week} value={x.week}>Week {x.week}: {x.title}</option>)}
          </select>
        </div>
      </aside>
    </div>
  );
}
