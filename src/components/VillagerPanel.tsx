import type { CSSProperties } from 'react';
import {
  perspectiveToCharacterRole,
  ROLE_BORDER_COLORS,
  ROLE_LABELS,
  AVATAR_BY_ROLE,
} from '../game';
import type { CharacterRole } from '../game';
import { useGame } from '../context/GameContext';
import './VillagerPanel.css';

function VillagerAvatarSvg({ borderColor }: { borderColor: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      className="villager-panel__avatar villager-panel__avatar--svg"
      aria-hidden="true"
      style={{ '--avatar-border': borderColor } as CSSProperties}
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

function VillagerAvatar({
  role,
  borderColor,
}: {
  role: CharacterRole;
  borderColor: string;
}) {
  const src = AVATAR_BY_ROLE[role];
  const style = { '--avatar-border': borderColor } as CSSProperties;

  if (!src) {
    return <VillagerAvatarSvg borderColor={borderColor} />;
  }

  return (
    <img
      src={src}
      alt=""
      className="villager-panel__avatar"
      style={style}
      aria-hidden="true"
    />
  );
}

function perspectiveLabel(perspective: string): string {
  const role = perspectiveToCharacterRole(perspective);
  return ROLE_LABELS[role] ?? perspective;
}

function perspectiveBorder(perspective: string): string {
  const role = perspectiveToCharacterRole(perspective);
  return ROLE_BORDER_COLORS[role as CharacterRole] ?? '#666666';
}

export default function VillagerPanel() {
  const { currentVillagers, cyclePhase } = useGame();
  const visible =
    currentVillagers.length > 0 &&
    (cyclePhase === 'awaiting_oracle' ||
      cyclePhase === 'opening' ||
      cyclePhase === 'processing');

  return (
    <aside
      className={`villager-panel border-subtle ${visible ? 'villager-panel--visible' : ''}`}
    >
      {visible &&
        currentVillagers.map((villager, index) => {
          const role = perspectiveToCharacterRole(villager.perspective);
          return (
            <article
              key={`${villager.perspective}-${index}`}
              className="villager-panel__card"
              style={{ animationDelay: `${index * 0.3}s` }}
            >
              <VillagerAvatar
                role={role}
                borderColor={perspectiveBorder(villager.perspective)}
              />
              <h3 className="villager-panel__role font-title">
                {perspectiveLabel(villager.perspective)}
              </h3>
              <p className="villager-panel__quote">
                &ldquo;{villager.lineText}&rdquo;
              </p>
            </article>
          );
        })}
      {!visible && (
        <p className="villager-panel__empty">村民正在聚集……</p>
      )}
    </aside>
  );
}
