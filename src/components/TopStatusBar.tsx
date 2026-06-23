import './TopStatusBar.css';

const BARS = [
  { label: 'HAPPINESS', fill: 80 },
  { label: 'SURVIVAL', fill: 65 },
  { label: 'ORDER', fill: 70 },
  { label: 'THOUGHT', fill: 55 },
] as const;

export default function TopStatusBar() {
  return (
    <header className="top-status-bar border-subtle">
      {BARS.map((bar) => (
        <div key={bar.label} className="top-status-bar__item">
          <span className="top-status-bar__label font-title">{bar.label}</span>
          <div className="top-status-bar__track">
            <div
              className="top-status-bar__fill"
              style={{ width: `${bar.fill}%` }}
            />
          </div>
        </div>
      ))}
    </header>
  );
}
