import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { resources, topicById, topics, verificationFor, verifiedResourceCount, type Difficulty, type ResourceCategory, type ResourceFormat } from '../content';
import { Callout, usePage } from '../components/ui';

const categories: { id: ResourceCategory; label: string }[] = [
  { id: 'official', label: 'Official specifications and manuals' },
  { id: 'fedora', label: 'Fedora-specific documentation' },
  { id: 'books', label: 'Books and free textbooks' },
  { id: 'tutorials', label: 'Tutorials and explainers' },
  { id: 'videos', label: 'Videos and conference talks' },
  { id: 'blogs', label: 'Blogs, posts and visual zines' },
  { id: 'source', label: 'Source repositories and example projects' },
];

export function Resources() {
  usePage('Resource library');
  const [params] = useSearchParams();
  const focus = params.get('r');
  const [q, setQ] = useState('');
  const [topic, setTopic] = useState('');
  const [format, setFormat] = useState<ResourceFormat | ''>('');
  const [diff, setDiff] = useState<Difficulty | ''>('');
  const formats = [...new Set(resources.map((r) => r.format))].sort();
  const list = useMemo(() => {
    const n = q.toLowerCase();
    return resources.filter((r) => (!topic || r.tags.includes(topic)) && (!format || r.format === format) && (!diff || r.difficulty === diff) && (!n || `${r.title} ${r.publisher} ${r.summary}`.toLowerCase().includes(n)));
  }, [q, topic, format, diff]);
  useEffect(() => {
    if (focus) document.getElementById(`r-${focus}`)?.scrollIntoView({ block: 'center' });
  }, [focus]);
  return (
    <div className="page">
      <h1>Resource library</h1>
      <p className="lede">{resources.length} external resources, starting from the guide’s list and expanded with primary sources. {verifiedResourceCount} links were opened and matched to the expected page; the date on each entry is when that happened.</p>
      <Callout kind="info" title="How links were verified">
        <p>Each URL was fetched with redirects followed and its page title compared with the expected resource; YouTube videos were checked through YouTube’s oEmbed endpoint, and sites that block automated clients were opened in a browser. Cost is shown only when the publisher’s page makes it clear. See <code>docs/resource-verification-log.md</code> in the repository.</p>
      </Callout>
      <div className="toolbar" role="search" aria-label="Filter resources">
        <div className="field grow"><label htmlFor="rq">Search</label><input id="rq" type="search" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div className="field"><label htmlFor="rt">Topic</label><select id="rt" value={topic} onChange={(e) => setTopic(e.target.value)}><option value="">All topics</option>{topics.map((t) => <option key={t.id} value={t.id}>{t.title.split(/[,:]/)[0]}</option>)}</select></div>
        <div className="field"><label htmlFor="rf">Format</label><select id="rf" value={format} onChange={(e) => setFormat(e.target.value as ResourceFormat | '')}><option value="">Any</option>{formats.map((f) => <option key={f} value={f}>{f}</option>)}</select></div>
        <div className="field"><label htmlFor="rd">Difficulty</label><select id="rd" value={diff} onChange={(e) => setDiff(e.target.value as Difficulty | '')}><option value="">Any</option><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></select></div>
      </div>
      <p className="small muted" aria-live="polite">{list.length} resource{list.length === 1 ? '' : 's'}</p>
      {categories.filter((c) => list.some((r) => r.category === c.id)).map((c) => (
        <section key={c.id} aria-labelledby={`cat-${c.id}`}>
          <h2 id={`cat-${c.id}`}>{c.label}</h2>
          <ul className="list-plain rows">
            {list.filter((r) => r.category === c.id).map((r) => {
              const v = verificationFor(r);
              return (
                <li key={r.id} id={`r-${r.id}`} style={{ padding: '0.8rem 0', scrollMarginTop: '5rem', background: focus === r.id ? 'var(--accent-soft)' : undefined }}>
                  <a href={r.url} target="_blank" rel="noopener noreferrer" style={{ fontWeight: 750 }}>{r.title}<span className="visually-hidden"> (opens in a new tab)</span></a>
                  <div className="small muted">{r.publisher}</div>
                  <p style={{ margin: '0.3rem 0' }}>{r.summary}</p>
                  {r.video && <p className="small" style={{ margin: '0.3rem 0' }}>Speaker: {r.video.speaker} · Event: {r.video.event} · {r.video.date}. {r.video.staleNote}</p>}
                  <div className="chip-row">
                    <span className="chip">{r.format}</span>
                    <span className="chip">{r.difficulty}</span>
                    {r.cost !== 'unknown' && <span className="chip">{r.cost}</span>}
                    {r.fromGuide && <span className="chip">from the guide</span>}
                    {r.tags.slice(0, 4).map((t) => <Link key={t} className="chip" to={`/topics/${t}`}>{topicById.get(t)?.title.split(/[,:]/)[0] ?? t}</Link>)}
                    <span className={`xsmall ${v?.ok ? 'verdict-best' : 'verdict-premature'}`}>{v?.ok ? `Verified ${v.checked}` : 'Unverified link'}</span>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      <h2>Suggested reading order</h2>
      <ol>
        <li><strong>Start:</strong> OSTEP chapters on processes, address spaces, concurrency and persistence.</li>
        <li><strong>Systems programming:</strong> TLPI chapters on file I/O, processes, memory mappings, signals, sockets and IPC; man7 as the API reference.</li>
        <li><strong>Kernel depth:</strong> kernel documentation when a concept needs implementation detail.</li>
        <li><strong>Desktop integration:</strong> Wayland protocol introduction, Hyprland Wiki, systemd manuals, D-Bus specification, polkit docs.</li>
        <li><strong>Security:</strong> PAM administrator guide, SELinux guides, custom-policy tutorial.</li>
        <li><strong>Build and package:</strong> Meson quick guide, Ninja manual, GCC/libstdc++ status, Fedora packaging tutorial, RPM spec reference, Mock and DNF5 docs.</li>
        <li><strong>Operational depth:</strong> Julia Evans first, then Brendan Gregg, then selected Linux Plumbers talks.</li>
        <li><strong>Advanced optional:</strong> Linux From Scratch and the kernel development HOWTO.</li>
      </ol>
      <p className="small muted">Prefer official documentation for normative behaviour; treat posts and videos as explanation. Re-check older talks for version-specific advice.</p>
    </div>
  );
}
