import type { MessagesCatalog } from '@/domain/messages';
import { MESSAGES_EN } from './messages.en';
import { MESSAGES_VI } from './messages.vi';
import { UI_TEXT_EN } from './ui.en';
import type { Locale, UiTextCatalog } from './ui.types';
import { UI_TEXT, UI_TEXT_VI } from './ui.vi';

export { MESSAGES_EN, MESSAGES_VI, UI_TEXT, UI_TEXT_EN, UI_TEXT_VI };
export type { Locale, UiTextCatalog };

export function getMessagesCatalog(locale: Locale): MessagesCatalog {
  return locale === 'en' ? MESSAGES_EN : MESSAGES_VI;
}

export function getUiText(locale: Locale): UiTextCatalog {
  return locale === 'en' ? UI_TEXT_EN : UI_TEXT_VI;
}
