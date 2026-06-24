import { ROLE_BORDER_COLORS, ROLE_LABELS } from '../demo/presetScripts';
import type { CharacterRole } from '../game';
import { useGame } from '../context/GameContext';
import './VillagerPanel.css';

function VillagerAvatar({ borderColor }: { borderColor: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      className="villager-panel__avatar"
      aria-hidden="true"
    >
      <circle
        cx="24"
        cy="24"
        r="23"
        fill="#080808"
        stroke={borderColor}
        strokeWidth="1"
      />
      <ellipse cx="24" cy="18" rx="8" ry="9" fill="#666666" opacity="0.5" />
      <path
        d="M12 42c2-8 8-12 12-12s10 4 12 12"
        fill="#666666"
        opacity="0.4"
      />
    </svg>
  );
}

export default function VillagerPanel() {
  const { currentVillagers, autoRevealing, revealedSteps } = useGame();
  const showVillagers =
    !autoRevealing ||
    revealedSteps.has('villagers') ||
    currentVillagers.length > 0;
  const visible = showVillagers && currentVillagers.length > 0;

  return (
    <aside
      className={`villager-panel border-subtle ${visible ? 'villager-panel--visible' : ''} ${autoRevealing && revealedSteps.has('villagers') ? 'villager-panel--reveal' : ''}`}
    >
      {visible &&
        currentVillagers.map((villager, index) => (
          <article
            key={`${villager.role}-${index}`}
            className="villager-panel__card"
            style={{ animationDelay: `${index * 0.3}s` }}
          >
            <VillagerAvatar
              borderColor={
                ROLE_BORDER_COLORS[villager.role as CharacterRole]
              }
            />
            <h3 className="villager-panel__role font-title">
              {ROLE_LABELS[villager.role as CharacterRole]}
            </h3>
            <p className="villager-panel__quote">
              &ldquo;{villager.lineText}&rdquo;
            </p>
          </article>
        ))}
      {!visible && (
        <p className="villager-panel__empty">村民正在聚集……</p>
      )}
    </aside>
  );
}
