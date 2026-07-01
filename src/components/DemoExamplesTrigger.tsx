import { useState } from 'react';
import { useGame } from '../context/GameContext';
import DemoExamplesModal from './DemoExamplesModal';
import './DemoExamplesTrigger.css';

export default function DemoExamplesTrigger() {
  const { isCastingVisible } = useGame();
  const [open, setOpen] = useState(false);

  if (isCastingVisible) return null;

  return (
    <>
      <button
        type="button"
        className="demo-examples-trigger"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
      >
        演示范例
      </button>
      {open ? <DemoExamplesModal onClose={() => setOpen(false)} /> : null}
    </>
  );
}
