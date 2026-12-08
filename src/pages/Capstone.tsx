import { Link } from 'react-router-dom';
import { capstone, commandById } from '../content';
import { BookmarkButton, Callout, Checklist, CodeBlock, NotesBox, ProgressBar, SafeLabBanner, usePage } from '../components/ui';
import { useAppState } from '../lib/store';

export function Capstone() {
  usePage('Capstone: Fedora Systems Integration Lab');
  const completed = useAppState((s) => s.completed);
  const done = capstone.capstoneStages.filter((st) => completed[`capstone:${st.id}`]).length;
  return (
    <article className="page">
      <h1>Capstone: Fedora Systems Integration Lab</h1>
      <p className="lede">{capstone.capstoneGoal}</p>
      <div className="btn-row"><BookmarkButton href="#/capstone" title="Capstone workspace" /></div>
      <div style={{ margin: '1rem 0' }}>
        <ProgressBar value={done} max={capstone.capstoneStages.length} label="Capstone stages complete" />
        <p className="small muted" style={{ marginTop: '0.3rem' }}>{done} of {capstone.capstoneStages.length} stages marked complete</p>
      </div>
      <SafeLabBanner text="The capstone installs packages, services and possibly policy. Develop on your workstation as a normal user, but install, upgrade, break and remove the package only in a disposable Fedora VM." />
      <Callout kind="ok" title="Definition of done"><p>{capstone.capstoneDefinitionOfDone}</p></Callout>

      <h2>Stages</h2>
      <ol className="list-plain">
        {capstone.capstoneStages.map((st, i) => (
          <li key={st.id} className="panel" style={{ marginBottom: '1rem' }}>
            <h3 className="step-head" style={{ marginTop: 0 }}><span className="step-num" aria-hidden="true">{i + 1}</span><span><span className="visually-hidden">Stage {i + 1}: </span>{st.title}</span></h3>
            <p>{st.goal}</p>
            <p className="panel-title">Tasks</p>
            <ul className="small">{st.tasks.map((t) => <li key={t}>{t}</li>)}</ul>
            <p className="small"><strong>Evidence to keep:</strong> {st.evidence}</p>
            {st.commands && (
              <details className="deeper">
                <summary>Commands for this stage</summary>
                <div>{st.commands.map((c) => { const cmd = commandById.get(c); return cmd ? <CodeBlock key={c} code={cmd.cmd} risk={cmd.risk} title={cmd.purpose} /> : null; })}</div>
              </details>
            )}
            <p className="panel-title">Acceptance</p>
            <Checklist items={st.acceptance} keyFor={(k) => `capstone:${st.id}:acc:${k}`} />
            <p className="small" style={{ marginTop: '0.6rem' }}>See: {st.links.map((l, k) => <span key={l}>{k > 0 && ' · '}<Link to={l.slice(1)}>{l.replace('#/', '')}</Link></span>)}</p>
            <Checklist items={['Stage complete']} keyFor={() => `capstone:${st.id}`} />
          </li>
        ))}
      </ol>

      <h2>Sample repository layout</h2>
      <CodeBlock code={capstone.capstoneLayout} lang="text" title="fedora-systems-lab/" />

      <h2>Suggested acceptance tests (run in a fresh VM)</h2>
      <Checklist items={capstone.capstoneAcceptanceTests} keyFor={(k) => `capstone:test:${k}`} />

      <h2>Rubric</h2>
      <div className="table-wrap">
        <table>
          <thead><tr><th scope="col">Criterion</th><th scope="col">1 · Working</th><th scope="col">2 · Solid</th><th scope="col">3 · Strong</th></tr></thead>
          <tbody>{capstone.capstoneRubric.map((r) => <tr key={r.criterion}><th scope="row">{r.criterion}</th>{r.levels.map((l) => <td key={l}>{l}</td>)}</tr>)}</tbody>
        </table>
      </div>

      <h2>Stretch goals</h2>
      <Checklist items={capstone.capstoneStretch} keyFor={(k) => `capstone:stretch:${k}`} />

      <h2>Capstone notes</h2>
      <NotesBox id="capstone" label="Design decisions, problems and links" />
      <p className="small muted">When you describe the capstone later, describe what you actually built and tested. The <Link to="/interview/original-question">answer framework</Link> shows how.</p>
    </article>
  );
}
