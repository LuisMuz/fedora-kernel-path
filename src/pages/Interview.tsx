import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { interview, interviewAreas, topicById, type Difficulty, type InterviewQuestion } from '../content';
import { Diagram } from '../components/Diagram';
import { Breadcrumbs, Callout, usePage } from '../components/ui';
import { update, useAppState, type InterviewState } from '../lib/store';

const kindLabel: Record<InterviewQuestion['kind'], string> = { short: 'Short answer', diagram: 'Explain a diagram', scenario: 'Scenario troubleshooting', 'trade-off': 'Trade-off' };

const emptyAssess = { explain: false, inspect: false, implement: false, troubleshoot: false };

function saveInterview(id: string, patch: Partial<InterviewState>) {
  update((s) => {
    const prev = s.interview[id] ?? { answer: '', assess: emptyAssess };
    return { ...s, interview: { ...s.interview, [id]: { ...prev, ...patch } } };
  });
}

function QuestionCard({ q, recorder = false }: { q: InterviewQuestion; recorder?: boolean }) {
  const st = useAppState((s) => s.interview[q.id]);
  const [hint, setHint] = useState(false);
  const [model, setModel] = useState(false);
  const [draft, setDraft] = useState(st?.answer ?? '');
  useEffect(() => setDraft(st?.answer ?? ''), [st?.answer]);
  const assess = st?.assess ?? emptyAssess;
  const words = draft.trim() ? draft.trim().split(/\s+/).length : 0;
  return (
    <div className="panel" id={`q-${q.id}`} style={{ marginBottom: '1rem' }}>
      <div className="chip-row" style={{ marginBottom: '0.4rem' }}>
        <span className="chip">{q.level}</span><span className="chip">{kindLabel[q.kind]}</span>
        {q.topic && <Link className="chip" to={`/topics/${q.topic}`}>{topicById.get(q.topic)?.title.split(/[,:]/)[0]}</Link>}
      </div>
      <h3 style={{ marginTop: 0 }}>{q.q}</h3>
      <div className="field">
        <label htmlFor={`ans-${q.id}`}>Your answer {recorder ? '(type it as you would say it)' : '(optional)'}</label>
        <textarea id={`ans-${q.id}`} value={draft} onChange={(e) => setDraft(e.target.value)} onBlur={() => saveInterview(q.id, { answer: draft })} placeholder="Write before you look at the model answer. Saved in this browser only." />
        <span className="field-hint">{words} words</span>
      </div>
      <div className="btn-row">
        <button type="button" className="btn" aria-expanded={hint} onClick={() => setHint((v) => !v)}>{hint ? 'Hide hint' : 'Hint'}</button>
        <button type="button" className="btn" aria-expanded={model} onClick={() => { saveInterview(q.id, { answer: draft }); setModel((v) => !v); }}>{model ? 'Hide model answer' : 'Compare with model answer'}</button>
      </div>
      {hint && <p className="small" style={{ marginTop: '0.6rem' }}><em>Hint:</em> {q.hint}</p>}
      {model && (
        <div style={{ marginTop: '0.8rem' }}>
          <Callout kind="ok" title="Model answer"><p>{q.answer}</p></Callout>
          <p className="panel-title">What a strong answer demonstrates</p>
          <ul className="small">{q.demonstrates.map((d) => <li key={d}>{d}</li>)}</ul>
          {recorder && (
            <fieldset>
              <legend>Rubric check — tick what your own answer did</legend>
              {q.demonstrates.map((d) => <label key={d} className="check small"><input type="checkbox" /><span>{d}</span></label>)}
              <p className="xsmall muted" style={{ margin: '0.4rem 0 0' }}>This is a self-assessment against the rubric; nothing grades your text automatically.</p>
            </fieldset>
          )}
          <p className="small"><strong>Common misconception:</strong> {q.misconception}</p>
          <p className="panel-title">Follow-up questions</p>
          <ul className="small">{q.followUps.map((f) => <li key={f}>{f}</li>)}</ul>
          {q.diagramId && <Diagram id={q.diagramId} compact />}
        </div>
      )}
      <fieldset style={{ marginTop: '0.8rem', marginBottom: 0 }}>
        <legend>Self-assessment</legend>
        <div className="chip-row" style={{ gap: '1rem' }}>
          {(['explain', 'inspect', 'implement', 'troubleshoot'] as const).map((k) => (
            <label key={k} className="check small">
              <input type="checkbox" checked={assess[k]} onChange={(e) => saveInterview(q.id, { assess: { ...assess, [k]: e.target.checked } })} />
              <span>Can {k}</span>
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}

export function Interview() {
  usePage('Interview preparation');
  const [params, setParams] = useSearchParams();
  const area = params.get('area') ?? '';
  const level = (params.get('level') ?? '') as Difficulty | '';
  const focus = params.get('q');
  const list = useMemo(() => interview.filter((q) => (!area || q.area === area) && (!level || q.level === level) && (!focus || q.id === focus)), [area, level, focus]);
  const set = (k: string, v: string) => {
    const p = new URLSearchParams(params);
    if (v) p.set(k, v);
    else p.delete(k);
    p.delete('q');
    setParams(p);
  };
  return (
    <div className="page">
      <h1>Interview preparation</h1>
      <p className="lede">{interview.length} questions across kernel, architecture, runtimes, desktop integration, security, packaging and containers — each with a hint, a model answer, what a strong answer demonstrates, a common misconception and follow-ups.</p>
      <div className="btn-row" style={{ marginBottom: '1rem' }}>
        <Link className="btn btn-primary" to="/interview/mock">Start a mock interview</Link>
        <Link className="btn" to="/interview/original-question">How to answer “How comprehensive is your Linux knowledge?”</Link>
      </div>
      <div className="toolbar">
        <div className="field"><label htmlFor="ia">Area</label>
          <select id="ia" value={area} onChange={(e) => set('area', e.target.value)}><option value="">All areas</option>{interviewAreas.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}</select>
        </div>
        <div className="field"><label htmlFor="il">Difficulty</label>
          <select id="il" value={level} onChange={(e) => set('level', e.target.value)}><option value="">Any</option><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></select>
        </div>
        {focus && <button type="button" className="btn btn-ghost" onClick={() => set('q', '')}>Show all questions</button>}
      </div>
      <p className="small muted" aria-live="polite">{list.length} question{list.length === 1 ? '' : 's'}</p>
      {list.map((q) => <QuestionCard key={q.id} q={q} />)}
    </div>
  );
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function MockInterview() {
  usePage('Mock interview');
  const [areas, setAreas] = useState<string[]>(interviewAreas.map((a) => a.id));
  const [count, setCount] = useState(5);
  const [session, setSession] = useState<InterviewQuestion[] | null>(null);
  const [i, setI] = useState(0);
  function start() {
    const pool = interview.filter((q) => areas.includes(q.area));
    setSession(shuffle(pool).slice(0, count));
    setI(0);
  }
  return (
    <div className="page">
      <Breadcrumbs items={[{ label: 'Interview', to: '/interview' }, { label: 'Mock interview' }]} />
      <h1>Mock interview</h1>
      <p className="lede">Answer a random set of questions in writing — as you would say them — then compare against the rubric. Treat the model answers as one good answer, not the only one.</p>
      {!session ? (
        <div className="panel">
          <fieldset>
            <legend>Areas</legend>
            {interviewAreas.map((a) => (
              <label key={a.id} className="check"><input type="checkbox" checked={areas.includes(a.id)} onChange={(e) => setAreas(e.target.checked ? [...areas, a.id] : areas.filter((x) => x !== a.id))} /><span>{a.label}</span></label>
            ))}
          </fieldset>
          <div className="field" style={{ maxWidth: '12rem' }}>
            <label htmlFor="mc">Number of questions</label>
            <select id="mc" value={count} onChange={(e) => setCount(Number(e.target.value))}>{[3, 5, 8, 12].map((n) => <option key={n} value={n}>{n}</option>)}</select>
          </div>
          <button type="button" className="btn btn-primary" disabled={!areas.length} onClick={start}>Start</button>
          {!areas.length && <p className="small" style={{ color: 'var(--danger)' }}>Choose at least one area.</p>}
        </div>
      ) : (
        <>
          <p className="small muted">Question {i + 1} of {session.length}</p>
          <QuestionCard key={session[i].id} q={session[i]} recorder />
          <div className="btn-row">
            <button type="button" className="btn" disabled={i === 0} onClick={() => setI(i - 1)}>Previous question</button>
            {i < session.length - 1 ? <button type="button" className="btn btn-primary" onClick={() => setI(i + 1)}>Next question</button> : <button type="button" className="btn btn-primary" onClick={() => setSession(null)}>Finish</button>}
          </div>
          <p className="small muted" style={{ marginTop: '1rem' }}>Your answers are saved per question and appear again in the question bank.</p>
        </>
      )}
    </div>
  );
}

export function OriginalQuestion() {
  usePage('How to answer the Linux knowledge question');
  return (
    <article className="page">
      <Breadcrumbs items={[{ label: 'Interview', to: '/interview' }, { label: 'The original question' }]} />
      <h1>“How comprehensive is your Linux knowledge?”</h1>
      <p className="lede">A good answer is specific, evidenced and honest about its boundaries. Reciting a list of technologies is the weakest possible answer.</p>
      <Callout kind="warn" title="Only describe what you have actually done"><p>Use the labs and capstone as evidence only after you have completed them, and describe them as learning projects. Never imply professional experience, kernel development or Fedora packager status you do not have.</p></Callout>
      <h2>The five-part structure</h2>
      <ol>
        <li><strong>Scope.</strong> Name the layers you know best. <em>“My strongest areas are userspace and system integration on Fedora — systemd, D-Bus, native builds and RPM packaging — with a working understanding of the kernel interfaces underneath.”</em></li>
        <li><strong>Evidence.</strong> One or two concrete projects with tools. <em>“For example, I packaged a small C service: Meson build, a hardened systemd unit, an RPM built in Mock and installed from a local DNF repository in a VM.”</em></li>
        <li><strong>Depth.</strong> One challenging cross-layer problem, told as symptom → investigation → cause → fix → verification. <em>“It built locally but failed in Mock; root.log showed glib2-devel wasn’t installed, because I had never declared pkgconfig(glib-2.0)…”</em></li>
        <li><strong>Boundary.</strong> What you have not done. <em>“I haven’t written kernel code or maintained an official Fedora package.”</em></li>
        <li><strong>Growth.</strong> What you are learning now and how you validate it. <em>“I’m working through SELinux policy development in a VM, validating each rule in enforcing mode.”</em></li>
      </ol>
      <h2>Draft your answer</h2>
      <p className="small muted">Fill in each part with your real experience. It is saved in this browser only.</p>
      <OriginalDraft />
      <h2>Weak vs strong</h2>
      <div className="table-wrap">
        <table>
          <thead><tr><th scope="col">Weak</th><th scope="col">Strong</th></tr></thead>
          <tbody>
            <tr><td>“I know systemd, SELinux, D-Bus, RPM, containers…”</td><td>Explains how two of them interacted in something you built and what you changed.</td></tr>
            <tr><td>“I’m an expert in Linux.”</td><td>States a target level (systems practitioner) and its evidence.</td></tr>
            <tr><td>Avoids limits.</td><td>Names limits precisely and shows how you would approach them.</td></tr>
            <tr><td>Tool names without results.</td><td>Says what you measured, inspected or fixed, and how you verified it.</td></tr>
          </tbody>
        </table>
      </div>
      <p>Practise the cross-layer story with the <Link to="/cases">failure cases</Link> and rehearse follow-ups in the <Link to="/interview/mock">mock interview</Link>.</p>
    </article>
  );
}

function OriginalDraft() {
  const parts = ['Scope', 'Evidence', 'Depth', 'Boundary', 'Growth'];
  const notes = useAppState((s) => s.notes);
  return (
    <div>
      {parts.map((p) => {
        const key = `original:${p.toLowerCase()}`;
        return (
          <div className="field" key={p}>
            <label htmlFor={key}>{p}</label>
            <textarea id={key} defaultValue={notes[key] ?? ''} style={{ minHeight: '4.5rem' }} onBlur={(e) => update((s) => ({ ...s, notes: { ...s.notes, [key]: e.target.value } }))} />
          </div>
        );
      })}
    </div>
  );
}
