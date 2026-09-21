import { useState } from "react";
import { submitFeedback } from "../../feedback";
import { toast } from "../Toast";

interface Props {
  setFeedbackOpen: (open: boolean) => void;
}

export default function FeedbackPanel({ setFeedbackOpen }: Props) {
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSending(true);
    try {
      await submitFeedback(feedback.trim());
      toast("Thanks for your feedback!", "success");
      setFeedbackOpen(false);
    } catch (err) {
      console.log(err);
      setError("Couldn't send your feedback. Please try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="login-overlay" onClick={() => setFeedbackOpen(false)}>
      <div
        className="login-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="feedback-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="login-header">
          <h2 id="feedback-title">Send feedback</h2>
          <button
            className="login-close"
            aria-label="Close"
            onClick={() => setFeedbackOpen(false)}
          >
            ✕
          </button>
        </div>

        <form className="login-form" onSubmit={handleSubmit}>
          <label htmlFor="feedback-message">Feedback</label>
          <textarea
            id="feedback-message"
            rows={5}
            required
            maxLength={2000}
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
          />

          {error && (
            <p className="login-error" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="login-submit"
            disabled={sending || feedback.trim() === ""}
          >
            {sending ? <span className="spinner" /> : "Send"}
          </button>
        </form>
      </div>
    </div>
  );
}
