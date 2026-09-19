export default function Slider({
  name,
  min,
  max,
  step,
  data,
  setData,
  field,
  formatter,
  hint,
}: any) {
  return (
    <div className="slider">
      <div className="slider-head">
        <span className="slider-name">{name}</span>
        <span className="slider-value">{formatter(data[field])}</span>
      </div>
      <input
        onChange={(e) =>
          setData({ ...data, [field]: parseFloat(e.target.value) })
        }
        type="range"
        min={min}
        max={max}
        step={step}
        value={data[field]}
      />
      {hint && <p className="slider-hint">{hint}</p>}
    </div>
  );
}
