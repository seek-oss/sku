import { describe, it, expect } from 'vitest';

describe('excluded tests', () => {
  it('should not run, because `dangerouslySetVitestConfig` excludes this directory', () => {
    expect(true).toBe(false);
  });
});
