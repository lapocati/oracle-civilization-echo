import { useGame } from '../context/GameContext';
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

  return (
    <section className="chronicle-panel border-subtle">
      <h2 className="chronicle-panel__heading font-title">编年史</h2>
      <p className="chronicle-panel__text font-chronicle">
        {showChronicle && text ? `「${text}」` : '……'}
      </p>
    </section>
  );
}
