import { useEffect, useRef, useState } from 'react';
import { UI_TEXT } from '@/content';
import { createStoryEngine, type MusicBoxLidPreviewPose, type StoryEngineAdapter } from '@/engine';
import './App.css';

type SceneLoadStatus = 'loading' | 'ready' | 'error';

export function App() {
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<StoryEngineAdapter | null>(null);
  const [status, setStatus] = useState<SceneLoadStatus>('loading');
  const [lidPose, setLidPose] = useState<MusicBoxLidPreviewPose>('open');
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) {
      return;
    }

    let cancelled = false;
    const engine = createStoryEngine(host);
    engineRef.current = engine;

    engine
      .preloadScene1()
      .then(() => {
        if (cancelled) {
          return;
        }
        engine.setLidPreviewPose('open');
        setLidPose('open');
        setStatus('ready');
      })
      .catch(() => {
        if (cancelled) {
          return;
        }
        setStatus('error');
      });

    return () => {
      cancelled = true;
      engineRef.current = null;
      engine.dispose();
    };
  }, [reloadNonce]);

  const handleSelectPose = (pose: MusicBoxLidPreviewPose): void => {
    setLidPose(pose);
    engineRef.current?.setLidPreviewPose(pose);
  };

  const handleRetry = (): void => {
    setStatus('loading');
    setReloadNonce((n) => n + 1);
  };

  return (
    <main className="app-stage">
      <div className="app-stage__canvas" ref={canvasHostRef} aria-hidden="true" />

      <header className="app-stage__header">
        <span className="app-stage__brand">{UI_TEXT.brandMark}</span>
      </header>

      {status === 'loading' && (
        <section className="app-stage__status" aria-live="polite">
          <p className="app-stage__status-text">{UI_TEXT.home.loading}</p>
        </section>
      )}

      {status === 'error' && (
        <section className="app-stage__status" role="alert">
          <p className="app-stage__status-text">{UI_TEXT.home.loadError}</p>
          <button className="app-stage__button" type="button" onClick={handleRetry}>
            {UI_TEXT.home.retry}
          </button>
        </section>
      )}

      {status === 'ready' && (
        <nav className="app-stage__preview-bar" aria-label="Xem trước Hộp Nhạc Pha Lê">
          <button
            className={
              lidPose === 'closed'
                ? 'app-stage__button app-stage__button--active'
                : 'app-stage__button'
            }
            type="button"
            onClick={() => handleSelectPose('closed')}
          >
            Đóng nắp (0°)
          </button>
          <button
            className={
              lidPose === 'half'
                ? 'app-stage__button app-stage__button--active'
                : 'app-stage__button'
            }
            type="button"
            onClick={() => handleSelectPose('half')}
          >
            Nhịp 1 (30°)
          </button>
          <button
            className={
              lidPose === 'open'
                ? 'app-stage__button app-stage__button--active'
                : 'app-stage__button'
            }
            type="button"
            onClick={() => handleSelectPose('open')}
          >
            Mở rộng (95°)
          </button>
        </nav>
      )}
    </main>
  );
}
