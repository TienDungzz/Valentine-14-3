import { describe, expect, it } from 'vitest';
import { validateMessagesCatalog } from '@/domain/messages';
import { MESSAGES_VI } from './messages.vi';

describe('MESSAGES_VI content catalog', () => {
  it('passes domain catalog validation with all 3 windup captions, 14 stars, and finale letter', () => {
    const result = validateMessagesCatalog(MESSAGES_VI);
    expect(result.ok).toBe(true);
    expect(result.errors).toEqual([]);
  });
});
