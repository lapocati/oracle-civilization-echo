import { useGame } from '../context/GameContext';
import './StatusPanelModal.css';

export default function StatusPanelModal() {
  const {
    statusPanelOpen,
    closeStatusPanel,
    statusSnapshot,
    activeOracleWindow,
    fullOracleHistory,
    chronicleEntries,
  } = useGame();

  if (!statusPanelOpen) return null;

  const { stage, traitDescriptions, currentTitle, tendencies, recentEvents } =
    statusSnapshot;

  return (
    <div className="status-panel-modal" role="dialog" aria-modal="true">
      <button
        type="button"
        className="status-panel-modal__scrim"
        aria-label="关闭状态面板"
        onClick={closeStatusPanel}
      />
      <div className="status-panel-modal__panel border-subtle">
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
          <h3 className="status-panel-modal__heading">当前文明</h3>
          <p>
            <span className="status-panel-modal__label">时代</span>
            {stage}
          </p>
          <p>
            <span className="status-panel-modal__label">神格称号</span>
            {currentTitle?.title ?? '—'}
          </p>
          {currentTitle?.rationale ? (
            <p className="status-panel-modal__rationale font-chronicle">
              {currentTitle.rationale}
            </p>
          ) : null}
          <p>
            <span className="status-panel-modal__label">文明气质</span>
            {traitDescriptions.length > 0
              ? traitDescriptions.join(' / ')
              : '—'}
          </p>
        </section>

        <section className="status-panel-modal__section">
          <h3 className="status-panel-modal__heading">认知倾向场</h3>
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
          <h3 className="status-panel-modal__heading">活跃神谕窗口</h3>
          {activeOracleWindow.length === 0 ? (
            <p className="status-panel-modal__muted">尚无神谕</p>
          ) : (
            <ul className="status-panel-modal__list">
              {activeOracleWindow.map((seed) => (
                <li key={seed.id}>{seed.oracle_text}</li>
              ))}
            </ul>
          )}
        </section>

        <section className="status-panel-modal__section">
          <h3 className="status-panel-modal__heading">最近关键事件链</h3>
          {recentEvents.length === 0 ? (
            <p className="status-panel-modal__muted">尚无事件</p>
          ) : (
            <ul className="status-panel-modal__list">
              {recentEvents.map((event) => (
                <li key={event}>{event}</li>
              ))}
            </ul>
          )}
        </section>

        <section className="status-panel-modal__section">
          <h3 className="status-panel-modal__heading">完整神谕历史</h3>
          {fullOracleHistory.length === 0 ? (
            <p className="status-panel-modal__muted">尚无记录</p>
          ) : (
            <ul className="status-panel-modal__list">
              {fullOracleHistory.map((seed) => (
                <li key={seed.id}>{seed.oracle_text}</li>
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
