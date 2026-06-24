import UiButton from '../components/UiButton';
import { useGame } from '../context/GameContext';
import './TitleScreen.css';

export default function TitleScreen() {
  const { startGame } = useGame();

  return (
    <div className="title-screen">
      <div className="title-screen__content">
        <h1 className="title-screen__brand font-title">THE LAST GOD</h1>
        <p className="title-screen__subtitle">最后的神</p>
        <p className="title-screen__desc">
          扮演世界最后的神明，以神谕引导文明。
        </p>
        <UiButton onClick={startGame}>开始</UiButton>
      </div>
    </div>
  );
}
