// Sends feedback to a Google Form. The form's public formResponse endpoint sends no CORS
// headers, so the request is fire-and-forget (mode "no-cors"): the browser cannot read the
// reply, and only a network failure surfaces as an error. It deliberately bypasses the axios
// instance in api.tsx, which would attach the API base URL and session cookie.
export async function submitFeedback(feedback: string): Promise<void> {
  const { VITE_FEEDBACK_FORM_URL: formUrl, VITE_FEEDBACK_ENTRY_MESSAGE: messageEntry } =
    import.meta.env;
  if (!formUrl || !messageEntry) {
    throw new Error("Feedback form is not configured (VITE_FEEDBACK_* env vars)");
  }

  await fetch(formUrl.replace(/\/viewform.*$/, "/formResponse"), {
    method: "POST",
    mode: "no-cors",
    body: new URLSearchParams({ [messageEntry]: feedback }),
  });
}
