// `onSlide` runs on every move. `onDone` runs once the user lets go.
export default function Slider({ label, min = 0, max, step, value, color, onSlide, onDone }) {
  const filled = `${((value - min) / (max - min)) * 100}%`;
  return (
    <input
      type="range"
      aria-label={label}
      min={min}
      max={max}
      step={step}
      value={value}
      style={{ "--filled": filled, "--color": color }}
      onChange={(event) => onSlide(Number(event.target.value))}
      onPointerUp={onDone}
      onPointerCancel={onDone}
      onKeyUp={onDone}
      onBlur={onDone}
    />
  );
}
