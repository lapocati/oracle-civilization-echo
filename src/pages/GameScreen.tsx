import TopStatusBar from '../components/TopStatusBar';
import VillagerPanel from '../components/VillagerPanel';
import WorldPanel from '../components/WorldPanel';
import OraclePanel from '../components/OraclePanel';
import ChroniclePanel from '../components/ChroniclePanel';
import OracleSlotsPanel from '../components/OracleSlotsPanel';
import './GameScreen.css';

export default function GameScreen() {
  return (
    <div className="game-screen">
      <TopStatusBar />
      <main className="game-screen__main">
        <VillagerPanel />
        <WorldPanel />
        <OraclePanel />
      </main>
      <ChroniclePanel />
      <OracleSlotsPanel />
    </div>
  );
}
