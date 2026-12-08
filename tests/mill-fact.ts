const firstProcess = /\bfirst (?:fully|completely|entirely)[ -]automat(?:ed|ic) industrial process\b/i;
const processFirst = /\bfirst industrial process (?:to be|that was|to become) (?:fully|completely|entirely) automated\b/i;

// Normalise the verb once for both active and passive descriptions.
const construction = /\b(?:developed|created|designed|introduced|invented|constructed|completed)\b/gi;
const evansMill = /\bOliver Evans(?:['’]s?| built) (?:[\w-]+ ){0,4}flour[ -]mill\b/i;
const millByEvans = /\bflour[ -]mill,? (?:(?:which |that )?(?:was )?(?:built )?by|of) Oliver Evans\b/i;
const millDate = /\b(?:(?:in|of|during|from) (?:the year )?1785|1785 (?:automatic |automated )?flour[ -]mill)\b|\(1785\)/i;
const qualifier = /\b(?:not|never|neither|among|one of|unrelated to)\b|n['’]t\b/i;

export function containsMillFact(text: string): boolean {
  const plain = text.replace(/\[\d+\]/g, '').replace(/\s+/g, ' ').replace(construction, 'built');
  // Keep dates and claims about neighbouring inventions out of the same match.
  const clauses = plain.split(/[.!?;]+|\b(?:but|while|whereas)\b|\band (?!built\b)/i);
  return clauses.some(clause => {
    const years = clause.match(/\b\d{4}\b/g);
    if (years?.length !== 1 || !millDate.test(clause) || qualifier.test(clause)) return false;

    const subject = clause.replace(/\bin 1785,? /i, '');
    return (evansMill.test(subject) || millByEvans.test(subject))
      && (firstProcess.test(clause) || processFirst.test(clause));
  });
}
