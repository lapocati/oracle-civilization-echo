import { useGame } from '../context/GameContext';
import './OracleSpeechStrip.css';

export default function OracleSpeechStrip() {
  const { mainView, latestOracleSpeech, cyclePhase } = useGame();

  if (mainView === 'casting' || !latestOracleSpeech) return null;

  const visible =
    cyclePhase === 'awaiting_oracle' ||
    cyclePhase === 'opening' ||
    cyclePhase === 'processing';

  if (!visible) return null;

  return (
    <div className="oracle-speech-strip border-subtle">
      <p>&ldquo;{latestOracleSpeech}&rdquo;</p>
    </div>
  );
}
