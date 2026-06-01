export default function Slider({
  name,
  min,
  max,
  step,
  data,
  setData,
  field,
  formatter,
}: any) {
  return (
    <div>
      <span>
        {name}: {formatter(data[field])}
      </span>{" "}
      <br />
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
    </div>
  );
}
