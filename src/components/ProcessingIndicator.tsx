import { useEffect, useMemo, useState } from 'react';
import { useGame } from '../context/GameContext';
import './ProcessingIndicator.css';

function stripTrailingPunctuation(text: string): string {
  return text.replace(/[….。.\s]+$/u, '');
}

export default function ProcessingIndicator() {
  const { cyclePhase, processingMessage } = useGame();
  const [dotCount, setDotCount] = useState(1);

  const baseText = useMemo(
    () => stripTrailingPunctuation(processingMessage),
    [processingMessage],
  );

  useEffect(() => {
    setDotCount(1);
  }, [processingMessage]);

  useEffect(() => {
    if (cyclePhase !== 'processing' || !processingMessage) {
      return;
    }
    const id = window.setInterval(() => {
      setDotCount((count) => (count % 3) + 1);
    }, 450);
    return () => window.clearInterval(id);
  }, [cyclePhase, processingMessage]);

  if (cyclePhase !== 'processing' || !processingMessage) return null;

  const dots = '.'.repeat(dotCount);

  return (
    <div className="processing-indicator" role="status" aria-live="polite">
      <span className="processing-indicator__text">
        {baseText}
        <span className="processing-indicator__dots" aria-hidden="true">
          {dots}
        </span>
      </span>
    </div>
  );
}
