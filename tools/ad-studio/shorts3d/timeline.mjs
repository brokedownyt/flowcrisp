// Where each spoken line starts. Used by the picture and by the sound, so they cannot drift apart.
export function timeline(words, gaps) {
  let t = gaps.lead; const lines = words.map((l, i) => { const s = t; t = s + l.dur + (gaps.after[i] ?? gaps.std); return { s, e: s + l.dur, words: l.words.map((w, j) => ({ s: s + w.s, e: s + w.e, show: l.show.split(" ")[j] })) }; });
  return { lines, end: t, w: (i, j) => lines[i].words[j].s, we: (i, j) => lines[i].words[j].e };
}
