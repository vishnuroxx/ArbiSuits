import { useState, type ChangeEvent } from "react";
import { todayIso } from "../../portfolio/returnsChart";
import { earliestStartDate, isValidStartDate } from "../../portfolio/startDate";
import { usePortfolioStore, useStartDate } from "../../portfolio/store";

/** Lets the user choose the date their portfolio starts on, from ten years ago up to today. */
export default function StartDateField() {
  const startDate = useStartDate();
  const setStartDate = usePortfolioStore((s) => s.setStartDate);
  // What the user is typing while the field is focused. It can be incomplete or out of range, and is
  // only saved once it is a valid date. After the field loses focus it shows the saved date again.
  const [draft, setDraft] = useState<string | null>(null);
  const today = todayIso();

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const value = event.target.value;
    setDraft(value);
    if (isValidStartDate(value, today)) setStartDate(value);
  }

  function handleReset() {
    // Clicking a button does not always blur the input (Safari, Firefox on macOS), so drop the draft here too.
    setDraft(null);
    setStartDate(null);
  }

  return (
    <div className="start-date-field">
      <label htmlFor="portfolio-start-date">Portfolio start date</label>
      <input
        id="portfolio-start-date"
        type="date"
        min={earliestStartDate(today)}
        max={today}
        value={draft ?? startDate ?? today}
        onChange={handleChange}
        onBlur={() => setDraft(null)}
      />
      {startDate && (
        <button type="button" className="btn btn-ghost" onClick={handleReset}>
          Reset to today
        </button>
      )}
    </div>
  );
}
