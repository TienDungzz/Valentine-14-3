import { describe, expect, it } from 'vitest';
import { validateMessagesCatalog } from '@/domain/messages';
import { MESSAGES_EN } from './messages.en';
import { MESSAGES_VI } from './messages.vi';
import { getMessagesCatalog, getUiText } from './index';

describe('Bilingual content catalogs (VI / EN)', () => {
  it('validates both VI and EN messages catalogs against domain invariants', () => {
    expect(validateMessagesCatalog(MESSAGES_VI).ok).toBe(true);
    expect(validateMessagesCatalog(MESSAGES_EN).ok).toBe(true);
  });

  it('returns matching locale catalogs and UI strings', () => {
    expect(getMessagesCatalog('vi')).toBe(MESSAGES_VI);
    expect(getMessagesCatalog('en')).toBe(MESSAGES_EN);
    expect(getUiText('vi').home.cta).toBe('Mở hộp nhạc 14/3');
    expect(getUiText('en').home.cta).toBe('Open the 14/3 music box');
  });
});
