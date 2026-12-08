import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { commandGroups, commands, TESTED_DATE, TESTED_ON, type CommandGroup, type Risk } from '../content';
import { Callout, CommandItem, usePage } from '../components/ui';

export function Commands() {
  usePage('Command reference');
  const [params] = useSearchParams();
  const focus = params.get('cmd');
  const [q, setQ] = useState('');
  const [group, setGroup] = useState<CommandGroup | ''>('');
  const [risk, setRisk] = useState<Risk | ''>('');
  const list = useMemo(() => {
    const n = q.toLowerCase();
    return commands.filter((c) => (!group || c.group === group) && (!risk || c.risk === risk) && (!n || `${c.cmd} ${c.purpose} ${c.explain ?? ''}`.toLowerCase().includes(n)));
  }, [q, group, risk]);
  useEffect(() => {
    if (focus) document.getElementById(`c-${focus}`)?.scrollIntoView({ block: 'start' });
  }, [focus]);
  return (
    <div className="page">
      <h1>Command reference</h1>
      <p className="lede">{commands.length} commands grouped by subsystem, each with a plain-language purpose, a safe example and a risk label.</p>
      <Callout kind="info" title="Before you run anything">
        <p>Replace placeholders such as <code>&lt;PID&gt;</code>. Commands marked “checked” were run on: {TESTED_ON} ({TESTED_DATE}). Options and defaults can change between Fedora releases — check <code>man</code> on your system. This site never runs commands for you.</p>
      </Callout>
      <div className="toolbar" role="search" aria-label="Filter commands">
        <div className="field grow"><label htmlFor="cq">Search commands</label><input id="cq" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. readelf, journal, namespace" /></div>
        <div className="field"><label htmlFor="cg">Group</label><select id="cg" value={group} onChange={(e) => setGroup(e.target.value as CommandGroup | '')}><option value="">All groups</option>{commandGroups.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}</select></div>
        <div className="field"><label htmlFor="cr">Risk</label><select id="cr" value={risk} onChange={(e) => setRisk(e.target.value as Risk | '')}><option value="">Any</option><option value="read-only">Read-only</option><option value="low-risk">Low risk</option><option value="state-changing">State-changing</option><option value="high-risk">High risk</option></select></div>
      </div>
      <p className="small muted" aria-live="polite">{list.length} command{list.length === 1 ? '' : 's'}</p>
      {commandGroups.filter((g) => list.some((c) => c.group === g.id)).map((g) => (
        <section key={g.id} aria-labelledby={`grp-${g.id}`}>
          <h2 id={`grp-${g.id}`}>{g.label}</h2>
          {list.filter((c) => c.group === g.id).map((c) => <div key={c.id} id={`c-${c.id}`} style={{ scrollMarginTop: '5rem' }}><CommandItem c={c} /></div>)}
        </section>
      ))}
    </div>
  );
}
