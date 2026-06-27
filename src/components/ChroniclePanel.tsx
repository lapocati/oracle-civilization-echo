import { useGame } from '../context/GameContext';
import { useTypewriter } from '../hooks/useTypewriter';
import './ChroniclePanel.css';

export default function ChroniclePanel() {
  const { currentChronicleText, chronicleEntries, cyclePhase, eventsReady } =
    useGame();

  const showChronicle =
    cyclePhase === 'awaiting_oracle' ||
    (cyclePhase === 'processing' && eventsReady) ||
    currentChronicleText !== '';

  const lastEntry = chronicleEntries[chronicleEntries.length - 1]?.text ?? '';
  const text = currentChronicleText || lastEntry;
  const shouldTypewrite = Boolean(currentChronicleText) && showChronicle;
  const fullDisplay = text ? `「${text}」` : '';
  const { displayText, isTyping } = useTypewriter(fullDisplay, shouldTypewrite);

  return (
    <section className="chronicle-panel border-subtle">
      <h2 className="chronicle-panel__heading font-title">编年史</h2>
      <p className="chronicle-panel__text font-chronicle">
        {showChronicle && text ? (
          <>
            {displayText}
            {isTyping ? (
              <span className="chronicle-panel__cursor" aria-hidden="true">
                |
              </span>
            ) : null}
          </>
        ) : (
          '……'
        )}
      </p>
    </section>
  );
}
