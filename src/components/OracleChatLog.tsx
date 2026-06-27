import { useEffect, useRef } from 'react';
import { useGame } from '../context/GameContext';
import './OracleChatLog.css';

export default function OracleChatLog() {
  const { mainView, chatLog } = useGame();
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (mainView === 'casting') {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatLog, mainView]);

  if (mainView !== 'casting' || chatLog.length === 0) return null;

  return (
    <div className="oracle-chat-log border-subtle" aria-label="神谕对话记录">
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
