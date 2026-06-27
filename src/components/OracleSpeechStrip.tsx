import { useGame } from '../context/GameContext';
import './OracleSpeechStrip.css';

export default function OracleSpeechStrip() {
  const { isCastingVisible, latestOracleSpeech, cyclePhase } = useGame();

  if (!latestOracleSpeech) return null;

  const contentVisible =
    cyclePhase === 'awaiting_oracle' ||
    cyclePhase === 'opening' ||
    cyclePhase === 'processing';

  if (!contentVisible) return null;

  return (
    <div
      className={[
        'oracle-speech-strip',
        'border-subtle',
        isCastingVisible ? 'oracle-speech-strip--spotlight' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <p>&ldquo;{latestOracleSpeech}&rdquo;</p>
    </div>
  );
}
