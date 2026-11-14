import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { docTypeLabel, search, type DocType } from '../lib/search';
import { useAppState } from '../lib/store';
import { usePage } from '../components/ui';
import { weeks } from '../content';

export function SearchPage() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  usePage(q ? `Search: ${q}` : 'Search');
  const completed = useAppState((s) => s.completed);
  const [type, setType] = useState<DocType | ''>('');
  const [week, setWeek] = useState('');
  const [diff, setDiff] = useState('');
  const [format, setFormat] = useState('');
  const [status, setStatus] = useState<'' | 'done' | 'todo'>('');
  const raw = useMemo(() => search(q), [q]);
  const results = raw.filter(
    (d) =>
      (!type || d.type === type) &&
      (!week || d.weeks.includes(Number(week))) &&
      (!diff || d.difficulty === diff) &&
      (!format || d.format === format) &&
      (!status || (d.progressKey && (status === 'done') === !!completed[d.progressKey])),
  );
  const formats = [...new Set(raw.map((d) => d.format).filter(Boolean))] as string[];
  return (
    <div className="page">
      <h1>Search</h1>
      <form role="search" onSubmit={(e) => e.preventDefault()} className="toolbar">
        <div className="field grow"><label htmlFor="sq">Search lessons, topics, labs, glossary, commands, questions and resources</label>
          <input id="sq" type="search" value={q} autoFocus onChange={(e) => setParams(e.target.value ? { q: e.target.value } : {})} placeholder="e.g. SCM_RIGHTS, BuildRequires, page fault" />
        </div>
      </form>
      {q && (
        <div className="toolbar" aria-label="Filter results">
          <div className="field"><label htmlFor="st">Type</label><select id="st" value={type} onChange={(e) => setType(e.target.value as DocType | '')}><option value="">All types</option>{(Object.keys(docTypeLabel) as DocType[]).map((t) => <option key={t} value={t}>{docTypeLabel[t]}</option>)}</select></div>
          <div className="field"><label htmlFor="sw">Week</label><select id="sw" value={week} onChange={(e) => setWeek(e.target.value)}><option value="">Any week</option>{weeks.map((w) => <option key={w.week} value={w.week}>Week {w.week}</option>)}</select></div>
          <div className="field"><label htmlFor="sd">Difficulty</label><select id="sd" value={diff} onChange={(e) => setDiff(e.target.value)}><option value="">Any</option><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></select></div>
          <div className="field"><label htmlFor="sf">Resource format</label><select id="sf" value={format} onChange={(e) => setFormat(e.target.value)}><option value="">Any</option>{formats.map((f) => <option key={f} value={f}>{f}</option>)}</select></div>
          <div className="field"><label htmlFor="ss">Completion</label><select id="ss" value={status} onChange={(e) => setStatus(e.target.value as '' | 'done' | 'todo')}><option value="">Any</option><option value="todo">Not completed</option><option value="done">Completed</option></select></div>
        </div>
      )}
      <p className="small muted" aria-live="polite">{q ? `${results.length} result${results.length === 1 ? '' : 's'} for “${q}”` : 'Type to search. Tip: press / anywhere to jump to the search box.'}</p>
      {q && results.length === 0 && <p className="empty">No matches. Try a shorter term, an alias (e.g. “ld.so” or “dynamic loader”), or clear the filters.</p>}
      <ul className="list-plain rows">
        {results.slice(0, 80).map((d) => (
          <li key={d.id}>
            <Link to={d.href.slice(1)} className="row-link">
              <span className="row-meta">{docTypeLabel[d.type]}{d.weeks.length ? ` · week ${d.weeks.join(', ')}` : ''}{d.progressKey && completed[d.progressKey] ? ' · completed' : ''}</span>
              <span className="row-title">{d.title}</span>
              <span className="row-meta">{d.text.slice(0, 180)}{d.text.length > 180 ? '…' : ''}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
