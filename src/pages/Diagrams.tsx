import { Link, useParams } from 'react-router-dom';
import { diagramById, diagrams, topicById } from '../content';
import { Diagram } from '../components/Diagram';
import { BookmarkButton, Breadcrumbs, PrevNext, usePage } from '../components/ui';
import { NotFound } from './NotFound';

export function DiagramIndex() {
  usePage('Interactive diagrams');
  return (
    <div className="page">
      <h1>Interactive diagrams</h1>
      <p className="lede">Twelve diagrams that show how components hand work to each other. Step through them, select any stage for detail, and open the text description for a prose version.</p>
      <ol className="list-plain rows">
        {diagrams.map((d, i) => (
          <li key={d.id}>
            <Link to={`/diagrams/${d.id}`} className="row-link">
              <span className="row-title">{i + 1}. {d.title}</span>
              <span className="row-meta">{d.summary}</span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function DiagramPage() {
  const { id } = useParams();
  const d = id ? diagramById.get(id) : undefined;
  usePage(d ? `Diagram: ${d.title}` : 'Diagram not found');
  if (!d) return <NotFound />;
  const i = diagrams.indexOf(d);
  return (
    <div className="page-wide" style={{ maxWidth: '60rem' }}>
      <Breadcrumbs items={[{ label: 'Diagrams', to: '/diagrams' }, { label: d.title }]} />
      <h1>{d.title}</h1>
      <p className="lede">{d.summary}</p>
      <div className="btn-row"><BookmarkButton href={`#/diagrams/${d.id}`} title={`Diagram: ${d.title}`} /></div>
      <Diagram id={d.id} />
      <h2>In words</h2>
      <p>{d.textAlternative}</p>
      <p className="small">Topics: {d.topics.map((t, k) => <span key={t}>{k > 0 && ' · '}<Link to={`/topics/${t}`}>{topicById.get(t)?.title}</Link></span>)}</p>
      <PrevNext
        prev={diagrams[i - 1] && { to: `/diagrams/${diagrams[i - 1].id}`, label: diagrams[i - 1].title }}
        next={diagrams[i + 1] && { to: `/diagrams/${diagrams[i + 1].id}`, label: diagrams[i + 1].title }}
      />
    </div>
  );
}
