import { Fragment, type CSSProperties } from 'react';

/** *Asterisks* set the quieter half of a headline. */
export const headline = (text: string) => text.split('*').map((part, k) => (k % 2 ? <em key={k}>{part}</em> : <Fragment key={k}>{part}</Fragment>));

/** The same, a word at a time, for the scenes: each word rises on its own. */
export const byWord = (text: string) => {
  let n = 0;
  return text.split('*').map((part, k) => {
    const words = part.trim().split(' ').filter(Boolean).flatMap((w) => [
      <span className="w" key={n} style={{ '--i': n++ } as CSSProperties}><span>{w}</span></span>, ' ',
    ]);
    return k % 2 ? <em key={k}>{words}</em> : <Fragment key={k}>{words}</Fragment>;
  });
};
