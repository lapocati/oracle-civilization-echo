import { useEffect } from 'react';
import { DEMO_MISREAD_EXAMPLES } from '../content/demoMisreadExamples';
import './DemoExamplesModal.css';

type DemoExamplesModalProps = {
  onClose: () => void;
};

export default function DemoExamplesModal({ onClose }: DemoExamplesModalProps) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="demo-examples-modal"
      role="dialog"
      aria-modal="true"
      aria-label="演示范例"
    >
      <button
        type="button"
        className="demo-examples-modal__scrim"
        aria-label="关闭"
        onClick={onClose}
      />
      <div className="demo-examples-modal__panel">
        <button
          type="button"
          className="demo-examples-modal__close"
          onClick={onClose}
          aria-label="关闭"
        >
          ×
        </button>
        <h2 className="demo-examples-modal__heading font-title">演示范例</h2>
        <p className="demo-examples-modal__intro">
          按顺序降谕，观察多条神谕合并理解时如何产生合理误解。
        </p>
        <div className="demo-examples-modal__list">
          {DEMO_MISREAD_EXAMPLES.map((example, index) => (
            <article key={example.title} className="demo-examples-modal__card">
              <h3 className="demo-examples-modal__card-title">
                {index + 1}. {example.title}
              </h3>
              <p className="demo-examples-modal__oracles font-oracle">
                {example.oracles.join(' → ')}
              </p>
              <p className="demo-examples-modal__detail">
                <span className="demo-examples-modal__label">误解</span>
                {example.misread}
              </p>
              <p className="demo-examples-modal__detail">
                <span className="demo-examples-modal__label">后果</span>
                {example.outcome}
              </p>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
