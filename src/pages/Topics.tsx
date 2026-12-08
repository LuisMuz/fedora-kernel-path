import { Fragment, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { commandById, layers, topicById, topics, weekByNumber, type Difficulty, type LayerId } from '../content';
import { Diagram } from '../components/Diagram';
import {
  BookmarkButton,
  Breadcrumbs,
  Callout,
  CodeBlock,
  CommandItem,
  CompleteToggle,
  Deeper,
  GlossaryTerms,
  LayerChip,
  NotesBox,
  PrevNext,
  Prose,
  RatingInput,
  ResourceLinks,
  StackRail,
  usePage,
} from '../components/ui';
import { useAppState } from '../lib/store';
import { ratingLabels } from '../lib/progress';
import { NotFound } from './NotFound';

export function TopicIndex() {
  usePage('Topic encyclopedia');
  const [layer, setLayer] = useState<LayerId | ''>('');
  const [diff, setDiff] = useState<Difficulty | ''>('');
  const [q, setQ] = useState('');
  const ratings = useAppState((s) => s.ratings);
  const list = useMemo(
    () =>
      topics.filter(
        (t) =>
          (!layer || t.layer === layer) &&
          (!diff || t.difficulty === diff) &&
          (!q || `${t.title} ${t.definition}`.toLowerCase().includes(q.toLowerCase())),
      ),
    [layer, diff, q],
  );
  return (
    <div className="page-wide">
      <div className="page">
        <h1>Topic encyclopedia</h1>
        <p className="lede">26 reference pages. Each gives a definition, why it exists, where it fits, how it interacts with its neighbours, a practical example, diagnostic commands, a common misconception and references.</p>
      </div>
      <div className="toolbar" role="search" aria-label="Filter topics">
        <div className="field grow"><label htmlFor="tq">Filter by text</label><input id="tq" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. SONAME, cgroups, polkit" /></div>
        <div className="field"><label htmlFor="tl">Layer</label>
          <select id="tl" value={layer} onChange={(e) => setLayer(e.target.value as LayerId | '')}>
            <option value="">All layers</option>
            {layers.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </div>
        <div className="field"><label htmlFor="td">Difficulty</label>
          <select id="td" value={diff} onChange={(e) => setDiff(e.target.value as Difficulty | '')}>
            <option value="">Any</option><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option>
          </select>
        </div>
      </div>
      <p className="small muted" aria-live="polite">{list.length} topic{list.length === 1 ? '' : 's'}</p>
      <ol className="list-plain rows">
        {list.map((t) => (
          <li key={t.id}>
            <Link to={`/topics/${t.id}`} className="row-link">
              <span className="row-title">{t.number}. {t.title}</span>
              <span className="row-meta">{t.definition.split('. ')[0]}.</span>
              <span className="chip-row" style={{ marginTop: '0.2rem' }}>
                <span className="chip"><span className="layer-dot" style={{ ['--layer' as string]: `var(--layer-${t.layer})` }} aria-hidden="true" />{layers.find((l) => l.id === t.layer)?.name}</span>
                <span className="chip">{t.difficulty}</span>
                <span className="chip">Week {t.weeks.join(', ')}</span>
                {ratings[`topic:${t.id}`] !== undefined && <span className="chip">Self-rating: {ratings[`topic:${t.id}`]} · {ratingLabels[ratings[`topic:${t.id}`]]}</span>}
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function TopicPage() {
  const { id } = useParams();
  const t = id ? topicById.get(id) : undefined;
  usePage(t ? t.title : 'Topic not found');
  if (!t) return <NotFound />;
  const idx = topics.indexOf(t);
  const prev = topics[idx - 1];
  const next = topics[idx + 1];
  return (
    <div className="with-rail">
      <article>
        <Breadcrumbs items={[{ label: 'Encyclopedia', to: '/topics' }, { label: `Topic ${t.number}` }]} />
        <header className="page-head">
          <div className="chip-row"><LayerChip layer={t.layer} /><span className="chip">{t.difficulty}</span>{t.weeks.map((w) => <Link key={w} className="chip" to={`/weeks/${w}`}>Week {w}</Link>)}</div>
          <h1>{t.title}</h1>
          <div className="btn-row"><BookmarkButton href={`#/topics/${t.id}`} title={t.title} /></div>
        </header>

        <section aria-labelledby="def"><h2 id="def">Definition</h2><p className="lede" style={{ fontSize: 'var(--fs-md)' }}>{t.definition}</p></section>
        <section aria-labelledby="why"><h2 id="why">Why it exists</h2><p>{t.why}</p></section>
        <section aria-labelledby="where"><h2 id="where">Where it fits in the stack</h2><p>{t.whereItFits}</p></section>
        <section aria-labelledby="inter">
          <h2 id="inter">How it interacts with neighbouring components</h2>
          <dl className="kv">{t.interactions.map((i) => <Fragment key={i.with}><dt><strong>{i.with}</strong></dt><dd>{i.how}</dd></Fragment>)}</dl>
        </section>
        <section aria-labelledby="explain">
          <h2 id="explain">Explanation</h2>
          <Prose text={t.explanation} />
          {t.deeper && <Deeper><Prose text={t.deeper} /></Deeper>}
          {t.diagramId && <Diagram id={t.diagramId} compact />}
        </section>
        <section aria-labelledby="ex">
          <h2 id="ex">Practical example</h2>
          <p>{t.example}</p>
          {t.exampleCode && <CodeBlock code={t.exampleCode} lang={t.id === 'meson-ninja' ? 'meson' : 'bash'} />}
        </section>
        <section aria-labelledby="diag">
          <h2 id="diag">Diagnostic commands</h2>
          {t.diagnostics.map((d) => { const c = commandById.get(d); return c ? <CommandItem key={d} c={c} /> : null; })}
        </section>
        <section aria-labelledby="myth">
          <h2 id="myth">Common misconception</h2>
          <Callout kind="warn" title={`Myth: ${t.misconception.myth}`}><p><strong>Reality:</strong> {t.misconception.reality}</p></Callout>
          {t.distroNotes && <Callout kind="info" title="Differences across distributions and releases"><p>{t.distroNotes}</p></Callout>}
        </section>
        <section aria-labelledby="vocab"><h2 id="vocab">Vocabulary</h2><GlossaryTerms ids={t.glossary} /></section>
        <section aria-labelledby="refs"><h2 id="refs">References</h2><ResourceLinks ids={t.resources} /></section>
        <section aria-labelledby="self">
          <h2 id="self">Your progress</h2>
          <RatingInput id={`topic:${t.id}`} />
          <NotesBox id={`topic:${t.id}`} />
          <div className="panel"><CompleteToggle id={`topic:${t.id}`} label="I have studied this topic" /></div>
        </section>
        <PrevNext prev={prev && { to: `/topics/${prev.id}`, label: prev.title }} next={next && { to: `/topics/${next.id}`, label: next.title }} />
      </article>
      <aside className="rail" aria-label="Topic tools">
        <StackRail layer={t.layer} />
        <div>
          <p className="panel-title">Related topics</p>
          <ul className="list-plain small" style={{ display: 'grid', gap: '0.25rem' }}>
            {t.related.map((r) => <li key={r}><Link to={`/topics/${r}`}>{topicById.get(r)?.title}</Link></li>)}
          </ul>
        </div>
        <div>
          <p className="panel-title">Taught in</p>
          <ul className="list-plain small">{t.weeks.map((w) => <li key={w}><Link to={`/weeks/${w}`}>Week {w}: {weekByNumber.get(w)?.title}</Link></li>)}</ul>
        </div>
      </aside>
    </div>
  );
}
