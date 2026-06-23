import { useLayoutEffect, useRef } from 'react';
import oraclePortrait from '@assets/oracle/oracle-portrait-ui.png';
import { debugLog } from '../debug/layoutProbe';
import './OraclePanel.css';

function hideBrokenImage(event: React.SyntheticEvent<HTMLImageElement>) {
  event.currentTarget.dataset.hidden = 'true';
}

export default function OraclePanel() {
  const panelRef = useRef<HTMLElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  useLayoutEffect(() => {
    const panel = panelRef.current;
    const img = imgRef.current;
    const wrap = panel?.querySelector('.oracle-panel__portrait-wrap');
    if (!panel || !img || !wrap) return;

    const panelRect = panel.getBoundingClientRect();
    const imgRect = img.getBoundingClientRect();
    const wrapRect = wrap.getBoundingClientRect();

    // #region agent log
    debugLog(
      'OraclePanel.tsx:probeLayout',
      'oracle panel layout probe',
      {
        panel: { w: panelRect.width, h: panelRect.height },
        wrap: { w: wrapRect.width, h: wrapRect.height },
        img: { w: imgRect.width, h: imgRect.height },
        imgNatural: { w: img.naturalWidth, h: img.naturalHeight },
        portraitPctOfPanel:
          panelRect.height > 0
            ? Math.round((imgRect.height / panelRect.height) * 100)
            : 0,
      },
      'D',
    );
    // #endregion
  }, []);

  return (
    <aside className="oracle-panel border-subtle" ref={panelRef}>
      <h2 className="oracle-panel__title font-title">THE LAST ORACLE</h2>
      <div className="oracle-panel__portrait-wrap">
        <div className="oracle-panel__portrait-placeholder" />
        <img
          ref={imgRef}
          src={oraclePortrait}
          alt=""
          className="oracle-panel__portrait"
          onError={hideBrokenImage}
        />
      </div>
      <div className="oracle-panel__bubble border-subtle">
        <p>&ldquo;Compassion slowly became tradition.&rdquo;</p>
      </div>
    </aside>
  );
}
