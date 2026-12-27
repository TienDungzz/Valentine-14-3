import { describe, expect, it } from 'vitest';
import {
  STAR_IDS,
  getConstellationProgress,
  getStarMessageById,
  getWindupCaption,
  validateMessagesCatalog,
  type MessagesCatalog,
  type StarId,
} from './index';

function createValidCatalog(): MessagesCatalog {
  return {
    windupCaptions: [
      { step: 1, label: 'Nhịp 1', text: 'Lời dẫn nhịp 1' },
      { step: 2, label: 'Nhịp 2', text: 'Lời dẫn nhịp 2' },
      { step: 3, label: 'Nhịp 3', text: 'Lời dẫn nhịp 3' },
    ],
    starMessages: STAR_IDS.map((id, index) => ({
      id,
      order: index + 1,
      title: `Sao ${index + 1}`,
      text: `Lời nhắn của sao ${index + 1}`,
    })),
    finaleMessage: {
      title: 'Lời kết',
      paragraphs: ['Đoạn 1', 'Đoạn 2'],
      signature: 'Ký tên',
    },
  };
}

describe('star-messages domain', () => {
  it('validates a complete 3-windup / 14-star / 1-finale catalog cleanly', () => {
    const result = validateMessagesCatalog(createValidCatalog());
    expect(result.ok).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('rejects missing stars, duplicate star ids, and empty text', () => {
    const valid = createValidCatalog();
    const brokenCatalog: MessagesCatalog = {
      ...valid,
      starMessages: [
        ...valid.starMessages.slice(0, 12),
        { id: 'star-01', order: 13, title: '', text: '   ' },
      ],
    };

    const result = validateMessagesCatalog(brokenCatalog);
    expect(result.ok).toBe(false);
    expect(result.errors.length).toBeGreaterThanOrEqual(3);
  });

  it('looks up each star message 1-to-1 by fixed StarId', () => {
    const catalog = createValidCatalog();
    for (const [index, starId] of STAR_IDS.entries()) {
      const message = getStarMessageById(catalog, starId);
      expect(message).toBeDefined();
      expect(message?.id).toBe(starId);
      expect(message?.order).toBe(index + 1);
    }
  });

  it('returns the matching caption for each of the 3 windup steps', () => {
    const catalog = createValidCatalog();
    expect(getWindupCaption(catalog, 1)?.label).toBe('Nhịp 1');
    expect(getWindupCaption(catalog, 2)?.label).toBe('Nhịp 2');
    expect(getWindupCaption(catalog, 3)?.label).toBe('Nhịp 3');
  });

  it('computes constellation progress accurately from 0/14 to 14/14', () => {
    expect(getConstellationProgress(new Set<StarId>())).toEqual({
      openedCount: 0,
      totalCount: 14,
      isComplete: false,
    });

    expect(getConstellationProgress(new Set<StarId>(['star-01', 'star-14']))).toEqual({
      openedCount: 2,
      totalCount: 14,
      isComplete: false,
    });

    expect(getConstellationProgress(new Set<StarId>(STAR_IDS))).toEqual({
      openedCount: 14,
      totalCount: 14,
      isComplete: true,
    });
  });
});
