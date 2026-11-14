import {
  capstone,
  cases,
  commandById,
  commands,
  comparisonById,
  diagramById,
  diagrams,
  glossary,
  glossaryById,
  interview,
  labById,
  labs,
  quiz,
  resourceById,
  resources,
  topicById,
  topics,
  verificationFor,
  weeks,
} from '../content';
import { operations, envFields } from '../content/tools';

describe('curriculum completeness', () => {
  it('has all 16 weeks in order', () => {
    expect(weeks.map((w) => w.week)).toEqual(Array.from({ length: 16 }, (_, i) => i + 1));
  });

  it('every week has every required section', () => {
    for (const w of weeks) {
      expect(w.objectives.length, `week ${w.week} objectives`).toBeGreaterThan(2);
      expect(w.prerequisites.length).toBeGreaterThan(0);
      expect(w.concepts.length).toBeGreaterThan(1);
      expect(w.vocabulary.length).toBeGreaterThan(2);
      expect(w.mentalModel.length).toBeGreaterThan(20);
      expect(w.labs.length).toBeGreaterThan(0);
      expect(w.expected.length).toBeGreaterThan(0);
      expect(w.mistakes.length).toBeGreaterThan(0);
      expect(w.checkpoint.length).toBeGreaterThan(1);
      expect(w.resources.length).toBeGreaterThan(1);
      expect(w.checklist.length).toBeGreaterThan(1);
      expect(w.estimatedMinutes).toBeGreaterThan(0);
    }
  });

  it('has the 26 required encyclopedia topics with all fields', () => {
    expect(topics).toHaveLength(26);
    expect(topics.map((t) => t.number)).toEqual(Array.from({ length: 26 }, (_, i) => i + 1));
    for (const t of topics) {
      expect(t.definition && t.why && t.whereItFits && t.example).toBeTruthy();
      expect(t.interactions.length).toBeGreaterThan(1);
      expect(t.diagnostics.length).toBeGreaterThan(0);
      expect(t.misconception.myth && t.misconception.reality).toBeTruthy();
      expect(t.resources.length).toBeGreaterThan(0);
    }
  });

  it('includes every lab required by the brief', () => {
    const required = ['strace-shell', 'elf-inspect', 'session-map', 'dbus-introspect', 'fd-passing', 'usb-udev', 'user-service', 'selinux-denial', 'meson-build', 'rpm-srpm', 'mock-rebuild', 'local-repo', 'rootless-container', 'perf-profile'];
    for (const id of required) expect(labById.has(id), id).toBe(true);
    for (const l of labs) {
      expect(l.steps.length).toBeGreaterThan(0);
      expect(l.cleanup.length).toBeGreaterThan(0);
      expect(l.reflection.length).toBeGreaterThan(0);
      expect(l.testedOn).toMatch(/Fedora 44/);
      for (const s of l.steps) expect(s.observe.length).toBeGreaterThan(5);
    }
  });

  it('marks VM-only labs consistently', () => {
    for (const id of ['selinux-denial', 'usb-udev', 'local-repo', 'rpm-srpm']) expect(labById.get(id)!.vmRequired).toBe(true);
    expect(labById.get('selinux-denial')!.risk).toBe('high-risk');
  });

  it('has 12 diagrams and 12 cases with branching decisions', () => {
    expect(diagrams).toHaveLength(12);
    expect(cases).toHaveLength(12);
    for (const c of cases) {
      expect(c.stages.length).toBeGreaterThan(0);
      expect(c.otherCauses.length).toBeGreaterThan(1);
      for (const st of c.stages) {
        expect(st.options.some((o) => o.verdict === 'best')).toBe(true);
        expect(st.options.length).toBeGreaterThan(1);
      }
    }
    for (const d of diagrams) {
      expect(d.textAlternative.length).toBeGreaterThan(50);
      const ids = d.lanes.flatMap((l) => l.nodes.map((n) => n.id));
      expect(new Set(ids).size).toBe(ids.length);
      for (const s of d.sequence ?? []) expect(ids).toContain(s);
    }
  });

  it('covers every interview area and difficulty', () => {
    for (const area of ['kernel', 'runtimes', 'integration', 'security', 'packaging', 'containers']) expect(interview.some((q) => q.area === area)).toBe(true);
    for (const lvl of ['beginner', 'intermediate', 'advanced']) expect(interview.some((q) => q.level === lvl)).toBe(true);
    for (const kind of ['short', 'diagram', 'scenario', 'trade-off']) expect(interview.some((q) => q.kind === kind)).toBe(true);
  });

  it('has all 12 capstone stages', () => {
    expect(capstone.capstoneStages).toHaveLength(12);
  });
});

describe('referential integrity', () => {
  it('weeks reference existing content', () => {
    for (const w of weeks) {
      for (const t of w.topics) expect(topicById.has(t), `week ${w.week} topic ${t}`).toBe(true);
      for (const g of w.vocabulary) expect(glossaryById.has(g), `week ${w.week} glossary ${g}`).toBe(true);
      for (const c of w.commands) expect(commandById.has(c.command), `week ${w.week} command ${c.command}`).toBe(true);
      for (const l of w.labs) expect(labById.has(l), `week ${w.week} lab ${l}`).toBe(true);
      for (const r of w.resources) expect(resourceById.has(r), `week ${w.week} resource ${r}`).toBe(true);
      for (const c of w.comparisons ?? []) expect(comparisonById.has(c), c).toBe(true);
      if (w.diagramId) expect(diagramById.has(w.diagramId)).toBe(true);
    }
  });

  it('topics reference existing content', () => {
    for (const t of topics) {
      for (const g of t.glossary) expect(glossaryById.has(g), `${t.id} glossary ${g}`).toBe(true);
      for (const c of t.diagnostics) expect(commandById.has(c), `${t.id} command ${c}`).toBe(true);
      for (const r of t.resources) expect(resourceById.has(r), `${t.id} resource ${r}`).toBe(true);
      for (const r of t.related) expect(topicById.has(r), `${t.id} related ${r}`).toBe(true);
      if (t.diagramId) expect(diagramById.has(t.diagramId)).toBe(true);
    }
  });

  it('glossary, labs, cases, quiz, interview and tools reference existing items', () => {
    for (const g of glossary) {
      for (const r of g.related) expect(glossaryById.has(r), `${g.id} → ${r}`).toBe(true);
      if (g.topic) expect(topicById.has(g.topic), `${g.id} topic`).toBe(true);
    }
    for (const l of labs) for (const t of l.topics) expect(topicById.has(t)).toBe(true);
    for (const c of cases) for (const t of c.topics) expect(topicById.has(t)).toBe(true);
    for (const q of quiz) {
      expect(q.correct).toBeLessThan(q.choices.length);
      if (q.topic) expect(topicById.has(q.topic)).toBe(true);
    }
    for (const q of interview) {
      if (q.topic) expect(topicById.has(q.topic), q.id).toBe(true);
      if (q.diagramId) expect(diagramById.has(q.diagramId)).toBe(true);
    }
    for (const o of operations) for (const t of o.topics) expect(topicById.has(t)).toBe(true);
    for (const s of capstone.capstoneStages) for (const c of s.commands ?? []) expect(commandById.has(c), c).toBe(true);
    expect(envFields.length).toBeGreaterThan(5);
  });

  it('ids are unique', () => {
    const uniq = (xs: string[]) => expect(new Set(xs).size).toBe(xs.length);
    uniq(glossary.map((g) => g.id));
    uniq(commands.map((c) => c.id));
    uniq(resources.map((r) => r.id));
    uniq(labs.map((l) => l.id));
    uniq(interview.map((q) => q.id));
    uniq(quiz.map((q) => q.id));
  });
});

describe('resource library', () => {
  it('every resource has a verification record and an https URL', () => {
    for (const r of resources) {
      expect(r.url).toMatch(/^https:\/\//);
      expect(verificationFor(r), r.id).toBeDefined();
    }
  });

  it('contains every resource the brief requires', () => {
    for (const id of ['ostep', 'tlpi', 'man-pages', 'kernel-docs', 'systemd-man', 'dbus-spec', 'polkit-manual', 'wayland-protocol', 'hyprland-wiki', 'udev-man', 'libfprint-manual', 'linux-pam-sag', 'rhel-selinux-custom', 'gcc-cxx-status', 'libstdcxx-docs', 'elf-gabi', 'man-ldso', 'meson-docs', 'ninja-manual', 'fedora-rpm-tutorial', 'fedora-pkg-guidelines', 'rpm-spec', 'mock-docs', 'dnf5-docs', 'oci-runtime-spec', 'podman-docs', 'wizard-debugging', 'gregg-linuxperf', 'lpc-blog', 'lfs'])
      expect(resourceById.has(id), id).toBe(true);
  });

  it('most resources verified', () => {
    const ok = resources.filter((r) => verificationFor(r)?.ok).length;
    expect(ok / resources.length).toBeGreaterThan(0.95);
  });
});

describe('commands', () => {
  it('state-changing and high-risk commands say how to undo or need root', () => {
    for (const c of commands.filter((x) => x.risk === 'state-changing' || x.risk === 'high-risk')) {
      expect(c.rollback || c.explain, c.id).toBeTruthy();
    }
  });
  it('no command pipes remote content into a shell or disables SELinux', () => {
    const all = [...commands.map((c) => c.cmd), ...labs.flatMap((l) => l.steps.flatMap((s) => (s.commands ?? []).map((c) => c.code)))];
    for (const c of all) {
      expect(c).not.toMatch(/curl[^|]*\|\s*(sudo\s+)?(ba)?sh/);
      expect(c).not.toMatch(/setenforce\s+0|SELINUX=disabled/);
      expect(c).not.toMatch(/chmod\s+-R\s+777/);
      expect(c).not.toMatch(/rm\s+-rf\s+\/(\s|$)/);
    }
  });
});
