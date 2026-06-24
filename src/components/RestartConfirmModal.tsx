import { useGame } from '../context/GameContext';
import UiButton from './UiButton';
import './RestartConfirmModal.css';

export default function RestartConfirmModal() {
  const { restartConfirmOpen, closeRestartConfirm, confirmRestart } =
    useGame();

  if (!restartConfirmOpen) return null;

  return (
    <div className="restart-confirm-modal" role="dialog" aria-modal="true">
      <div className="restart-confirm-modal__scrim" aria-hidden="true" />
      <div className="restart-confirm-modal__panel border-subtle">
        <h2 className="restart-confirm-modal__title font-title">重启世界</h2>
        <p className="restart-confirm-modal__text">
          旧世界的隐藏状态、神谕历史与编年史将全部清空，无法恢复。确定要重启吗？
        </p>
        <div className="restart-confirm-modal__actions">
          <UiButton
            className="ui-button--compact"
            onClick={closeRestartConfirm}
          >
            取消
          </UiButton>
          <UiButton className="ui-button--compact" onClick={confirmRestart}>
            确认重启
          </UiButton>
        </div>
      </div>
    </div>
  );
}
