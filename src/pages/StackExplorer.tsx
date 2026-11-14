import { Link, useSearchParams } from 'react-router-dom';
import { layerById, type LayerId } from '../content';
import { Strata } from '../components/Strata';
import { ComparisonTable, usePage } from '../components/ui';

export function StackExplorer() {
  usePage('Linux stack explorer');
  const [params] = useSearchParams();
  const layer = params.get('layer') as LayerId | null;
  const valid = layer && layerById.has(layer) ? layer : null;
  return (
    <div className="page-wide" style={{ maxWidth: '62rem' }}>
      <h1>Linux stack explorer</h1>
      <p className="lede">Seven layers, from the CPU to the operations tools you run on top. Open a layer to see what it is responsible for, which interfaces it exposes upwards, which commands inspect it and what it depends on.</p>
      <p className="small muted">The layers are a teaching model. Real boundaries blur: SELinux policy is written in userspace but enforced in the kernel; containers are “operations” but entirely made of kernel features.</p>
      <Strata key={valid ?? 'none'} initial={valid} detailed />
      <h2>Commonly confused: kernel vs distribution</h2>
      <ComparisonTable id="kernel-vs-distro" />
      <p className="small">Next: follow one operation through the layers with the <Link to="/tools/who-owns">“Who owns this?” explorer</Link>.</p>
    </div>
  );
}
