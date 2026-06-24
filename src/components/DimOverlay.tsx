import { useGame } from '../context/GameContext';
import './DimOverlay.css';

export default function DimOverlay() {
  const { showDimOverlay } = useGame();
  if (!showDimOverlay) return null;

  return <div className="dim-overlay" aria-hidden="true" />;
}
