import { useEffect, useState } from 'react';

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function useTypewriter(
  fullText: string,
  enabled: boolean,
  msPerChar = 80,
): { displayText: string; isTyping: boolean } {
  const [displayText, setDisplayText] = useState(fullText);
  const [isTyping, setIsTyping] = useState(false);

  useEffect(() => {
    if (!enabled || !fullText) {
      setDisplayText(fullText);
      setIsTyping(false);
      return;
    }

    if (prefersReducedMotion()) {
      setDisplayText(fullText);
      setIsTyping(false);
      return;
    }

    setDisplayText('');
    setIsTyping(true);
    let index = 0;

    const id = window.setInterval(() => {
      index += 1;
      setDisplayText(fullText.slice(0, index));
      if (index >= fullText.length) {
        window.clearInterval(id);
        setIsTyping(false);
      }
    }, msPerChar);

    return () => window.clearInterval(id);
  }, [fullText, enabled, msPerChar]);

  return { displayText, isTyping };
}
