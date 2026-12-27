import { MESSAGES_VI, UI_TEXT } from '@/content';
import { validateMessagesCatalog } from '@/domain/messages';
import './App.css';

export function App() {
  const catalogStatus = validateMessagesCatalog(MESSAGES_VI);

  return (
    <main className="app-shell">
      <section className="app-shell__card" aria-labelledby="app-shell-title">
        <p className="app-shell__eyebrow">{UI_TEXT.home.eyebrow}</p>
        <h1 className="app-shell__title" id="app-shell-title">
          {UI_TEXT.home.title}
        </h1>
        <p className="app-shell__subtitle">
          {catalogStatus.ok ? UI_TEXT.home.subtitle : UI_TEXT.dialog.messagesError}
        </p>
      </section>
    </main>
  );
}
