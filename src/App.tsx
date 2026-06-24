import { GameProvider, useGame } from './context/GameContext';
import GameScreen from './pages/GameScreen';
import TitleScreen from './pages/TitleScreen';

function AppRouter() {
  const { screen } = useGame();

  if (screen === 'title') return <TitleScreen />;
  return <GameScreen />;
}

export default function App() {
  return (
    <GameProvider>
      <AppRouter />
    </GameProvider>
  );
}
