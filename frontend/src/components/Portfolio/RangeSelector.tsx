import { RANGE_OPTIONS, type RangeKey } from "../../portfolio/returnsChart";

export interface RangeSelectorProps {
  value: RangeKey;
  onChange: (range: RangeKey) => void;
}

export default function RangeSelector({ value, onChange }: RangeSelectorProps) {
  return (
    <div className="range-selector" role="group" aria-label="Time range">
      {RANGE_OPTIONS.map((option) => (
        <button
          key={option.key}
          type="button"
          className="range-option"
          aria-pressed={option.key === value}
          onClick={() => onChange(option.key)}
        >
          {option.key}
        </button>
      ))}
    </div>
  );
}
