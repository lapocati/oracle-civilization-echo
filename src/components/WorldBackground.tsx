import { useEffect, useRef, useState } from 'react';
import bgStage01 from '@assets/backgrounds/bg-stage-01.png';
import bgStage02 from '@assets/backgrounds/bg-stage-02.png';
import bgStage03 from '@assets/backgrounds/bg-stage-03.png';
import bgStage04 from '@assets/backgrounds/bg-stage-04.png';
import { getWorldBackgroundIndex } from '@shared/engine/worldBackground';
import { useGame } from '../context/GameContext';
import './WorldBackground.css';

const WORLD_BACKGROUND_SOURCES = [
  bgStage01,
  bgStage02,
  bgStage03,
  bgStage04,
] as const;

const TRANSITION_MS = 1000;

const PARALLAX_BANDS = ['sky', 'mid', 'near'] as const;

const MOTE_COUNT = 5;

function hideBrokenImage(event: React.SyntheticEvent<HTMLImageElement>) {
  event.currentTarget.dataset.hidden = 'true';
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function StageParallaxLayer({
  src,
  band,
  isActive,
}: {
  src: string;
  band: (typeof PARALLAX_BANDS)[number];
  isActive: boolean;
}) {
  return (
    <div
      className={`world-background__band world-background__band--${band}${
        isActive ? ' world-background__band--active' : ''
      }`}
    >
      <div className="world-background__ken-burns">
        <img
          src={src}
          alt=""
          className="world-background__img"
          onError={hideBrokenImage}
        />
      </div>
    </div>
  );
}

function StageStack({
  index,
  isActive,
}: {
  index: number;
  isActive: boolean;
}) {
  const src = WORLD_BACKGROUND_SOURCES[index];

  return (
    <div
      className={`world-background__stage${
        isActive ? ' world-background__stage--active' : ''
      }`}
      data-stage={index}
    >
      {PARALLAX_BANDS.map((band) => (
        <StageParallaxLayer
          key={band}
          src={src}
          band={band}
          isActive={isActive}
        />
      ))}
    </div>
  );
}

export default function WorldBackground() {
  const { statusSnapshot } = useGame();
  const overall = statusSnapshot.worldMaturity?.overall ?? 5;
  const targetIndex = getWorldBackgroundIndex(overall);

  const [displayIndex, setDisplayIndex] = useState(targetIndex);
  const [previousIndex, setPreviousIndex] = useState<number | null>(null);
  const [incomingVisible, setIncomingVisible] = useState(true);
  const transitionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fadeInFrameRef = useRef<number | null>(null);

  useEffect(() => {
    for (const src of WORLD_BACKGROUND_SOURCES) {
      const img = new Image();
      img.src = src;
    }
  }, []);

  useEffect(() => {
    if (targetIndex === displayIndex) return;

    if (transitionTimerRef.current) {
      clearTimeout(transitionTimerRef.current);
      transitionTimerRef.current = null;
    }
    if (fadeInFrameRef.current !== null) {
      cancelAnimationFrame(fadeInFrameRef.current);
      fadeInFrameRef.current = null;
    }

    if (prefersReducedMotion()) {
      setPreviousIndex(null);
      setIncomingVisible(true);
      setDisplayIndex(targetIndex);
      return;
    }

    setPreviousIndex(displayIndex);
    setDisplayIndex(targetIndex);
    setIncomingVisible(false);
    fadeInFrameRef.current = requestAnimationFrame(() => {
      fadeInFrameRef.current = requestAnimationFrame(() => {
        setIncomingVisible(true);
        fadeInFrameRef.current = null;
      });
    });

    transitionTimerRef.current = setTimeout(() => {
      setPreviousIndex(null);
      transitionTimerRef.current = null;
    }, TRANSITION_MS);

    return () => {
      if (transitionTimerRef.current) {
        clearTimeout(transitionTimerRef.current);
        transitionTimerRef.current = null;
      }
      if (fadeInFrameRef.current !== null) {
        cancelAnimationFrame(fadeInFrameRef.current);
        fadeInFrameRef.current = null;
      }
    };
  }, [targetIndex, displayIndex]);

  const stageIndices =
    previousIndex === null
      ? [displayIndex]
      : [previousIndex, displayIndex];

  return (
    <div className="world-background" data-stage={displayIndex}>
      <div className="world-background__placeholder" />
      {stageIndices.map((index, layerOrder) => {
        const isIncoming = index === displayIndex;
        const isActive =
          previousIndex === null
            ? isIncoming
            : isIncoming
              ? incomingVisible
              : !incomingVisible;
        return (
          <StageStack
            key={`${index}-${layerOrder}`}
            index={index}
            isActive={isActive}
          />
        );
      })}
      <div className="world-background__atmosphere" aria-hidden="true">
        <span className="world-background__smoke world-background__smoke--a" />
        <span className="world-background__smoke world-background__smoke--b" />
        <span className="world-background__ember world-background__ember--a" />
        <span className="world-background__ember world-background__ember--b" />
        {Array.from({ length: MOTE_COUNT }, (_, i) => (
          <span
            key={i}
            className={`world-background__mote world-background__mote--${i + 1}`}
          />
        ))}
      </div>
    </div>
  );
}
