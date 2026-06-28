import { useEffect } from 'react';
import { QUICK_START_FLOW } from '../content/quickStartGuide';
import './QuickStartGuideModal.css';

type QuickStartGuideModalProps = {
  onClose: () => void;
};

export default function QuickStartGuideModal({ onClose }: QuickStartGuideModalProps) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="quick-start-guide"
      role="dialog"
      aria-modal="true"
      aria-label="世界如何运转"
    >
      <button
        type="button"
        className="quick-start-guide__scrim"
        aria-label="关闭"
        onClick={onClose}
      />
      <div className="quick-start-guide__panel">
        <button
          type="button"
          className="quick-start-guide__close"
          onClick={onClose}
          aria-label="关闭"
        >
          ×
        </button>
        <div className="quick-start-guide__flow">
          {QUICK_START_FLOW.map((step, index) => (
            <div key={step.label} className="quick-start-guide__step">
              <article className="quick-start-guide__node">
                <h3 className="quick-start-guide__node-label">{step.label}</h3>
                <p className="quick-start-guide__node-body">{step.body}</p>
              </article>
              {index < QUICK_START_FLOW.length - 1 ? (
                <div className="quick-start-guide__connector" aria-hidden="true">
                  <span className="quick-start-guide__connector-line" />
                  <span className="quick-start-guide__connector-sigil" />
                </div>
              ) : null}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
