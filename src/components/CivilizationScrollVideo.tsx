import { useEffect, useRef, useState } from 'react';
import scrollVideo from '@assets/videos/civilization-scroll.mp4';
import AltarOracleButton from './AltarOracleButton';
import './CivilizationScrollVideo.css';

export default function CivilizationScrollVideo() {
  const [isOpen, setIsOpen] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const open = () => setIsOpen(true);
  const close = () => setIsOpen(false);

  useEffect(() => {
    if (!isOpen) {
      setRevealed(false);
      return;
    }

    setRevealed(false);
    let raf = 0;
    raf = requestAnimationFrame(() => {
      raf = requestAnimationFrame(() => setRevealed(true));
    });

    const video = videoRef.current;
    if (video) {
      video.currentTime = 0;
      void video.play().catch(() => {});
    }

    return () => cancelAnimationFrame(raf);
  }, [isOpen]);

  return (
    <>
      {!isOpen && (
        <div className="civilization-scroll-trigger">
          <AltarOracleButton
            label="生成你的文明绘卷"
            onClick={open}
          />
        </div>
      )}
      {isOpen && (
        <div
          className={[
            'civilization-scroll-overlay',
            revealed ? 'civilization-scroll-overlay--visible' : '',
          ]
            .filter(Boolean)
            .join(' ')}
        >
          <video
            ref={videoRef}
            className="civilization-scroll-overlay__video"
            src={scrollVideo}
            playsInline
            controls={false}
            controlsList="nodownload nofullscreen noremoteplayback"
            disablePictureInPicture
          />
          <button
            type="button"
            className="civilization-scroll-overlay__close"
            aria-label="关闭视频"
            onClick={close}
          >
            ×
          </button>
        </div>
      )}
    </>
  );
}
