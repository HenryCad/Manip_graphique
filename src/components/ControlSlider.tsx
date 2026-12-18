import type { CSSProperties } from 'react';

interface ControlSliderProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  displayValue: string;
  hint: string;
  disabled?: boolean;
  onChange: (value: number) => void;
}

export function ControlSlider({
  id,
  label,
  value,
  min,
  max,
  step,
  displayValue,
  hint,
  disabled = false,
  onChange,
}: ControlSliderProps) {
  const progress = ((value - min) / (max - min)) * 100;

  return (
    <div className={`control-slider${disabled ? ' is-disabled' : ''}`}>
      <div className="control-label-row">
        <label htmlFor={id}>{label}</label>
        <output htmlFor={id}>{displayValue}</output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(Number(event.target.value))}
        style={{ '--range-progress': `${progress}%` } as CSSProperties}
      />
      <p className="control-hint">{hint}</p>
    </div>
  );
}
