const COMMON = new Set([
  "password", "password1", "12345678", "123456789", "1234567890", "qwerty",
  "qwerty123", "111111", "123123", "abc123", "iloveyou", "admin", "welcome",
  "monkey", "letmein", "dragon", "football", "000000", "superman", "trustno1", "vincentIsaDummy",
]);

export interface Strength {
  score: number; // 0-4
  label: string;
  hint: string;
}

export function passwordStrength(pw: string): Strength {
  if (!pw) return { score: 0, label: "", hint: "" };
  if (pw.length < 8)
    return { score: 0, label: "Weak", hint: "Use at least 8 characters." };
  if (COMMON.has(pw.toLowerCase()))
    return { score: 0, label: "Weak", hint: "This password is too common." };

  const classes = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((re) =>
    re.test(pw),
  ).length;

  let score = 0;
  if (pw.length >= 12) score++;
  if (pw.length >= 16) score++;
  if (classes >= 2) score++;
  if (classes >= 3) score++;

  const label = ["Very weak", "Weak", "Fair", "Good", "Strong"][score];
  const hint =
    score >= 3
      ? ""
      : pw.length < 12
        ? "Longer is stronger - try 12+ characters or a short passphrase."
        : "Mix in upper/lowercase, numbers, or symbols.";
  return { score, label, hint };
}
