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

const TRANSITION_MS = 1800;

const PARALLAX_BANDS = ['sky', 'mid', 'near'] as const;

const MOTE_COUNT = 5;

type StageRole = 'shown' | 'incoming' | 'outgoing';

type BgTransition = {
  from: number;
  to: number;
  phase: 'prepare' | 'crossfade';
};

function hideBrokenImage(event: React.SyntheticEvent<HTMLImageElement>) {
  event.currentTarget.dataset.hidden = 'true';
}

function StageParallaxLayer({
  src,
  band,
}: {
  src: string;
  band: (typeof PARALLAX_BANDS)[number];
}) {
  return (
    <div className={`world-background__band world-background__band--${band}`}>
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
  role,
  crossfadePhase,
}: {
  index: number;
  role: StageRole;
  crossfadePhase: BgTransition['phase'] | null;
}) {
  const src = WORLD_BACKGROUND_SOURCES[index];
  const isIncoming = role === 'incoming';
  const isOutgoing = role === 'outgoing';
  const crossfading = crossfadePhase === 'crossfade';

  const className = [
    'world-background__stage',
    role === 'shown' && 'world-background__stage--visible',
    isIncoming && 'world-background__stage--incoming',
    isOutgoing && 'world-background__stage--outgoing',
    isIncoming && !crossfading && 'world-background__stage--no-transition',
    isIncoming && crossfading && 'world-background__stage--visible',
    isOutgoing && !crossfading && 'world-background__stage--visible',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={className} data-stage={index}>
      {PARALLAX_BANDS.map((band) => (
        <StageParallaxLayer key={band} src={src} band={band} />
      ))}
    </div>
  );
}

export default function WorldBackground() {
  const { statusSnapshot } = useGame();
  const overall = statusSnapshot.worldMaturity?.overall ?? 5;
  const targetIndex = getWorldBackgroundIndex(overall);

  const [activeIndex, setActiveIndex] = useState(targetIndex);
  const [transition, setTransition] = useState<BgTransition | null>(null);

  const activeIndexRef = useRef(activeIndex);
  const transitionRef = useRef(transition);
  activeIndexRef.current = activeIndex;
  transitionRef.current = transition;

  const transitionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fadeInFrameRef = useRef<number | null>(null);

  const clearTransitionTimers = useRef(() => {
    if (transitionTimerRef.current) {
      clearTimeout(transitionTimerRef.current);
      transitionTimerRef.current = null;
    }
    if (fadeInFrameRef.current !== null) {
      cancelAnimationFrame(fadeInFrameRef.current);
      fadeInFrameRef.current = null;
    }
  });

  const scheduleCrossfadeTimers = useRef((to: number) => {
    fadeInFrameRef.current = requestAnimationFrame(() => {
      fadeInFrameRef.current = requestAnimationFrame(() => {
        setTransition((current) =>
          current?.to === to ? { ...current, phase: 'crossfade' } : current,
        );
        fadeInFrameRef.current = null;
      });
    });

    transitionTimerRef.current = setTimeout(() => {
      setActiveIndex(to);
      activeIndexRef.current = to;
      setTransition(null);
      transitionTimerRef.current = null;
    }, TRANSITION_MS);
  });

  useEffect(() => {
    for (const src of WORLD_BACKGROUND_SOURCES) {
      const img = new Image();
      img.src = src;
    }
  }, []);

  useEffect(() => {
    const pending = transitionRef.current;
    const earlyIdle =
      targetIndex === activeIndexRef.current && pending === null;

    if (earlyIdle) {
      return;
    }

    if (pending?.to === targetIndex && pending.phase === 'crossfade') {
      return;
    }

    if (pending?.to === targetIndex && pending.phase === 'prepare') {
      clearTransitionTimers.current();
      scheduleCrossfadeTimers.current(targetIndex);
      return () => {
        clearTransitionTimers.current();
      };
    }

    const from = pending?.to ?? activeIndexRef.current;
    if (from === targetIndex) {
      return;
    }

    clearTransitionTimers.current();

    setTransition({ from, to: targetIndex, phase: 'prepare' });
    scheduleCrossfadeTimers.current(targetIndex);

    return () => {
      clearTransitionTimers.current();
    };
  }, [targetIndex, overall]);

  const stages: { index: number; role: StageRole }[] = transition
    ? [
        { index: transition.from, role: 'outgoing' },
        { index: transition.to, role: 'incoming' },
      ]
    : [{ index: activeIndex, role: 'shown' }];

  return (
    <div
      className="world-background"
      data-stage={transition?.to ?? activeIndex}
    >
      <div className="world-background__placeholder" />
      {stages.map(({ index, role }) => (
        <StageStack
          key={`${index}-${role}`}
          index={index}
          role={role}
          crossfadePhase={transition?.phase ?? null}
        />
      ))}
      <div
        className={`world-background__atmosphere${
          transition ? ' world-background__atmosphere--crossfade' : ''
        }`}
        aria-hidden="true"
      >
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
