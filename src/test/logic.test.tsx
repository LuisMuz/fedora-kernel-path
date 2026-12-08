import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { emptyState, sanitize, SCHEMA_VERSION } from '../lib/store';
import { addDays, flashcards, nextCardState, dueCards } from '../lib/progress';
import { search } from '../lib/search';
import { highlight } from '../components/highlight';
import { Diagram } from '../components/Diagram';
import { CodeBlock, Prose } from '../components/ui';

describe('import validation (sanitize)', () => {
  it('rejects non-exports', () => {
    expect(sanitize(null)).toBeNull();
    expect(sanitize([])).toBeNull();
    expect(sanitize({ foo: 1 })).toBeNull();
    expect(sanitize({ version: SCHEMA_VERSION + 1 })).toBeNull();
  });

  it('round-trips a valid state', () => {
    const s = emptyState();
    s.completed['week:1'] = true;
    s.ratings['topic:dbus'] = 2;
    s.notes['week:1'] = 'hello';
    s.bookmarks.push({ href: '#/weeks/1', title: 'Week 1', added: '2026-01-01' });
    expect(sanitize(JSON.parse(JSON.stringify(s)))).toEqual(s);
  });

  it('drops invalid values and dangerous hrefs', () => {
    const out = sanitize({
      version: 1,
      completed: { a: true, b: 'yes' },
      ratings: { x: 7, y: 1 },
      bookmarks: [{ href: 'javascript:alert(1)', title: 'x' }, { href: '#/labs', title: 'Labs' }],
      settings: { theme: 'purple' },
    })!;
    expect(out.completed).toEqual({ a: true });
    expect(out.ratings).toEqual({ y: 1 });
    expect(out.bookmarks.map((b) => b.href)).toEqual(['#/labs']);
    expect(out.settings.theme).toBe('system');
  });
});

describe('spaced repetition', () => {
  it('advances boxes on success and resets on failure', () => {
    const a = nextCardState(undefined, true, '2026-01-01');
    expect(a).toEqual({ box: 1, due: '2026-01-02' });
    const b = nextCardState(a, true, '2026-01-02');
    expect(b).toEqual({ box: 2, due: '2026-01-05' });
    expect(nextCardState(b, false, '2026-01-05')).toEqual({ box: 0, due: '2026-01-05' });
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('generates cards from the glossary and filters due ones', () => {
    expect(flashcards.length).toBeGreaterThan(100);
    const s = emptyState();
    const all = dueCards(s, '2026-01-01');
    expect(all.length).toBe(flashcards.length);
    s.cards[flashcards[0].id] = { box: 2, due: '2026-02-01' };
    expect(dueCards(s, '2026-01-01').length).toBe(flashcards.length - 1);
  });
});

describe('search', () => {
  it('finds content across types', () => {
    const r = search('SCM_RIGHTS');
    expect(r.length).toBeGreaterThan(2);
    expect(new Set(r.map((d) => d.type)).size).toBeGreaterThan(1);
    expect(search('BuildRequires').some((d) => d.type === 'glossary')).toBe(true);
    expect(search('')).toEqual([]);
  });
});

describe('highlighter', () => {
  it('marks placeholders, comments and flags', () => {
    const { container } = render(<pre>{highlight('pmap -x <PID> # comment', 'bash')}</pre>);
    expect(container.querySelector('.tok-placeholder')?.textContent).toBe('<PID>');
    expect(container.querySelector('.tok-comment')?.textContent).toBe('# comment');
    expect(container.querySelector('.tok-flag')?.textContent).toBe('-x');
    expect(container.textContent).toBe('pmap -x <PID> # comment');
  });
});

describe('components', () => {
  it('Diagram supports step-through and keyboard navigation', () => {
    render(<MemoryRouter><Diagram id="boot" /></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    const first = screen.getByRole('button', { name: /UEFI firmware/ });
    expect(first).toHaveAttribute('aria-pressed', 'true');
    fireEvent.keyDown(first, { key: 'ArrowDown' });
    expect(screen.getByRole('button', { name: /shim → GRUB/ })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.keyDown(screen.getByRole('button', { name: /shim → GRUB/ }), { key: 'End' });
    expect(screen.getByRole('button', { name: /User manager \+ desktop/ })).toHaveAttribute('aria-pressed', 'true');
  });

  it('CodeBlock copies the exact code', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    render(<CodeBlock code="uname -r" risk="read-only" />);
    fireEvent.click(screen.getByRole('button', { name: /Copy/ }));
    expect(writeText).toHaveBeenCalledWith('uname -r');
    expect(await screen.findByText('Copied', { selector: 'button *, button' })).toBeTruthy();
  });

  it('Prose renders internal links and ignores unsafe ones', () => {
    render(<MemoryRouter><Prose text={'See [ELF](#/topics/elf-linking) and [bad](javascript:alert(1)) with `code`.'} /></MemoryRouter>);
    expect(screen.getByRole('link', { name: 'ELF' })).toHaveAttribute('href', '/topics/elf-linking');
    expect(screen.queryByRole('link', { name: 'bad' })).toBeNull();
    expect(screen.getByText('code').tagName).toBe('CODE');
  });
});
