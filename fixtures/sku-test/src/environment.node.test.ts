import { describe, it, expect } from 'vitest';

describe('node environment', () => {
  it('should not have a DOM', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  it('should run the node setup file', () => {
    // @ts-expect-error: set in `setup-test.node.ts`
    expect(globalThis.__nodeSetupRan).toBe(true);
  });
});
