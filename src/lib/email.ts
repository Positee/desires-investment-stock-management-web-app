export const EMAIL_MAX_LENGTH = 254;

const EMAIL_PATTERN = /^[a-z0-9_%'+-]+(?:\.[a-z0-9_%'+-]+)*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i;

export function findEmailProblem(text: string) {
  const email = text.trim();
  if (email.length > EMAIL_MAX_LENGTH) return `Keep the email under ${EMAIL_MAX_LENGTH} characters.`;
  return EMAIL_PATTERN.test(email) ? undefined : "Enter an email like name@example.com.";
}
