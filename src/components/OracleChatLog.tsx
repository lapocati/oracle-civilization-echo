import { useEffect, useRef, useState } from 'react';
import { useGame } from '../context/GameContext';
import { usePresenceTransition } from '../hooks/usePresenceTransition';
import './OracleChatLog.css';

export default function OracleChatLog() {
  const { castingUi, isCastingVisible, chatLog } = useGame();
  const endRef = useRef<HTMLDivElement>(null);
  const shouldMount = isCastingVisible && chatLog.length > 0;
  const { mounted } = usePresenceTransition(shouldMount);
  const [revealed, setRevealed] = useState(false);

  const shouldShow = castingUi === 'opening' || castingUi === 'open';

  useEffect(() => {
    if (!shouldShow) {
      setRevealed(false);
      return;
    }
    setRevealed(false);
    let raf = 0;
    raf = requestAnimationFrame(() => {
      raf = requestAnimationFrame(() => setRevealed(true));
    });
    return () => cancelAnimationFrame(raf);
  }, [shouldShow]);

  useEffect(() => {
    if (castingUi === 'opening' || castingUi === 'open' || castingUi === 'closing') {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatLog, castingUi]);

  if (!mounted) return null;

  const visible = revealed && shouldShow;

  return (
    <div
      className={[
        'oracle-chat-log',
        'border-subtle',
        visible ? 'oracle-chat-log--visible' : '',
        castingUi === 'closing' ? 'oracle-chat-log--closing' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      aria-label="神谕对话记录"
    >
      <div className="oracle-chat-log__scroll scroll-subtle">
        {chatLog.map((msg) => (
          <div
            key={msg.id}
            className={`oracle-chat-log__msg oracle-chat-log__msg--${msg.role}`}
          >
            <span className="oracle-chat-log__role">
              {msg.role === 'oracle' ? 'Oracle' : '见证者'}
            </span>
            <p>{msg.text}</p>
          </div>
        ))}
        <div ref={endRef} />
      </div>
    </div>
  );
}
