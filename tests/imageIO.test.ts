import { describe, expect, it } from 'vitest';
import { formatBytes } from '../src/lib/imageIO';

describe('formatBytes', () => {
  it('formate les octets, kilo-octets et méga-octets', () => {
    expect(formatBytes(800)).toBe('800 o');
    expect(formatBytes(1024)).toBe('1,0 Ko');
    expect(formatBytes(1024 * 1024)).toBe('1,0 Mo');
  });
});
