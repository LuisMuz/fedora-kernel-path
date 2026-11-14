import { useRef, useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { diagramById, layerById, topicById } from '../content';
import { Deeper } from './ui';

/**
 * Interactive, keyboard-accessible flow diagram.
 * - Each node is a button; selecting it reveals a description below.
 * - Arrow keys move between nodes in sequence order; Home/End jump to the ends.
 * - "Step through" walks the sequence like a simulator.
 * - The full text alternative is always available in a collapsible section.
 * Layer colour is redundant with the visible layer name on each node.
 */
export function Diagram({ id, compact = false }: { id: string; compact?: boolean }) {
  const d = diagramById.get(id);
  const order = d ? d.sequence ?? d.lanes.flatMap((l) => l.nodes.map((n) => n.id)) : [];
  const [active, setActive] = useState<string | null>(null);
  const refs = useRef(new Map<string, HTMLButtonElement>());
  if (!d) return null;
  const nodes = new Map(d.lanes.flatMap((l) => l.nodes).map((n) => [n.id, n]));
  const idx = active ? order.indexOf(active) : -1;
  const sel = active ? nodes.get(active) : undefined;

  function go(i: number, focus = true) {
    const clamped = Math.max(0, Math.min(order.length - 1, i));
    const next = order[clamped];
    setActive(next);
    if (focus) refs.current.get(next)?.focus();
  }

  function onKey(e: KeyboardEvent<HTMLButtonElement>, nodeId: string) {
    const i = order.indexOf(nodeId);
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault();
      go(i + 1);
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      go(i - 1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      go(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      go(order.length - 1);
    }
  }

  const tabStop = active ?? order[0];
  const headingId = `diagram-${d.id}-title`;

  return (
    <figure className="diagram" aria-labelledby={headingId} style={{ margin: compact ? '1rem 0' : undefined }}>
      <div className="diagram-controls">
        <div>
          <strong id={headingId}>{d.title}</strong>
          <div className="small muted">{d.summary}</div>
        </div>
        <div className="btn-row" role="group" aria-label="Step through the diagram">
          <button type="button" className="btn" onClick={() => go(idx - 1, false)} disabled={idx <= 0}>Previous step</button>
          <button type="button" className="btn btn-primary" onClick={() => go(idx + 1, false)} disabled={idx >= order.length - 1}>
            {idx < 0 ? 'Start' : 'Next step'}
          </button>
          {idx >= 0 && <button type="button" className="btn btn-ghost" onClick={() => setActive(null)}>Reset</button>}
        </div>
      </div>
      <p className="xsmall muted" style={{ margin: '0 0 0.75rem' }}>Select a box, or focus one and use the arrow keys, to read what happens at that stage.</p>
      <div className="diagram-flow">
        {d.lanes.map((lane, li) => (
          <div className="diagram-lane" key={li}>
            <div className="lane-title">{lane.title}</div>
            <div className="lane-nodes">
              {lane.nodes.map((n) => {
                const pos = order.indexOf(n.id);
                return (
                  <button
                    key={n.id}
                    ref={(el) => {
                      if (el) refs.current.set(n.id, el);
                      else refs.current.delete(n.id);
                    }}
                    type="button"
                    className="dnode"
                    aria-pressed={active === n.id}
                    aria-describedby={active === n.id ? `${d.id}-detail` : undefined}
                    tabIndex={tabStop === n.id ? 0 : -1}
                    data-step={idx >= 0 && pos < idx ? 'past' : undefined}
                    style={{ ['--layer' as string]: `var(--layer-${n.layer})` }}
                    onClick={() => setActive(n.id)}
                    onKeyDown={(e) => onKey(e, n.id)}
                  >
                    <span className="dnode-label">{n.label}</span>
                    <span className="dnode-layer">{layerById.get(n.layer)?.short} · step {pos + 1} of {order.length}</span>
                  </button>
                );
              })}
              {sel && lane.nodes.some((n) => n.id === sel.id) && (
                <div className="diagram-detail" id={`${d.id}-detail`} style={{ ['--layer' as string]: `var(--layer-${sel.layer})` }}>
                  <p style={{ marginBottom: '0.4rem' }}><strong>{sel.label}</strong> <span className="muted small">({layerById.get(sel.layer)?.name})</span></p>
                  <p style={{ marginBottom: '0.4rem' }}>{sel.detail}</p>
                  {sel.caveat && <p className="small" style={{ marginBottom: '0.4rem' }}><em>Caveat:</em> {sel.caveat}</p>}
                  {sel.inspect && <p className="small" style={{ marginBottom: 0 }}>Inspect: <code>{sel.inspect}</code></p>}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
      <p className="visually-hidden" aria-live="polite">{sel ? `${sel.label}: ${sel.detail}` : ''}</p>
      {d.caveats && <p className="small" style={{ marginTop: '0.8rem' }}><em>Simplification note:</em> {d.caveats}</p>}
      <Deeper title="Text description of this diagram">
        <p>{d.textAlternative}</p>
        <ol>
          {order.map((nid) => {
            const n = nodes.get(nid)!;
            return <li key={nid}><strong>{n.label}</strong> ({layerById.get(n.layer)?.short}): {n.detail}</li>;
          })}
        </ol>
        {!compact && (
          <p className="small">
            Related topics:{' '}
            {d.topics.map((t, i) => (
              <span key={t}>{i > 0 && ', '}<Link to={`/topics/${t}`}>{topicById.get(t)?.title.split(':')[0] ?? t}</Link></span>
            ))}
          </p>
        )}
      </Deeper>
    </figure>
  );
}
