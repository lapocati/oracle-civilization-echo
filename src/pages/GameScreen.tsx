import GameTopBar from '../components/GameTopBar';
import VillagerPanel from '../components/VillagerPanel';
import WorldPanel from '../components/WorldPanel';
import OracleChatLog from '../components/OracleChatLog';
import OraclePanel from '../components/OraclePanel';
import ChroniclePanel from '../components/ChroniclePanel';
import OracleSlotsPanel from '../components/OracleSlotsPanel';
import OracleCardDrawer from '../components/OracleCardDrawer';
import DimOverlay from '../components/DimOverlay';
import CastOracleCTA from '../components/CastOracleCTA';
import CastingBackButton from '../components/CastingBackButton';
import StatusPanelModal from '../components/StatusPanelModal';
import ProcessingIndicator from '../components/ProcessingIndicator';
import RestartConfirmModal from '../components/RestartConfirmModal';
import DemoExamplesTrigger from '../components/DemoExamplesTrigger';
import './GameScreen.css';

export default function GameScreen() {
  return (
    <div className="game-screen">
      <DimOverlay />
      <CastingBackButton />
      <GameTopBar />
      <main className="game-screen__main">
        <VillagerPanel />
        <div className="game-screen__world-wrap">
          <WorldPanel />
          <OracleChatLog />
        </div>
        <OraclePanel />
      </main>
      <ChroniclePanel />
      <ProcessingIndicator />
      <OracleCardDrawer />
      <OracleSlotsPanel />
      <CastOracleCTA />
      <StatusPanelModal />
      <RestartConfirmModal />
      <DemoExamplesTrigger />
    </div>
  );
}
