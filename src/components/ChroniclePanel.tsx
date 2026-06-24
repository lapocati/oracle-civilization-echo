import { useGame } from '../context/GameContext';
import './ChroniclePanel.css';

export default function ChroniclePanel() {
  const {
    currentChronicleText,
    chronicleEntries,
    autoRevealing,
    revealedSteps,
  } = useGame();

  const showChronicle =
    !autoRevealing ||
    revealedSteps.has('chronicle') ||
    currentChronicleText !== '';

  const lastEntry = chronicleEntries[chronicleEntries.length - 1] ?? '';
  const text = currentChronicleText || lastEntry;

  return (
    <section
      className={`chronicle-panel border-subtle ${autoRevealing && revealedSteps.has('chronicle') ? 'chronicle-panel--reveal' : ''}`}
    >
      <h2 className="chronicle-panel__heading font-title">编年史</h2>
      <p className="chronicle-panel__text font-chronicle">
        {showChronicle && text ? `「${text}」` : '……'}
      </p>
    </section>
  );
}
