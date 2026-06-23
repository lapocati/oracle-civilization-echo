import bgVillage from '@assets/backgrounds/bg-village.png';
import './WorldPanel.css';

function hideBrokenImage(event: React.SyntheticEvent<HTMLImageElement>) {
  event.currentTarget.dataset.hidden = 'true';
}

export default function WorldPanel() {
  return (
    <section className="world-panel">
      <div className="world-panel__bg">
        <div className="world-panel__bg-placeholder" />
        <img
          src={bgVillage}
          alt=""
          className="world-panel__bg-img"
          onError={hideBrokenImage}
        />
      </div>
      <div className="world-panel__overlay">
        <h2 className="world-panel__title font-title">THE FIRST AGE</h2>
        <p className="world-panel__era font-title">THE AGE OF SETTLEMENT</p>
        <p className="world-panel__subtitle">
          People gather beneath the ancient ring.
        </p>
      </div>
    </section>
  );
}
