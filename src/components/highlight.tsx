import type { ReactNode } from 'react';

/**
 * A deliberately small syntax highlighter (no dependencies): enough to make
 * shell commands, C, spec files, unit files and diffs readable. Placeholders
 * like <PID> are highlighted so learners notice they must be replaced.
 */
type Rule = [RegExp, string];

const PLACEHOLDER: Rule = [/<[A-Z][A-Z0-9_-]*>/y, 'tok-placeholder'];

const rules: Record<string, Rule[]> = {
  bash: [
    PLACEHOLDER,
    [/#[^\n]*/y, 'tok-comment'],
    [/'[^']*'/y, 'tok-string'],
    [/"(?:\\.|[^"\\])*"/y, 'tok-string'],
    [/\$\{[^}]*\}|\$\(|\$[A-Za-z_][A-Za-z0-9_]*|\$\$|\$!|\$\?/y, 'tok-var'],
    [/(?<=\s)--?[A-Za-z][\w-]*(=?)/y, 'tok-flag'],
    [/\b(?:sudo|for|in|do|done|if|then|fi|while|echo|export|cd)\b/y, 'tok-keyword'],
  ],
  c: [
    [/\/\/[^\n]*/y, 'tok-comment'],
    [/\/\*[\s\S]*?\*\//y, 'tok-comment'],
    [/"(?:\\.|[^"\\])*"/y, 'tok-string'],
    [/'(?:\\.|[^'\\])'/y, 'tok-string'],
    [/#\s*(?:include|define|ifndef|ifdef|endif|if|else|pragma)\b[^\n]*/y, 'tok-keyword'],
    [/\b(?:int|char|void|unsigned|long|size_t|ssize_t|pid_t|static|const|struct|union|return|if|else|for|while|sizeof|volatile|sig_atomic_t)\b/y, 'tok-keyword'],
  ],
  conf: [PLACEHOLDER, [/#[^\n]*/y, 'tok-comment'], [/^\[[^\]\n]+\]/my, 'tok-keyword'], [/'[^']*'|"[^"]*"/y, 'tok-string'], [/%\{?[?!]?[A-Za-z_][\w]*\}?/y, 'tok-var'], [/^[A-Za-z][\w.()-]*:(?=\s)/my, 'tok-flag'], [/^%[a-z_]+/my, 'tok-keyword']],
  diff: [[/^(?:---|\+\+\+)[^\n]*/my, 'tok-keyword'], [/^@@[^\n]*/my, 'tok-var'], [/^\+[^\n]*/my, 'tok-string'], [/^-[^\n]*/my, 'tok-placeholder']],
};

const aliases: Record<string, string> = {
  sh: 'bash', shell: 'bash', bash: 'bash', c: 'c', cpp: 'c', spec: 'conf', ini: 'conf', udev: 'conf', meson: 'conf', apache: 'conf', diff: 'diff', text: 'none',
};

export function highlight(code: string, lang = 'bash'): ReactNode[] {
  const set = rules[aliases[lang] ?? lang];
  if (!set) return [code];
  const out: ReactNode[] = [];
  let buf = '';
  let i = 0;
  let key = 0;
  const lineStart = (pos: number) => pos === 0 || code[pos - 1] === '\n';
  while (i < code.length) {
    let matched = false;
    for (const [re, cls] of set) {
      // ^ in sticky multiline rules should only match at a real line start
      if (re.source.startsWith('^') && !lineStart(i)) continue;
      re.lastIndex = i;
      const m = re.exec(code);
      if (m && m[0].length > 0) {
        if (buf) {
          out.push(buf);
          buf = '';
        }
        out.push(
          <span key={key++} className={cls}>
            {m[0]}
          </span>,
        );
        i += m[0].length;
        matched = true;
        break;
      }
    }
    if (!matched) {
      buf += code[i];
      i++;
    }
  }
  if (buf) out.push(buf);
  return out;
}
