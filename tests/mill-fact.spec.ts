import { expect, test } from '@playwright/test';
import { containsMillFact } from './mill-fact';

const claim = 'In 1785, Oliver Evans built a flour mill, the first fully automated industrial process.';

test('Accepts changes in wording, word order, spacing and citations', () => {
  for (const text of [
    claim,
    'A flour mill was constructed in 1785 by Oliver Evans, making it the first completely automated industrial process.',
    'In 1785 Oliver Evans designed and built an automatic flour mill, the first fully automated industrial process.',
    'The first completely automated industrial process was Oliver Evans’s 1785 flour mill.',
    'An automatic flour mill built by Oliver Evans[25] in 1785 became the first industrial process to be fully automated.',
    'A spinning mill opened in 1771.[24] Oliver\nEvans’s flour mill of 1785 was the first entirely automated industrial process.',
  ]) {
    expect(containsMillFact(text), text).toBe(true);
  }
});

test('Rejects unrelated dates, incomplete claims and contradictions', () => {
  for (const text of [
    'A patent was granted in 1785. ' + claim.replace('1785', '1786'),
    claim.replace('1785', '1786') + ' A patent was granted in 1785.',
    claim.replace('1785', '11785'),
    'Oliver Evans built a flour mill serving 1785 people, the first fully automated industrial process.',
    'Oliver Evans’s flour mill[1785] was the first fully automated industrial process.',
    claim.replace('Oliver Evans', 'Richard Arkwright'),
    claim.replace('flour', 'spinning'),
    claim.replace('first', 'second'),
    claim.replace('fully', 'partially'),
    claim.replace('industrial', 'domestic'),
    claim.replace('the first', 'not the first'),
    claim.replace('the first', 'one of the first'),
    claim.replace('1785', '1786, not 1785'),
    claim.replace('1785', '1785 or 1786'),
    claim.replace('built', 'visited'),
    'In 1785 a flour mill was visited by Oliver Evans, who studied the first fully automated industrial process.',
    claim.replace(', the first', ' and a loom was the first'),
    claim.replace(', the first', ', and a loom was the first'),
    'Oliver Evans built a flour mill in 1785 while a loom became the first fully automated industrial process.',
    'Oliver Evans built a flour mill, the first fully automated industrial process, and retired in 1785.',
    'The first fully automated industrial process was unrelated to Oliver Evans’s flour mill of 1785.',
    claim.replace(', the first', '. A loom was the first'),
  ]) {
    expect(containsMillFact(text), text).toBe(false);
  }
});
