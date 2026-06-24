import oraclePortrait from '@assets/oracle/oracle-portrait-ui.png';
import { useGame } from '../context/GameContext';
import OracleSpeechStrip from './OracleSpeechStrip';
import './OraclePanel.css';

function hideBrokenImage(event: React.SyntheticEvent<HTMLImageElement>) {
  event.currentTarget.dataset.hidden = 'true';
}

export default function OraclePanel() {
  const { oracleVisualState, showDimOverlay } = useGame();

  return (
    <aside
      className={[
        'oracle-panel',
        'border-subtle',
        `oracle-panel--${oracleVisualState}`,
        showDimOverlay ? 'oracle-panel--spotlight' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <h2 className="oracle-panel__title font-title">THE LAST ORACLE</h2>
      <div className="oracle-panel__portrait-wrap">
        <div className="oracle-panel__portrait-placeholder" />
        <img
          src={oraclePortrait}
          alt=""
          className="oracle-panel__portrait"
          onError={hideBrokenImage}
        />
      </div>
      <OracleSpeechStrip />
    </aside>
  );
}
