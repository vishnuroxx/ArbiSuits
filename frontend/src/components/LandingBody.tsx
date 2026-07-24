import { useState } from "react";

export default function LandingBody({ setTicker, toSpin }: any) {
  const [value, setValue] = useState("");
  return (
    <section className="landing-body">
      <p className="title">PORTFOLIO INTELLIGENCE</p>
      <h1 className="landing-eyebrow">Track. Analyse.</h1>
      <h1 className="optimise-highlight">Optimise.</h1>
      <h1 className="landing-subheading">
        Your edge, <br />
        quantified.
      </h1>

      <p className="landing-description">
        Enter a ticker to pull real-time data and analyse.
      </p>

      <div className="input-row">
        <input
          placeholder="Enter ticker symbol - TSLA, AAPL..."
          value={value}
          onChange={(e) => setValue(e.target.value.toUpperCase())}
          onKeyDown={(e) => e.key === "Enter" && setTicker(value)}
          disabled={toSpin}
        ></input>
        <button
          onClick={() => setTicker(value)}
          type="submit"
          className="input-button"
          disabled={toSpin}
        >
          {toSpin ? <span className="spinner" /> : "Analyse"}
        </button>
      </div>
    </section>
  );
}
