import { useGame } from '../context/GameContext';
import './ProcessingIndicator.css';

export default function ProcessingIndicator() {
  const { cyclePhase, processingMessage } = useGame();

  if (cyclePhase !== 'processing' || !processingMessage) return null;

  return (
    <div className="processing-indicator" role="status" aria-live="polite">
      <span className="processing-indicator__dot" aria-hidden="true" />
      <span className="processing-indicator__text">{processingMessage}</span>
    </div>
  );
}
