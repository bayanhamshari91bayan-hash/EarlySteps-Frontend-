/** The question, then its written choices: «السؤال. الخيارات: أ، ب، ج». Picture-only choices are skipped. */
export function questionSpeech(
  question: string | null | undefined,
  options: readonly (string | null | undefined)[] = [],
): string {
  const choices = options.map((option) => option?.trim() ?? '').filter(Boolean);
  const parts = [question?.trim() ?? ''];
  if (choices.length > 0) parts.push(`الخيارات: ${choices.join('، ')}`);
  return parts.filter(Boolean).join('. ');
}
