// Makes two answers comparable so small typing differences do not mark a correct answer wrong.
// It ignores: letter case, extra spaces, curly vs straight quotes, "&" vs "and",
// punctuation around the answer ("Tokyo." / "(Tokyo)"), and a leading "the", "a" or "an".
// It does NOT remove accents (so "año" and "ano" stay different, which matters for language decks),
// and it keeps symbols inside or at the start of an answer ("3.14" is not "314", "-5" is not "5", "C++" is not "C").
export const normalizeAnswer = (value) => {
  let text = String(value ?? '')
    .normalize('NFKC') // same letter typed in different ways (for example é) and full-width letters
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\s*&\s*/g, ' and ')
    .replace(/\s+/g, ' ')
    .trim();

  // Remove quotes and brackets at the start, and sentence punctuation at the end
  text = text.replace(/^["'([{]+/, '').replace(/[.,;:!?"')\]}]+$/, '').trim();

  // "the mitochondria" -> "mitochondria" (but a lone "a" stays "a")
  text = text.replace(/^(?:the|a|an)\s+(?=\S)/, '');

  return text;
};

export const answersMatch = (given, expected) => normalizeAnswer(given) === normalizeAnswer(expected);
