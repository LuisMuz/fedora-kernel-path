import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, NavLink, useParams, useSearchParams } from 'react-router-dom';
import { quiz, topicById, topics, weeks, type QuizItem } from '../content';
import { Callout, ProgressBar, usePage } from '../components/ui';
import {
  exportJSON,
  isStorageAvailable,
  replaceState,
  resetState,
  sanitize,
  STORAGE_KEY,
  today,
  toggleBookmark,
  update,
  useAppState,
  type JournalEntry,
} from '../lib/store';
import { dueCards, flashcards, nextCardState, overallProgress, ratingLabels, weekProgress } from '../lib/progress';

const tabs = [
  { id: '', label: 'Progress' },
  { id: 'flashcards', label: 'Flashcards' },
  { id: 'quiz', label: 'Quiz' },
  { id: 'questions', label: 'Open questions' },
  { id: 'journal', label: 'Lab journal' },
  { id: 'data', label: 'Export & reset' },
];

export function Study() {
  const { tab = '' } = useParams();
  const current = tabs.find((t) => t.id === tab) ?? tabs[0];
  usePage(`Study tools: ${current.label}`);
  return (
    <div className="page-wide" style={{ maxWidth: '62rem' }}>
      <h1>Study tools &amp; progress</h1>
      <nav className="tabs" aria-label="Study tools">
        {tabs.map((t) => <NavLink key={t.id} to={t.id ? `/study/${t.id}` : '/study'} end>{t.label}</NavLink>)}
      </nav>
      {current.id === '' && <ProgressTab />}
      {current.id === 'flashcards' && <Flashcards />}
      {current.id === 'quiz' && <Quiz />}
      {current.id === 'questions' && <Questions />}
      {current.id === 'journal' && <Journal />}
      {current.id === 'data' && <DataTab />}
    </div>
  );
}

function ProgressTab() {
  const s = useAppState((st) => st);
  const prog = overallProgress(s);
  return (
    <>
      <div className="grid-3">
        <div className="panel stat"><span className="stat-value">{prog.weeksComplete}/{prog.weeksTotal}</span><span className="stat-label">weeks complete</span></div>
        <div className="panel stat"><span className="stat-value">{prog.labsDone}/{prog.labsTotal}</span><span className="stat-label">labs done</span></div>
        <div className="panel stat"><span className="stat-value">{s.quizHistory.length}</span><span className="stat-label">quiz attempts</span></div>
      </div>
      <h2>Weeks</h2>
      <div className="table-wrap">
        <table>
          <thead><tr><th scope="col">Week</th><th scope="col">Checklist + labs</th><th scope="col">Self-rating</th><th scope="col">Complete</th></tr></thead>
          <tbody>
            {weeks.map((w) => {
              const wp = weekProgress(s, w);
              const r = s.ratings[`week:${w.week}`];
              return (
                <tr key={w.week}>
                  <th scope="row"><Link to={`/weeks/${w.week}`}>Week {w.week}: {w.title}</Link></th>
                  <td style={{ minWidth: '9rem' }}><ProgressBar value={wp.done} max={wp.total} label={`Week ${w.week} progress`} /><span className="xsmall muted">{wp.done}/{wp.total}</span></td>
                  <td>{r !== undefined ? `${r} · ${ratingLabels[r]}` : <span className="muted">—</span>}</td>
                  <td>{wp.complete ? 'Yes' : 'No'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <h2>Topic mastery</h2>
      <p className="small muted">Target for a systems practitioner: 2 or higher everywhere; 3 in systemd, D-Bus, debugging, native builds, RPM and DNF/repositories.</p>
      <div className="table-wrap">
        <table>
          <thead><tr><th scope="col">Topic</th><th scope="col">Rating</th></tr></thead>
          <tbody>
            {topics.map((t) => {
              const r = s.ratings[`topic:${t.id}`];
              return <tr key={t.id}><th scope="row"><Link to={`/topics/${t.id}`}>{t.number}. {t.title.split(/[,:]/)[0]}</Link></th><td>{r !== undefined ? `${r} · ${ratingLabels[r]}` : <span className="muted">Not rated</span>}</td></tr>;
            })}
          </tbody>
        </table>
      </div>
      <h2>Saved items</h2>
      {s.bookmarks.length ? (
        <ul className="list-plain rows">
          {s.bookmarks.map((b) => (
            <li key={b.href} style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', padding: '0.5rem 0' }}>
              <Link to={b.href.slice(1)}>{b.title}</Link>
              <button type="button" className="btn btn-ghost small" onClick={() => toggleBookmark(b.href, b.title)}>Remove</button>
            </li>
          ))}
        </ul>
      ) : <p className="empty">Nothing saved yet. Use “Save” on a lesson, topic, lab, diagram or case.</p>}
    </>
  );
}

function Flashcards() {
  const cards = useAppState((s) => s.cards);
  const all = useAppState((s) => s);
  const [topic, setTopic] = useState('');
  const [flipped, setFlipped] = useState(false);
  const [practiceAll, setPracticeAll] = useState(false);
  const t = today();
  const due = useMemo(() => (practiceAll ? flashcards.filter((c) => !topic || c.topic === topic) : dueCards(all, t, topic || undefined)), [all, t, topic, practiceAll]);
  const card = due[0];
  const learned = flashcards.filter((c) => (cards[c.id]?.box ?? 0) >= 3).length;
  function answer(knew: boolean) {
    if (!card) return;
    update((s) => ({ ...s, cards: { ...s.cards, [card.id]: nextCardState(s.cards[card.id], knew, t) } }));
    setFlipped(false);
  }
  return (
    <>
      <p>Cards are generated from the glossary: one for each definition and one for each “how is this different from…” distinction. Spaced repetition (a Leitner system) shows a card again after 1, 3, 7 or 16 days when you know it, and tomorrow when you do not.</p>
      <div className="toolbar">
        <div className="field grow"><label htmlFor="ft">Topic</label>
          <select id="ft" value={topic} onChange={(e) => { setTopic(e.target.value); setFlipped(false); }}>
            <option value="">All topics</option>{topics.map((x) => <option key={x.id} value={x.id}>{x.title.split(/[,:]/)[0]}</option>)}
          </select>
        </div>
        <label className="check"><input type="checkbox" checked={practiceAll} onChange={(e) => setPracticeAll(e.target.checked)} /><span>Practise all cards, ignoring the schedule</span></label>
      </div>
      <p className="small muted" aria-live="polite">{due.length} card{due.length === 1 ? '' : 's'} {practiceAll ? 'in this set' : 'due today'} · {learned} of {flashcards.length} cards well learned</p>
      {card ? (
        <>
          <div className="flashcard" aria-live="polite">
            {!flipped ? (
              <div>
                <div className="xsmall muted" style={{ marginBottom: '0.6rem' }}>{card.kind === 'definition' ? 'Define' : 'Distinguish'}{card.topic ? ` · ${topicById.get(card.topic)?.title.split(/[,:]/)[0]}` : ''}</div>
                <div className={card.kind === 'definition' ? 'term' : undefined}>{card.front}</div>
              </div>
            ) : (
              <div style={{ fontSize: 'var(--fs-md)', textAlign: 'left', maxWidth: '60ch' }}>{card.back}</div>
            )}
          </div>
          <div className="btn-row" style={{ marginTop: '0.75rem', justifyContent: 'center' }}>
            {!flipped ? (
              <button type="button" className="btn btn-primary" onClick={() => setFlipped(true)}>Show answer</button>
            ) : (
              <>
                <button type="button" className="btn" onClick={() => answer(false)}>I did not know it</button>
                <button type="button" className="btn btn-primary" onClick={() => answer(true)}>I knew it</button>
              </>
            )}
          </div>
        </>
      ) : (
        <p className="empty">No cards due {topic ? 'for this topic ' : ''}today. Come back tomorrow, or tick “Practise all cards”.</p>
      )}
    </>
  );
}

/** Deterministic per-question shuffle so the correct answer is not always in the same position. */
function shuffleChoices(q: QuizItem): QuizItem {
  let h = 2166136261;
  for (const ch of q.id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  const order = q.choices.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 13), 0x5bd1e995) >>> 0;
    const j = h % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return { ...q, choices: order.map((i) => q.choices[i]), correct: order.indexOf(q.correct) };
}

function Quiz() {
  const [params, setParams] = useSearchParams();
  const week = params.get('week') ?? '';
  const history = useAppState((s) => s.quizHistory);
  const items = useMemo(() => quiz.filter((q) => !week || String(q.week) === week).map(shuffleChoices), [week]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [hints, setHints] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const score = items.filter((q) => answers[q.id] === q.correct).length;
  function submit(e: FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    update((s) => ({ ...s, quizHistory: [...s.quizHistory, { at: new Date().toISOString(), scope: week ? `Week ${week}` : 'All weeks', score, total: items.length }].slice(-200) }));
  }
  function reset() {
    setAnswers({});
    setHints({});
    setSubmitted(false);
  }
  return (
    <>
      <div className="toolbar">
        <div className="field"><label htmlFor="qw">Scope</label>
          <select id="qw" value={week} onChange={(e) => { const p = new URLSearchParams(params); if (e.target.value) p.set('week', e.target.value); else p.delete('week'); setParams(p); reset(); }}>
            <option value="">All weeks ({quiz.length} questions)</option>
            {weeks.map((w) => <option key={w.week} value={w.week}>Week {w.week}</option>)}
          </select>
        </div>
      </div>
      <form onSubmit={submit}>
        <ol>
          {items.map((q) => {
            const chosen = answers[q.id];
            return (
              <li key={q.id} style={{ marginBottom: '1.4rem' }}>
                <fieldset>
                  <legend style={{ fontSize: 'var(--fs-md)' }}>{q.q}</legend>
                  {q.choices.map((c, ci) => {
                    const correct = submitted && ci === q.correct;
                    const wrong = submitted && chosen === ci && ci !== q.correct;
                    return (
                      <label key={ci} className="check" style={{ marginBottom: '0.3rem' }}>
                        <input type="radio" name={q.id} checked={chosen === ci} disabled={submitted} onChange={() => setAnswers({ ...answers, [q.id]: ci })} />
                        <span>{c}{correct && <strong className="verdict-best"> — correct answer</strong>}{wrong && <strong className="verdict-unsafe"> — your answer</strong>}</span>
                      </label>
                    );
                  })}
                  {!submitted && <button type="button" className="btn btn-ghost small" aria-expanded={!!hints[q.id]} onClick={() => setHints({ ...hints, [q.id]: !hints[q.id] })}>{hints[q.id] ? 'Hide hint' : 'Hint'}</button>}
                  {hints[q.id] && !submitted && <p className="small" style={{ margin: '0.4rem 0 0' }}><em>Hint:</em> {q.hint}</p>}
                  {submitted && <p className="small" style={{ margin: '0.4rem 0 0' }}><strong>{chosen === q.correct ? 'Correct.' : chosen === undefined ? 'Not answered.' : 'Not quite.'}</strong> {q.explanation} {q.week && <Link to={`/weeks/${q.week}`}>Review week {q.week}</Link>}</p>}
                </fieldset>
              </li>
            );
          })}
        </ol>
        {!submitted ? (
          <button type="submit" className="btn btn-primary">Check answers</button>
        ) : (
          <div className="panel" aria-live="polite">
            <p style={{ margin: 0 }}><strong>Score: {score} / {items.length}</strong></p>
            <button type="button" className="btn" style={{ marginTop: '0.6rem' }} onClick={reset}>Try again</button>
          </div>
        )}
      </form>
      <h2>Score history</h2>
      {history.length ? (
        <div className="table-wrap">
          <table>
            <thead><tr><th scope="col">When</th><th scope="col">Scope</th><th scope="col">Score</th></tr></thead>
            <tbody>{[...history].reverse().slice(0, 20).map((h, i) => <tr key={i}><td>{new Date(h.at).toLocaleString()}</td><td>{h.scope}</td><td>{h.score} / {h.total}</td></tr>)}</tbody>
          </table>
        </div>
      ) : <p className="empty">No attempts yet.</p>}
    </>
  );
}

function Questions() {
  const qs = useAppState((s) => s.questions);
  const [text, setText] = useState('');
  function add(e: FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    update((s) => ({ ...s, questions: [{ id: crypto.randomUUID(), text: text.trim(), created: new Date().toISOString(), resolved: false }, ...s.questions] }));
    setText('');
  }
  const set = (id: string, patch: Partial<{ resolved: boolean }>) => update((s) => ({ ...s, questions: s.questions.map((q) => (q.id === id ? { ...q, ...patch } : q)) }));
  return (
    <>
      <p>Keep a list of questions you still cannot answer. Revisit them weekly; mark them resolved when you can explain the answer without notes.</p>
      <form onSubmit={add} className="toolbar">
        <div className="field grow"><label htmlFor="nq">New question</label><input id="nq" type="text" value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. Why does BIND_NOW improve security?" /></div>
        <button type="submit" className="btn btn-primary" disabled={!text.trim()}>Add question</button>
      </form>
      {qs.length ? (
        <ul className="list-plain rows">
          {qs.map((q) => (
            <li key={q.id} style={{ display: 'flex', gap: '1rem', alignItems: 'center', justifyContent: 'space-between', padding: '0.5rem 0' }}>
              <label className="check"><input type="checkbox" checked={q.resolved} onChange={(e) => set(q.id, { resolved: e.target.checked })} /><span style={{ textDecoration: q.resolved ? 'line-through' : undefined }}>{q.text}</span></label>
              <button type="button" className="btn btn-ghost small" onClick={() => update((s) => ({ ...s, questions: s.questions.filter((x) => x.id !== q.id) }))}>Delete</button>
            </li>
          ))}
        </ul>
      ) : <p className="empty">No open questions. Add one whenever a lesson leaves you unsure.</p>}
    </>
  );
}

const emptyEntry = (): JournalEntry => ({ id: '', date: today(), title: '', environment: '', commands: '', observations: '', conclusion: '', links: '' });

function Journal() {
  const entries = useAppState((s) => s.journal);
  const [draft, setDraft] = useState<JournalEntry>(emptyEntry());
  const editing = !!draft.id;
  function save(e: FormEvent) {
    e.preventDefault();
    if (!draft.title.trim()) return;
    update((s) => ({
      ...s,
      journal: editing ? s.journal.map((j) => (j.id === draft.id ? draft : j)) : [{ ...draft, id: crypto.randomUUID() }, ...s.journal],
    }));
    setDraft(emptyEntry());
  }
  const f = (k: keyof JournalEntry) => ({ value: draft[k], onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setDraft({ ...draft, [k]: e.target.value }) });
  return (
    <>
      <p>For each lab record the question, environment and versions, commands, observations, conclusion and documentation links. Remove secrets and personal data from pasted output.</p>
      <form onSubmit={save} className="panel">
        <h2 className="panel-title">{editing ? 'Edit entry' : 'New entry'}</h2>
        <div className="grid-2">
          <div className="field"><label htmlFor="jt">Question or lab</label><input id="jt" type="text" required {...f('title')} /></div>
          <div className="field"><label htmlFor="jd">Date</label><input id="jd" type="text" {...f('date')} /></div>
        </div>
        <div className="field"><label htmlFor="je">Environment and versions</label><input id="je" type="text" placeholder="e.g. Fedora 44 VM, kernel 7.2, systemd 259" {...f('environment')} /></div>
        <div className="field"><label htmlFor="jc">Commands used</label><textarea id="jc" style={{ fontFamily: 'var(--font-mono)' }} {...f('commands')} /></div>
        <div className="field"><label htmlFor="jo">Observations</label><textarea id="jo" {...f('observations')} /></div>
        <div className="field"><label htmlFor="jcon">Conclusion</label><textarea id="jcon" style={{ minHeight: '4rem' }} {...f('conclusion')} /></div>
        <div className="field"><label htmlFor="jl">Documentation links</label><input id="jl" type="text" {...f('links')} /></div>
        <div className="btn-row">
          <button type="submit" className="btn btn-primary" disabled={!draft.title.trim()}>{editing ? 'Save changes' : 'Add entry'}</button>
          {editing && <button type="button" className="btn" onClick={() => setDraft(emptyEntry())}>Cancel editing</button>}
        </div>
      </form>
      <h2>Entries</h2>
      {entries.length ? entries.map((j) => (
        <article key={j.id} className="panel" style={{ marginBottom: '0.75rem' }}>
          <h3 style={{ marginTop: 0 }}>{j.title}</h3>
          <p className="xsmall muted">{j.date}{j.environment ? ` · ${j.environment}` : ''}</p>
          {j.commands && <pre className="small" style={{ whiteSpace: 'pre-wrap', background: 'var(--code-bg)', padding: '0.5rem', borderRadius: 'var(--radius-s)' }}>{j.commands}</pre>}
          {j.observations && <p className="small"><strong>Observed:</strong> {j.observations}</p>}
          {j.conclusion && <p className="small"><strong>Concluded:</strong> {j.conclusion}</p>}
          {j.links && <p className="small"><strong>Links:</strong> {j.links}</p>}
          <div className="btn-row">
            <button type="button" className="btn btn-ghost small" onClick={() => setDraft(j)}>Edit</button>
            <button type="button" className="btn btn-ghost small" onClick={() => update((s) => ({ ...s, journal: s.journal.filter((x) => x.id !== j.id) }))}>Delete</button>
          </div>
        </article>
      )) : <p className="empty">No entries yet.</p>}
    </>
  );
}

function DataTab() {
  const [msg, setMsg] = useState<{ kind: 'ok' | 'danger'; text: string } | null>(null);
  const [confirming, setConfirming] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  function doExport() {
    const blob = new Blob([exportJSON()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `linux-systems-lab-progress-${today()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setMsg({ kind: 'ok', text: 'Exported. Keep the file somewhere safe; it contains your notes.' });
  }
  async function doImport(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 5_000_000) {
      setMsg({ kind: 'danger', text: 'That file is larger than 5 MB, which is far bigger than any export. Nothing was imported.' });
      return;
    }
    try {
      const parsed = sanitize(JSON.parse(await file.text()));
      if (!parsed) {
        setMsg({ kind: 'danger', text: 'This file is not a Linux Systems Lab export (missing or newer “version”). Nothing was imported.' });
        return;
      }
      replaceState(parsed);
      setMsg({ kind: 'ok', text: `Imported: ${Object.keys(parsed.completed).length} completed items, ${Object.keys(parsed.notes).length} notes, ${parsed.journal.length} journal entries.` });
    } catch {
      setMsg({ kind: 'danger', text: 'The file could not be read as JSON. Nothing was imported.' });
    }
  }
  return (
    <>
      <h2 style={{ marginTop: 0 }}>What is stored</h2>
      <p>Progress, self-ratings, notes, saved items, recently visited pages, flashcard schedule, quiz history, open questions, journal entries, interview answers, case progress, your version matrix and theme preference — all in this browser’s localStorage under the key <code>{STORAGE_KEY}</code>. Nothing is sent to a server. Clearing site data or using a private window removes it, so export regularly.</p>
      {!isStorageAvailable() && <Callout kind="warn" title="Storage unavailable"><p>This browser is blocking local storage, so changes will be lost when you close the tab. Export before leaving.</p></Callout>}
      <h2>Export</h2>
      <button type="button" className="btn btn-primary" onClick={doExport}>Download progress as JSON</button>
      <h2>Import</h2>
      <p className="small">Importing replaces your current progress with the file’s contents. The file is validated; unknown fields are ignored.</p>
      <label className="btn" htmlFor="import-file" style={{ cursor: 'pointer' }}>Choose a JSON file to import</label>
      <input ref={fileRef} id="import-file" type="file" accept="application/json,.json" className="visually-hidden" onChange={doImport} />
      {msg && <div role="status" style={{ marginTop: '1rem' }}><Callout kind={msg.kind}><p>{msg.text}</p></Callout></div>}
      <h2>Reset</h2>
      {!confirming ? (
        <button type="button" className="btn btn-danger" onClick={() => setConfirming(true)}>Reset all progress…</button>
      ) : (
        <Callout kind="danger" title="Delete all progress, notes and journal entries?">
          <p>This cannot be undone. Export first if you might want it back.</p>
          <div className="btn-row">
            <button type="button" className="btn btn-danger" onClick={() => { resetState(); setConfirming(false); setMsg({ kind: 'ok', text: 'All progress was reset.' }); }}>Yes, delete everything</button>
            <button type="button" className="btn" onClick={() => setConfirming(false)}>Cancel</button>
          </div>
        </Callout>
      )}
    </>
  );
}
