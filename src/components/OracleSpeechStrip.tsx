import { useGame } from '../context/GameContext';
import './OracleSpeechStrip.css';

export default function OracleSpeechStrip() {
  const { mainView, latestOracleSpeech, autoRevealing, revealedSteps } =
    useGame();

  if (mainView === 'casting' || !latestOracleSpeech) return null;

  const visible =
    !autoRevealing ||
    revealedSteps.has('oracle') ||
    latestOracleSpeech.length > 0;

  if (!visible) return null;

  return (
    <div
      className={`oracle-speech-strip border-subtle ${autoRevealing && revealedSteps.has('oracle') ? 'oracle-speech-strip--reveal' : ''}`}
    >
      <p>&ldquo;{latestOracleSpeech}&rdquo;</p>
    </div>
  );
}
