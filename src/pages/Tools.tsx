import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { layerById, topicById } from '../content';
import { dbusScenarios, envFields, operations, seDomains, seFixHints, sePerms, seRules, seTypes } from '../content/tools';
import { Diagram } from '../components/Diagram';
import { Breadcrumbs, Callout, CodeBlock, useCopy, usePage } from '../components/ui';
import { update, useAppState } from '../lib/store';
import { NotFound } from './NotFound';

const tools = [
  { id: 'who-owns', title: '“Who owns this?” explorer', summary: 'Pick an everyday operation and see which component participates at each stage, from application to hardware.' },
  { id: 'selinux', title: 'SELinux decision visualizer', summary: 'Choose a process domain, a target type and a permission; watch a toy type-enforcement decision and the fix it suggests.' },
  { id: 'dbus', title: 'D-Bus message explorer', summary: 'Inspect real D-Bus calls field by field, including polkit checks and file-descriptor passing.' },
  { id: 'boot', title: 'Boot-process simulator', summary: 'Step through firmware, bootloader, kernel, initramfs, root filesystem, PID 1 and the desktop session.' },
  { id: 'elf', title: 'ELF loader walkthrough', summary: 'From execve to main: program headers, interpreter, library resolution, relocation and entry point.' },
  { id: 'rpm', title: 'RPM pipeline graph', summary: 'Source → SRPM → Mock → binary RPM → repository → DNF transaction → installed files.' },
  { id: 'env', title: 'Your version matrix', summary: 'Record the versions on your machine next to the reference system the labs were checked on.' },
];

export function ToolsIndex() {
  usePage('Interactive tools');
  return (
    <div className="page">
      <h1>Interactive tools</h1>
      <p className="lede">Small explorers that make relationships visible. They are teaching models that run entirely in your browser — none of them executes commands on your machine.</p>
      <ul className="list-plain rows">
        {tools.map((t) => (
          <li key={t.id}><Link to={`/tools/${t.id}`} className="row-link"><span className="row-title">{t.title}</span><span className="row-meta">{t.summary}</span></Link></li>
        ))}
      </ul>
      <p className="small">Also interactive: the <Link to="/stack">Linux stack explorer</Link>, the <Link to="/cases">failure-diagnosis simulator</Link>, <Link to="/study/flashcards">glossary flashcards</Link> and the <Link to="/interview/mock">interview answer recorder</Link>. Every command on the site carries a risk label.</p>
    </div>
  );
}

function WhoOwns() {
  const [op, setOp] = useState(operations[0].id);
  const o = operations.find((x) => x.id === op)!;
  return (
    <>
      <div className="field" style={{ maxWidth: '24rem' }}>
        <label htmlFor="op">Operation</label>
        <select id="op" value={op} onChange={(e) => setOp(e.target.value)}>{operations.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</select>
      </div>
      <p className="small muted">Example: <code>{o.intro}</code></p>
      <ol className="list-plain" aria-live="polite">
        {o.stages.map((s, i) => (
          <li key={i} style={{ display: 'grid', gridTemplateColumns: '2rem minmax(0,1fr)', gap: '0.75rem', padding: '0.7rem 0', borderTop: i ? '1px solid var(--line)' : undefined }}>
            <span className="step-num" aria-hidden="true">{i + 1}</span>
            <div style={{ borderLeft: `4px solid var(--layer-${s.layer})`, paddingLeft: '0.75rem' }}>
              <strong>{s.component}</strong> <span className="xsmall muted">· {layerById.get(s.layer)?.name}</span>
              <div>{s.does}</div>
              {s.inspect && <div className="small">Inspect: <code>{s.inspect}</code></div>}
            </div>
          </li>
        ))}
      </ol>
      <p className="small">Read more: {o.topics.map((t, i) => <span key={t}>{i > 0 && ' · '}<Link to={`/topics/${t}`}>{topicById.get(t)?.title.split(/[,:]/)[0]}</Link></span>)}</p>
    </>
  );
}

function SelinuxViz() {
  const [src, setSrc] = useState<string>('httpd_t');
  const [tgt, setTgt] = useState<string>('default_t');
  const [perm, setPerm] = useState<string>('read');
  const [dac, setDac] = useState(true);
  const [bools, setBools] = useState<Record<string, boolean>>({});
  const rule = seRules.find((r) => r.src === src && (r.tgt === tgt || r.tgt === '*') && r.perms.includes(perm));
  const boolBlocked = rule?.boolean && !bools[rule.boolean];
  const allowed = dac && !!rule && !boolBlocked;
  const boolNames = [...new Set(seRules.filter((r) => r.boolean).map((r) => r.boolean!))];
  return (
    <>
      <Callout kind="warn" title="Toy model"><p>This uses seven illustrative rules, not Fedora’s policy. Real decisions also involve attributes, roles, MCS/MLS levels, constraints and thousands of rules. Use <code>sesearch</code> (setools-console) to query the real policy.</p></Callout>
      <div className="grid-2">
        <div className="field"><label htmlFor="sd">Source: process domain</label><select id="sd" value={src} onChange={(e) => setSrc(e.target.value)}>{seDomains.map((d) => <option key={d.id} value={d.id}>{d.label}</option>)}</select></div>
        <div className="field"><label htmlFor="st">Target: file type</label><select id="st" value={tgt} onChange={(e) => setTgt(e.target.value)}>{seTypes.map((d) => <option key={d.id} value={d.id}>{d.label}</option>)}</select></div>
        <div className="field"><label htmlFor="sp">Class and permission</label><select id="sp" value={perm} onChange={(e) => setPerm(e.target.value)}>{sePerms.map((p) => <option key={p} value={p}>file {'{'} {p} {'}'}</option>)}</select></div>
        <fieldset>
          <legend>Other inputs</legend>
          <label className="check"><input type="checkbox" checked={dac} onChange={(e) => setDac(e.target.checked)} /><span>DAC (mode bits/ACL) allows the access</span></label>
          {boolNames.map((b) => (
            <label key={b} className="check"><input type="checkbox" checked={!!bools[b]} onChange={(e) => setBools({ ...bools, [b]: e.target.checked })} /><span>Boolean <code>{b}</code> is on</span></label>
          ))}
        </fieldset>
      </div>
      <ol aria-live="polite">
        <li><strong>DAC check:</strong> {dac ? 'passes.' : <>fails — the kernel returns EACCES <em>before</em> SELinux is consulted, and no AVC is logged.</>}</li>
        {dac && (
          <li>
            <strong>Policy lookup:</strong> <code>allow {src} {tgt}:file {'{'} {perm} {'}'};</code>{' '}
            {rule ? (rule.boolean ? <>exists, guarded by boolean <code>{rule.boolean}</code> ({bools[rule.boolean] ? 'on' : 'off'}).</> : rule.tgt === '*' ? <>— {src} is unconfined, so (in this toy) everything is allowed.</> : 'exists.') : 'no matching rule.'}
          </li>
        )}
        <li><strong>Decision:</strong> <span className={allowed ? 'verdict-best' : 'verdict-unsafe'} style={{ fontWeight: 800 }}>{allowed ? 'Allowed' : 'Denied'}</span></li>
      </ol>
      {dac && !allowed && (
        <>
          <p className="small">Enforcing mode would log something like:</p>
          <CodeBlock lang="text" title="audit log (illustrative)" code={`type=AVC msg=audit(…): avc:  denied  { ${perm} } for  pid=1234 comm="${src.replace('_t', '')}" name="example" dev="…" ino=… scontext=system_u:system_r:${src}:s0 tcontext=system_u:object_r:${tgt}:s0 tclass=file permissive=0`} />
          <Callout kind="info" title="Least-privilege thinking"><p>{seFixHints[tgt] ?? 'Ask whether the label is wrong, whether a boolean applies, and whether the access is expected at all, before writing policy.'}</p></Callout>
        </>
      )}
      <Diagram id="selinux-decision" compact />
    </>
  );
}

function DbusExplorer() {
  const [id, setId] = useState(dbusScenarios[0].id);
  const s = dbusScenarios.find((x) => x.id === id)!;
  return (
    <>
      <div className="field" style={{ maxWidth: '26rem' }}>
        <label htmlFor="dsc">Scenario</label>
        <select id="dsc" value={id} onChange={(e) => setId(e.target.value)}>{dbusScenarios.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</select>
      </div>
      <div className="table-wrap">
        <table>
          <caption className="visually-hidden">Message header fields</caption>
          <tbody>
            <tr><th scope="row">Bus</th><td>{s.bus === 'system' ? 'System bus (/run/dbus/system_bus_socket)' : 'Session bus ($DBUS_SESSION_BUS_ADDRESS)'}</td></tr>
            <tr><th scope="row">Destination (bus name)</th><td><code>{s.destination}</code></td></tr>
            <tr><th scope="row">Object path</th><td><code>{s.path}</code></td></tr>
            <tr><th scope="row">Interface</th><td><code>{s.iface}</code></td></tr>
            <tr><th scope="row">Member</th><td><code>{s.member}</code></td></tr>
            <tr><th scope="row">Signature</th><td><code>{s.signature}</code></td></tr>
            <tr><th scope="row">Arguments</th><td><code>{s.args}</code></td></tr>
            <tr><th scope="row">Reply</th><td>{s.reply}</td></tr>
            {s.polkit && <tr><th scope="row">polkit action</th><td><code>{s.polkit}</code></td></tr>}
          </tbody>
        </table>
      </div>
      <h3>What happens</h3>
      <ol>{s.steps.map((x) => <li key={x}>{x}</li>)}</ol>
      {s.fd && <Callout kind="info" title="File-descriptor passing"><p>{s.fd}</p></Callout>}
      {s.tryIt && <><p className="small">Try a read-only version on your machine:</p><CodeBlock code={s.tryIt} risk={s.id === 'notify' ? 'low-risk' : 'read-only'} /></>}
      <Diagram id="dbus" compact />
    </>
  );
}

function EnvMatrix() {
  const env = useAppState((st) => st.env);
  const { copied, copy } = useCopy();
  const script = envFields.map((f) => `echo "## ${f.label}"; ${f.command}`).join('\n');
  return (
    <>
      <p>The “Reference” column shows what the authors observed on the machine used to check commands (Fedora 44 Workstation, 13 November 2026). Fill in your own values to spot differences before following a lab. Nothing here is guessed from release notes.</p>
      <div className="btn-row" style={{ marginBottom: '0.75rem' }}>
        <button type="button" className="btn" onClick={() => copy(script)}>{copied ? 'Copied all commands' : 'Copy all commands as one script'}</button>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th scope="col">Component</th><th scope="col">Command (read-only)</th><th scope="col">Reference</th><th scope="col">Your value</th></tr></thead>
          <tbody>
            {envFields.map((f) => (
              <tr key={f.id}>
                <th scope="row">{f.label}</th>
                <td><code>{f.command}</code></td>
                <td>{f.reference}</td>
                <td>
                  <label className="visually-hidden" htmlFor={`env-${f.id}`}>Your {f.label}</label>
                  <input id={`env-${f.id}`} type="text" value={env[f.id] ?? ''} onChange={(e) => update((s) => ({ ...s, env: { ...s.env, [f.id]: e.target.value } }))} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="small muted">Saved in this browser only. Include these versions in lab notes and bug reports.</p>
    </>
  );
}

export function ToolPage() {
  const { id } = useParams();
  const t = tools.find((x) => x.id === id);
  usePage(t ? t.title : 'Tool not found');
  if (!t) return <NotFound />;
  return (
    <div className="page-wide" style={{ maxWidth: '60rem' }}>
      <Breadcrumbs items={[{ label: 'Tools', to: '/tools' }, { label: t.title }]} />
      <h1>{t.title}</h1>
      <p className="lede">{t.summary}</p>
      {id === 'who-owns' && <WhoOwns />}
      {id === 'selinux' && <SelinuxViz />}
      {id === 'dbus' && <DbusExplorer />}
      {id === 'boot' && <Diagram id="boot" />}
      {id === 'elf' && (
        <>
          <Diagram id="process-exec" />
          <Diagram id="build-pipeline" />
          <p>Practise it for real in the <Link to="/labs/elf-inspect">ELF inspection lab</Link>.</p>
        </>
      )}
      {id === 'rpm' && (
        <>
          <Diagram id="rpm-lifecycle" />
          <p>Practise it in the <Link to="/labs/rpm-srpm">RPM</Link>, <Link to="/labs/mock-rebuild">Mock</Link> and <Link to="/labs/local-repo">local repository</Link> labs.</p>
        </>
      )}
      {id === 'env' && <EnvMatrix />}
    </div>
  );
}
