import { useState } from "react";

export default function LandingBody() {
  const [ticker, setTicker] = useState("");

  function handleAnalysis() {
    if (ticker) {
      // to update
      console.log(ticker);
    }
  }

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
          onChange={(e) => setTicker(e.target.value.toUpperCase())}
          onKeyDown={(e) => e.key === "Enter" && handleAnalysis()}
        ></input>
        <button onClick={handleAnalysis} type="submit" className="input-button">
          Analyse
        </button>
      </div>
    </section>
  );
}
