import './UiButton.css';

interface UiButtonProps {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  type?: 'button' | 'submit';
  className?: string;
}

export default function UiButton({
  children,
  onClick,
  disabled = false,
  type = 'button',
  className = '',
}: UiButtonProps) {
  return (
    <button
      type={type}
      className={`ui-button ${className}`.trim()}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
}
