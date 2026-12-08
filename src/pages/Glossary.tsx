import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { glossary, glossaryById, layerById, layers, resourceById, topicById, type LayerId } from '../content';
import { usePage } from '../components/ui';

export function Glossary() {
  usePage('Glossary');
  const [params] = useSearchParams();
  const focus = params.get('term');
  const [q, setQ] = useState('');
  const [layer, setLayer] = useState<LayerId | ''>('');
  const list = useMemo(() => {
    const needle = q.toLowerCase();
    return [...glossary]
      .filter((g) => (!layer || g.layer === layer) && (!needle || `${g.term} ${(g.aliases ?? []).join(' ')} ${g.definition}`.toLowerCase().includes(needle)))
      .sort((a, b) => a.term.localeCompare(b.term, 'en', { sensitivity: 'base' }));
  }, [q, layer]);

  useEffect(() => {
    if (focus) document.getElementById(`g-${focus}`)?.scrollIntoView({ block: 'center' });
  }, [focus]);

  return (
    <div className="page">
      <h1>Glossary</h1>
      <p className="lede">{glossary.length} terms with aliases, the layer they belong to, related concepts and references. The same entries power the flashcards and search.</p>
      <div className="toolbar" role="search" aria-label="Filter glossary">
        <div className="field grow"><label htmlFor="gq">Find a term or alias</label><input id="gq" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. ld.so, EVR, AVC" /></div>
        <div className="field"><label htmlFor="gl">Layer</label>
          <select id="gl" value={layer} onChange={(e) => setLayer(e.target.value as LayerId | '')}><option value="">All layers</option>{layers.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select>
        </div>
      </div>
      <p className="small muted" aria-live="polite">{list.length} term{list.length === 1 ? '' : 's'}</p>
      <dl className="list-plain rows" style={{ margin: 0 }}>
        {list.map((g) => (
          <div key={g.id} id={`g-${g.id}`} style={{ padding: '0.8rem 0', scrollMarginTop: '5rem', background: focus === g.id ? 'var(--accent-soft)' : undefined, paddingInline: focus === g.id ? '0.6rem' : undefined }}>
            <dt style={{ fontWeight: 750, fontSize: 'var(--fs-lg)' }}>
              {g.term}
              {g.aliases?.length ? <span className="small muted" style={{ fontWeight: 400 }}> — also: {g.aliases.join(', ')}</span> : null}
            </dt>
            <dd style={{ margin: '0.2rem 0 0' }}>
              <span className="chip" style={{ marginBottom: '0.3rem' }}><span className="layer-dot" style={{ ['--layer' as string]: `var(--layer-${g.layer})` }} aria-hidden="true" />{layerById.get(g.layer)?.name}</span>
              <p style={{ margin: '0.3rem 0' }}>{g.definition}</p>
              {g.distinction && <p className="small" style={{ margin: '0.3rem 0' }}><strong>Distinction:</strong> {g.distinction}</p>}
              <p className="small" style={{ margin: 0 }}>
                {g.topic && <>Topic: <Link to={`/topics/${g.topic}`}>{topicById.get(g.topic)?.title.split(/[,:]/)[0]}</Link>. </>}
                {g.related.length > 0 && <>Related: {g.related.filter((r) => glossaryById.has(r)).map((r, i) => <span key={r}>{i > 0 && ', '}<Link to={`/glossary?term=${r}`}>{glossaryById.get(r)!.term}</Link></span>)}. </>}
                {g.refs?.map((r) => resourceById.get(r)).filter(Boolean).map((r) => <a key={r!.id} href={r!.url} target="_blank" rel="noopener noreferrer">{r!.title}</a>)}
                {g.topic && !g.refs && (topicById.get(g.topic)?.resources ?? []).slice(0, 1).map((rid) => { const r = resourceById.get(rid); return r ? <span key={rid}>Reference: <a href={r.url} target="_blank" rel="noopener noreferrer">{r.title}</a></span> : null; })}
              </p>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
