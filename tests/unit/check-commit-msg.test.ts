import { describe, expect, it } from 'vitest';

import { checkHeader } from '../../scripts/check-commit-msg.ts';

describe('checkHeader', () => {
  it('accepts a scoped conventional commit', () => {
    expect(checkHeader('feat(editor): add Shift+Enter line break')).toEqual([]);
  });

  it('accepts the release-please and Renovate titles', () => {
    expect(checkHeader('chore(release): release 1.0.0')).toEqual([]);
    expect(checkHeader('chore(deps): update all dependencies')).toEqual([]);
  });

  it('rejects a missing scope', () => {
    expect(checkHeader('feat: add a thing')).toHaveLength(1);
  });

  it('rejects an unknown type or scope', () => {
    expect(checkHeader('feature(editor): add a thing')[0]).toMatch(/Unknown type/);
    expect(checkHeader('feat(app): add a thing')[0]).toMatch(/Unknown scope/);
  });

  it('rejects a trailing full stop and an overlong first line', () => {
    expect(checkHeader('fix(canvas): snap to centre.')[0]).toMatch(/full stop/);
    expect(checkHeader(`fix(canvas): ${'a'.repeat(100)}`)[0]).toMatch(/Keep it to 100/);
  });

  it('lets git-written messages through', () => {
    expect(checkHeader('Merge branch main into chore/scaffold')).toEqual([]);
    expect(checkHeader('fixup! feat(editor): add a thing')).toEqual([]);
  });
});
