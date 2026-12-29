import { describe, expect, it } from 'vitest';
import { createMusicBoxAudio } from './music-box-audio';

describe('createMusicBoxAudio', () => {
  it('starts muted by default and toggles enabled state safely even without AudioContext', () => {
    const audio = createMusicBoxAudio();
    expect(audio.isEnabled()).toBe(false);

    audio.setEnabled(true);
    expect(audio.isEnabled()).toBe(true);

    // Triggering all chimes should never throw in headless/JSDOM environments
    expect(() => {
      audio.playRevealChime();
      audio.playWindupChime(1);
      audio.playWindupChime(2);
      audio.playWindupChime(3);
      audio.playStarChime(7);
      audio.playFinaleChime();
    }).not.toThrow();

    audio.setEnabled(false);
    expect(audio.isEnabled()).toBe(false);

    audio.dispose();
    audio.setEnabled(true);
    expect(audio.isEnabled()).toBe(false);
  });
});
