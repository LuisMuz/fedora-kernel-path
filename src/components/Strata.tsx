import { useState } from 'react';
import { Link } from 'react-router-dom';
import { layerById, layers, topicById, type LayerId } from '../content';

/** Responsibilities, interfaces, diagnostics and topics of one layer (shared by Strata and the boot-stage track). */
export function LayerDetail({ id, detailed = false, panelId }: { id: LayerId; detailed?: boolean; panelId?: string }) {
  const l = layerById.get(id)!;
  return (
    <div className="stratum-detail" id={panelId} style={{ ['--layer' as string]: `var(--layer-${l.id})` }}>
      <div className={detailed ? 'grid-2' : undefined}>
        <div>
          <p className="panel-title">Responsibilities</p>
          <ul className="small">{l.responsibilities.map((r) => <li key={r}>{r}</li>)}</ul>
        </div>
        <div>
          <p className="panel-title">Interfaces it exposes</p>
          <ul className="small">{l.interfaces.map((r) => <li key={r}>{r}</li>)}</ul>
          <p className="panel-title">Diagnose with</p>
          <p className="small">{l.diagnostics.map((d, i) => <span key={d}>{i > 0 && ' · '}<code>{d}</code></span>)}</p>
        </div>
      </div>
      {detailed && (
        <>
          <p className="small"><strong>Depends on:</strong> {l.dependsOn}</p>
          <p className="small"><strong>Examples:</strong> {l.examples.join('; ')}.</p>
        </>
      )}
      <p className="small" style={{ marginBottom: 0 }}>
        <strong>Topics:</strong>{' '}
        {l.topics.map((t, i) => (
          <span key={t}>{i > 0 && ', '}<Link to={`/topics/${t}`}>{topicById.get(t)?.title.split(/[,:]/)[0] ?? t}</Link></span>
        ))}
      </p>
    </div>
  );
}

/**
 * The Linux stack as strata: operations at the top, hardware at the bottom.
 * Each band is a disclosure button revealing responsibilities, interfaces,
 * diagnostic commands, dependencies and related topics.
 */
export function Strata({ initial, detailed = false }: { initial?: LayerId | null; detailed?: boolean }) {
  const [open, setOpen] = useState<LayerId | null>(initial ?? null);
  const ordered = [...layers].sort((a, b) => b.order - a.order);
  return (
    <div className="strata" role="list" aria-label="Layers of a Linux system, from operations at the top to hardware at the bottom">
      {ordered.map((l) => {
        const expanded = open === l.id;
        const panelId = `stratum-${l.id}`;
        return (
          <div role="listitem" key={l.id} style={{ ['--layer' as string]: `var(--layer-${l.id})` }}>
            <button type="button" className="stratum" aria-expanded={expanded} aria-controls={panelId} onClick={() => setOpen(expanded ? null : l.id)}>
              <span className="stratum-n" aria-hidden="true">{String(l.order).padStart(2, '0')}</span>
              <span>
                <span className="stratum-name">{l.name}</span>
                <span className="stratum-eg">{l.examples[0]}</span>
              </span>
              <span className="stratum-toggle" aria-hidden="true">{expanded ? '[ − ]' : '[ + ]'}</span>
            </button>
            {expanded && <LayerDetail id={l.id} detailed={detailed} panelId={panelId} />}
          </div>
        );
      })}
    </div>
  );
}
