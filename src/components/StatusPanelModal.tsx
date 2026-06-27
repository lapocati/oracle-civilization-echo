import type { OracleSeed } from '@shared/types';
import { useGame } from '../context/GameContext';
import './StatusPanelModal.css';

function formatOracleWeight(seed: OracleSeed): string {
  const weight = seed.weight ?? (seed.isInActiveSlot || seed.isActive ? 1 : 0.5);
  return `×${weight.toFixed(1)}`;
}

export default function StatusPanelModal() {
  const {
    statusPanelOpen,
    closeStatusPanel,
    statusSnapshot,
    chronicleEntries,
  } = useGame();

  if (!statusPanelOpen) return null;

  const {
    tendencies,
    worldSnapshot,
    oracleLibrary = [],
    causalChainEntries = [],
    activeOracleWindow,
  } = statusSnapshot;

  const slotSeeds = activeOracleWindow;
  const librarySeeds = oracleLibrary;

  return (
    <div className="status-panel-modal" role="dialog" aria-modal="true">
      <button
        type="button"
        className="status-panel-modal__scrim"
        aria-label="关闭状态面板"
        onClick={closeStatusPanel}
      />
      <div className="status-panel-modal__panel border-subtle scroll-subtle">
        <button
          type="button"
          className="status-panel-modal__close"
          onClick={closeStatusPanel}
          aria-label="关闭"
        >
          ×
        </button>
        <h2 className="status-panel-modal__title font-title">世界状态</h2>

        <section className="status-panel-modal__section">
          <h3 className="status-panel-modal__heading">当前世界</h3>
          {worldSnapshot?.text ? (
            <p className="status-panel-modal__portrait font-chronicle">
              {worldSnapshot.text}
            </p>
          ) : (
            <p className="status-panel-modal__muted">尚无世界画像</p>
          )}
        </section>

        <section className="status-panel-modal__section">
          <h3 className="status-panel-modal__heading">文明倾向</h3>
          {tendencies.length === 0 ? (
            <p className="status-panel-modal__muted">尚无数据</p>
          ) : (
            tendencies.map((t) => (
              <div key={t.name} className="status-panel-modal__tendency">
                <span className="status-panel-modal__tendency-name">
                  {t.name}
                </span>
                <span className="status-panel-modal__tendency-bar">
                  {t.bar}
                </span>
                <span className="status-panel-modal__tendency-degree">
                  {t.degreeLabel}
                </span>
              </div>
            ))
          )}
        </section>

        <section className="status-panel-modal__section">
          <h3 className="status-panel-modal__heading">神谕库</h3>
          {slotSeeds.length === 0 && librarySeeds.length === 0 ? (
            <p className="status-panel-modal__muted">尚无神谕</p>
          ) : (
            <>
              {slotSeeds.length > 0 ? (
                <>
                  <p className="status-panel-modal__sublabel">槛位</p>
                  <ul className="status-panel-modal__oracle-list">
                    {slotSeeds.map((seed) => (
                      <li key={seed.id} className="status-panel-modal__oracle-item">
                        <span className="status-panel-modal__oracle-weight">
                          {formatOracleWeight(seed)}
                        </span>
                        <span>{seed.oracle_text}</span>
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
              {librarySeeds.length > 0 ? (
                <>
                  <p className="status-panel-modal__sublabel">库</p>
                  <ul className="status-panel-modal__oracle-list">
                    {librarySeeds.map((seed) => (
                      <li key={seed.id} className="status-panel-modal__oracle-item">
                        <span className="status-panel-modal__oracle-weight">
                          {formatOracleWeight(seed)}
                        </span>
                        <span>{seed.oracle_text}</span>
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
            </>
          )}
        </section>

        <section className="status-panel-modal__section">
          <h3 className="status-panel-modal__heading">因果链</h3>
          {causalChainEntries.length === 0 ? (
            <p className="status-panel-modal__muted">尚无记录</p>
          ) : (
            <ul className="status-panel-modal__list status-panel-modal__list--causal">
              {causalChainEntries.map((entry) => (
                <li key={entry.id}>
                  <span className="status-panel-modal__round-tag">
                    第{entry.createdAtRound}轮
                  </span>
                  {entry.chainText}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="status-panel-modal__section">
          <h3 className="status-panel-modal__heading">完整编年史</h3>
          {chronicleEntries.length === 0 ? (
            <p className="status-panel-modal__muted">尚无记录</p>
          ) : (
            <ul className="status-panel-modal__list status-panel-modal__list--chronicle">
              {chronicleEntries.map((entry) => (
                <li key={entry.id}>{entry.text}</li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
