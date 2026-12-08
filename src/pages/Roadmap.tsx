import { Link } from 'react-router-dom';
import { parts, weeks, topicById } from '../content';
import { LayerChip, ProgressBar, StatusLabel, usePage } from '../components/ui';
import { useAppState } from '../lib/store';
import { overallProgress, weekProgress } from '../lib/progress';

export function Roadmap() {
  usePage('16-week roadmap');
  const s = useAppState((st) => st);
  const prog = overallProgress(s);
  return (
    <div className="page-wide">
      <div className="page" style={{ marginBottom: '1.5rem' }}>
        <h1>16-week roadmap</h1>
        <p className="lede">Four parts, sixteen weeks, roughly 100–125 hours. Follow the sequence or browse freely — each week lists its prerequisites.</p>
        <p className="small muted">Treat the schedule as a guide, not a deadline. Kernel memory, SELinux, ABI compatibility and RPM packaging often take longer.</p>
        <ProgressBar value={prog.weeksComplete} max={prog.weeksTotal} label="Weeks complete" />
        <p className="small muted" style={{ marginTop: '0.3rem' }}>{prog.weeksComplete} of {prog.weeksTotal} weeks complete · {prog.labsDone} of {prog.labsTotal} labs done</p>
      </div>
      {[1, 2, 3, 4].map((p) => (
        <section key={p} aria-labelledby={`part-${p}`}>
          <h2 id={`part-${p}`}>Part {p}: {parts[p]}</h2>
          <ol className="list-plain rows">
            {weeks.filter((w) => w.part === p).map((w) => {
              const wp = weekProgress(s, w);
              const state = wp.complete ? 'done' : wp.done > 0 ? 'progress' : 'todo';
              return (
                <li key={w.week} style={{ padding: '1rem 0' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '3.2rem minmax(0,1fr)', gap: '1rem' }}>
                    <span className="week-num" style={{ ['--layer' as string]: `var(--layer-${w.layer})` }} aria-hidden="true">{String(w.week).padStart(2, '0')}</span>
                    <div>
                      <h3 style={{ margin: '0 0 0.2rem' }}><Link to={`/weeks/${w.week}`}>Week {w.week}: {w.title}</Link></h3>
                      <p style={{ marginBottom: '0.4rem' }}>{w.summary}</p>
                      <div className="chip-row">
                        <LayerChip layer={w.layer} />
                        <span className="chip">{w.hours}</span>
                        <span className="chip">{w.difficulty}</span>
                        <StatusLabel state={state} />
                        <span className="xsmall muted">{wp.done}/{wp.total} checklist items and labs</span>
                      </div>
                      <p className="small muted" style={{ margin: '0.4rem 0 0' }}>
                        Topics: {w.topics.map((t, i) => <span key={t}>{i > 0 && ' · '}<Link to={`/topics/${t}`}>{topicById.get(t)?.title.split(/[,:]/)[0]}</Link></span>)}
                      </p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
