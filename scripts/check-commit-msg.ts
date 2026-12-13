// Checks that a commit message or PR title is a scoped Conventional Commit:
//   type(scope): summary
// Types and scopes come from docs/architecture.md section 10.
//
// Usage:
//   node scripts/check-commit-msg.ts --file .git/COMMIT_EDITMSG   (lefthook commit-msg)
//   node scripts/check-commit-msg.ts "feat(editor): add Shift+Enter line break"   (CI PR title)

import { readFileSync } from 'node:fs';

export const TYPES = ['feat', 'fix', 'perf', 'refactor', 'docs', 'test', 'chore', 'ci'] as const;

export const SCOPES = [
  'landing',
  'canvas',
  'editor',
  'model',
  'store',
  'fonts',
  'panels',
  'ui',
  'pwa',
  'seo',
  'deps',
  'ci',
  'release',
] as const;

const HEADER = /^(?<type>[a-z]+)\((?<scope>[a-z-]+)\)(?<breaking>!)?: (?<summary>\S.*)$/;
const MAX_HEADER_LENGTH = 100;

// Messages git writes itself, which the hook should let through.
const PASSTHROUGH = /^(Merge |Revert "|fixup! |squash! |amend! )/;

export function checkHeader(header: string): string[] {
  if (PASSTHROUGH.test(header)) return [];

  const match = HEADER.exec(header);
  if (!match?.groups) {
    return [`"${header}" must look like "type(scope): summary".`];
  }

  const { type = '', scope = '', summary = '' } = match.groups;
  const errors: string[] = [];

  if (!(TYPES as readonly string[]).includes(type)) {
    errors.push(`Unknown type "${type}". Use one of: ${TYPES.join(', ')}.`);
  }
  if (!(SCOPES as readonly string[]).includes(scope)) {
    errors.push(`Unknown scope "${scope}". Use one of: ${SCOPES.join(', ')}.`);
  }
  if (summary.endsWith('.')) {
    errors.push('The summary should not end with a full stop.');
  }
  if (header.length > MAX_HEADER_LENGTH) {
    errors.push(`The first line is ${header.length} characters. Keep it to ${MAX_HEADER_LENGTH}.`);
  }
  return errors;
}

function firstLine(message: string): string {
  return (
    message
      .split('\n')
      .find((line) => line.trim() !== '' && !line.startsWith('#'))
      ?.trim() ?? ''
  );
}

function main(args: string[]): number {
  const fileIndex = args.indexOf('--file');
  const fileArg = fileIndex === -1 ? undefined : args[fileIndex + 1];
  const message = fileArg === undefined ? args.join(' ') : readFileSync(fileArg, 'utf8');
  const errors = checkHeader(firstLine(message));

  if (errors.length === 0) return 0;

  console.error('Commit message check failed:\n');
  for (const error of errors) console.error(`  - ${error}`);
  console.error('\nExample:\n\n  feat(editor): add Shift+Enter line break\n');
  console.error('See "Commits and releases" in docs/architecture.md.');
  return 1;
}

if (import.meta.main) {
  process.exitCode = main(process.argv.slice(2));
}
