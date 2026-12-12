// Simple lexical overlap only: no NLP, semantic embeddings, or AI.
// A coordinator must review matches; a score is not proof of plagiarism.
const STOP = new Set(('the a an and or but if then is are was were be been being to of in on for with by from as at this that these those it its their our your we they he she i project system application using use based can will should may has have had into').split(' '));
function terms(text) {
  return [...new Set(String(text || '').toLowerCase().match(/[a-z0-9]{3,}/g) || [])].filter(w => !STOP.has(w));
}
function compare(a, b) {
  const A = terms(a), B = terms(b), setB = new Set(B);
  const matches = A.filter(w => setB.has(w));
  const score = A.length + B.length ? (2 * matches.length / (A.length + B.length)) * 100 : 0;
  return { score: Number(score.toFixed(1)), matches };
}
module.exports = { compare };
