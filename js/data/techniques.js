/**
 * Technique registry — every technique is pure data + two pure functions:
 *   gen(band)  -> a problem guaranteed to fit the technique at that difficulty
 *   (steps are produced alongside the problem, so one engine renders any technique)
 *
 * To add a new technique from a new PDF: append an object here. No engine changes.
 */

import { ri, pad, digitsOf, choice } from '../engine/util.js';

/* ------------------------------------------------------------------ */
/* 1 · Pūraka — Complements & subtraction from a base (Nikhilaṁ)       */
/* ------------------------------------------------------------------ */

function genComplement(band) {
  if (band === 1) {
    const n = ri(1, 9);
    return {
      text: `${n} ⟶ 10`, sub: 'find the complement',
      answer: String(10 - n),
      steps: [
        { label: 'The last from 10', value: `10 − ${n} = ${10 - n}` },
        { label: 'Complement', value: String(10 - n) },
      ],
      canvas: { n, base: 10 },
      ops: { std: 1, vedic: 1 },
    };
  }
  const base = band === 2 ? 100 : band === 3 ? 1000 : choice([1000, 10000]);
  const lo = base / 10 + 1, hi = base - 1;
  let n = ri(lo, hi);
  while (n % 10 === 0) n = ri(lo, hi);
  const ds = digitsOf(n);
  const steps = ds.map((d, i) =>
    i < ds.length - 1
      ? { label: `${d} from 9`, value: `9 − ${d} = ${9 - d}` }
      : { label: `last digit ${d} from 10`, value: `10 − ${d} = ${10 - d}` });
  steps.push({ label: 'Read the answer', value: String(base - n) });
  const isSub = band === 4;
  return {
    text: isSub ? `${base} − ${n}` : `${n} ⟶ ${base}`,
    sub: isSub ? 'all from 9, the last from 10' : `find the complement to ${base}`,
    answer: String(base - n),
    steps,
    traps: [
      { v: String(base - n - 1), why: 'You took the LAST digit from 9 as well — the last one comes from 10.' },
      { v: String(base - n + 9), why: 'The first digit came from 10 — only the last digit does; the rest bow to 9.' },
    ],
    canvas: { n, base },
    ops: { std: ds.length * 2 + 1, vedic: ds.length },
  };
}

/* ------------------------------------------------------------------ */
/* 2 · Multiplication near a base (Nikhilaṁ)                           */
/* ------------------------------------------------------------------ */

function genNearBase(band) {
  if (band === 1 || band === 2) {
    const below = band === 1;
    const a = below ? ri(91, 99) : ri(101, 109);
    const b = below ? ri(91, 99) : ri(101, 109);
    const d1 = a - 100, d2 = b - 100; // signed deviations
    const left = a + d2;
    const right = d1 * d2;
    return {
      text: `${a} × ${b}`, sub: 'base 100',
      answer: String(a * b),
      steps: [
        { label: 'Deviations from 100', value: `${a} → ${sgn(d1)},  ${b} → ${sgn(d2)}` },
        { label: 'Cross — add either deviation to the other number', value: `${a} ${d2 < 0 ? '−' : '+'} ${Math.abs(d2)} = ${left}` },
        { label: 'Multiply the deviations', value: `${sgn(d1)} × ${sgn(d2)} = ${right}` },
        { label: 'Join (two digits on the right)', value: `${left} | ${pad(right, 2)} → ${a * b}` },
      ],
      traps: [
        { v: String(left * 100 + Math.abs(d1 + d2)), why: 'You ADDED the deviations — the right part is their PRODUCT.' },
        { v: String(left * 10 + Math.abs(right)), why: 'The right part must occupy two full digits — pad it with a zero.' },
      ].filter(t => t.v !== String(a * b)),
      canvas: { a, b, base: 100 },
      ops: { std: 8, vedic: 3 },
    };
  }
  if (band === 3) {
    const a = ri(975, 998), b = ri(975, 998);
    const d1 = 1000 - a, d2 = 1000 - b;
    const left = a - d2;
    return {
      text: `${a} × ${b}`, sub: 'base 1000',
      answer: String(a * b),
      steps: [
        { label: 'Deficits from 1000', value: `${a} → −${d1},  ${b} → −${d2}` },
        { label: 'Cross-subtract', value: `${a} − ${d2} = ${left}` },
        { label: 'Multiply the deficits', value: `${d1} × ${d2} = ${d1 * d2}` },
        { label: 'Join (three digits on the right)', value: `${left} | ${pad(d1 * d2, 3)} → ${a * b}` },
      ],
      canvas: { a, b, base: 1000 },
      ops: { std: 12, vedic: 3 },
    };
  }
  // band 4 — one above, one below 100 (vinculum)
  const a = ri(101, 108), b = ri(93, 99);
  const s = a - 100, d = 100 - b;
  const left = a + b - 100;
  const ans = a * b;
  return {
    text: `${a} × ${b}`, sub: 'base 100 — one above, one below',
    answer: String(ans),
    steps: [
      { label: 'Deviations from 100', value: `${a} → +${s},  ${b} → −${d}` },
      { label: 'Cross', value: `${a} − ${d} = ${left}  (or ${b} + ${s})` },
      { label: 'Multiply the deviations', value: `+${s} × −${d} = −${s * d}` },
      { label: 'A negative right part borrows 1 from the left', value: `${left} | −${pad(s * d, 2)} = ${left - 1} | ${pad(100 - s * d, 2)} → ${ans}` },
    ],
    canvas: { a, b, base: 100 },
    ops: { std: 8, vedic: 4 },
  };
}

const sgn = (x) => (x >= 0 ? `+${x}` : `−${Math.abs(x)}`);

/* ------------------------------------------------------------------ */
/* 3 · The Eleven Pattern (Ūrdhva-tiryagbhyām, special case)           */
/* ------------------------------------------------------------------ */

function elevenSteps(a, mult) {
  // generic neighbour-sum expansion with carries, for ×11 and ×111
  const ds = digitsOf(a);
  const reps = mult === 11 ? 2 : 3; // window size
  const cols = ds.length + reps - 1;
  const raw = [];
  for (let c = 0; c < cols; c++) {
    let s = 0;
    for (let k = 0; k < reps; k++) {
      const idx = c - k;
      if (idx >= 0 && idx < ds.length) s += ds[idx];
    }
    raw.push(s);
  }
  const steps = [];
  steps.push({ label: 'Spread the digits apart', value: ds.join(' · ') });
  const windows = raw.map((s, c) => {
    const parts = [];
    for (let k = 0; k < reps; k++) {
      const idx = c - k;
      if (idx >= 0 && idx < ds.length) parts.unshift(ds[idx]);
    }
    return { parts, s };
  });
  steps.push({
    label: mult === 11 ? 'Each answer digit = digit + neighbour' : 'Each answer digit = sum of a sliding window of 3',
    value: windows.map(w => (w.parts.length > 1 ? `(${w.parts.join('+')})` : `${w.parts[0]}`)).join(' '),
  });
  const hasCarry = raw.some(s => s > 9);
  if (hasCarry) steps.push({ label: 'Resolve carries right → left', value: `${raw.join(' | ')} → ${a * mult}` });
  steps.push({ label: 'Answer', value: String(a * mult) });
  return steps;
}

function elevenTraps(a, mult) {
  // classic slip: writing the raw neighbour-sums without carrying
  const ds = digitsOf(a);
  const reps = mult === 11 ? 2 : 3;
  const cols = ds.length + reps - 1;
  let concat = '';
  for (let c = 0; c < cols; c++) {
    let s = 0;
    for (let k = 0; k < reps; k++) { const i = c - k; if (i >= 0 && i < ds.length) s += ds[i]; }
    concat += String(s);
  }
  return concat !== String(a * mult)
    ? [{ v: concat, why: 'A handshake passed 9 — its ten must CARRY into the digit on the left.' }]
    : [];
}

function genEleven(band) {
  let a, mult = 11;
  if (band === 1) { // no carries
    do { a = ri(12, 81); } while (a % 10 + Math.floor(a / 10) > 9);
  } else if (band === 2) { // guaranteed carry
    do { a = ri(19, 99); } while (a % 10 + Math.floor(a / 10) < 10);
  } else if (band === 3) {
    a = ri(112, 989);
  } else {
    if (Math.random() < 0.5) { a = ri(12, 98); mult = 111; }
    else { a = ri(1023, 9876); mult = 11; }
  }
  return {
    text: `${a} × ${mult}`, sub: null,
    answer: String(a * mult),
    steps: elevenSteps(a, mult),
    traps: elevenTraps(a, mult),
    canvas: { a, mult },
    ops: { std: digitsOf(a).length * 2 + 2, vedic: digitsOf(a).length + 1 },
  };
}

/* ------------------------------------------------------------------ */
/* 4 · Squares ending in 5 (Ekādhikena Pūrveṇa)                        */
/* ------------------------------------------------------------------ */

function genSquare5(band) {
  const head =
    band === 1 ? ri(1, 9) :
    band === 2 ? ri(10, 19) :
    band === 3 ? ri(20, 49) : ri(50, 99);
  const n = head * 10 + 5;
  return {
    text: `${n}²`, sub: null,
    answer: String(n * n),
    steps: [
      { label: 'The part before the 5', value: String(head) },
      { label: 'Multiply by one more than it', value: `${head} × ${head + 1} = ${head * (head + 1)}` },
      { label: 'Append 25', value: `${head * (head + 1)} | 25 → ${n * n}` },
    ],
    traps: [
      { v: `${head * head}25`, why: `You multiplied ${head} by ITSELF — Ekādhikena says one MORE: ${head} × ${head + 1}.` },
      { v: String(head * (head + 1)), why: 'Don’t forget to append the 25 — every such square ends in 25.' },
    ],
    canvas: { n },
    ops: { std: 9, vedic: 2 },
  };
}

/* ------------------------------------------------------------------ */
/* 5 · Multiplying by all-nines (Ekanyūnena Pūrveṇa)                   */
/* ------------------------------------------------------------------ */

function genNines(band) {
  let a, nines;
  if (band === 1) { a = ri(12, 99); nines = 99; }
  else if (band === 2) { a = ri(102, 999); nines = 999; }
  else if (band === 3) { a = ri(12, 99); nines = 999; }
  else { a = ri(1002, 9999); nines = 9999; }
  const base = nines + 1;
  const left = a - 1;
  const right = base - a;
  const w = String(nines).length;
  return {
    text: `${a} × ${nines}`, sub: null,
    answer: String(a * nines),
    steps: [
      { label: 'Left part — one less than the number', value: `${a} − 1 = ${left}` },
      { label: `Right part — its complement to ${base} (Nikhilaṁ)`, value: `${base} − ${a} = ${right}` },
      { label: 'Join', value: `${left} | ${pad(right, w)} → ${a * nines}` },
    ],
    traps: [
      { v: `${a}${pad(right, w)}`, why: `The left part is one LESS than ${a} — Ekanyūnena Pūrveṇa.` },
      { v: `${left}${pad(base - left, w)}`, why: `The right part is the complement of ${a} itself, not of ${left}.` },
    ],
    canvas: { n: a, base, mode: 'nines' },
    ops: { std: String(a).length * w + w, vedic: 2 },
  };
}

/* ------------------------------------------------------------------ */
/* 6 · Last digits sum to 10, same start (Antyayordaśake’pi)           */
/* ------------------------------------------------------------------ */

function genAntyayor(band) {
  const p =
    band === 1 ? ri(1, 4) :
    band === 2 ? ri(5, 9) :
    band === 3 ? ri(10, 19) : ri(20, 39);
  let d1 = ri(1, 9);
  if (d1 === 5) d1 = choice([1, 2, 3, 4, 6, 7, 8, 9]); // ending-5 pairs belong to the squares technique
  const d2 = 10 - d1;
  const a = p * 10 + d1, b = p * 10 + d2;
  return {
    text: `${a} × ${b}`, sub: 'same start · last digits make 10',
    answer: String(a * b),
    steps: [
      { label: 'Check the form', value: `start ${p} = ${p},  ${d1} + ${d2} = 10 ✓` },
      { label: 'Start × one more than itself', value: `${p} × ${p + 1} = ${p * (p + 1)}` },
      { label: 'Multiply the last digits', value: `${d1} × ${d2} = ${d1 * d2}` },
      { label: 'Join (two digits on the right)', value: `${p * (p + 1)} | ${pad(d1 * d2, 2)} → ${a * b}` },
    ],
    traps: [
      { v: `${p * p}${pad(d1 * d2, 2)}`, why: `Start × ITSELF is the slip — it is start × one more: ${p} × ${p + 1}.` },
      { v: `${p * (p + 1)}${d1 * d2}`, why: 'The right part keeps two digits — pad it: ' + pad(d1 * d2, 2) + '.' },
    ].filter(t => t.v !== String(a * b)),
    canvas: { a, b },
    ops: { std: 8, vedic: 2 },
  };
}

/* ------------------------------------------------------------------ */
/* 7 · Squaring near a base (Yāvadūnam …Vargaṁ ca Yojayet)             */
/* ------------------------------------------------------------------ */

function genYavadunam(band) {
  let n, base;
  if (band === 1) { n = ri(91, 99); base = 100; }
  else if (band === 2) { n = ri(101, 109); base = 100; }
  else if (band === 3) { n = choice([ri(991, 999), ri(1001, 1012)]); base = 1000; }
  else { n = choice([ri(85, 90), ri(110, 116)]); base = 100; }
  const dev = n - base; // signed
  const left = n + dev;
  const sq = dev * dev;
  const w = String(base).length - 1;
  const carry = sq >= base;
  const steps = [
    { label: `Deviation from ${base}`, value: `${n} → ${sgn(dev)}` },
    { label: 'Lessen (or raise) by that very amount', value: `${n} ${dev < 0 ? '−' : '+'} ${Math.abs(dev)} = ${left}` },
    { label: 'Set up the square of the deviation', value: `${Math.abs(dev)}² = ${sq}` },
  ];
  steps.push(carry
    ? { label: `Right part holds ${w} digits — carry the rest left`, value: `${left} | ${sq} → ${left + Math.floor(sq / base)} | ${pad(sq % base, w)} → ${n * n}` }
    : { label: `Join (${w} digits on the right)`, value: `${left} | ${pad(sq, w)} → ${n * n}` });
  return {
    text: `${n}²`, sub: `base ${base}`,
    answer: String(n * n),
    steps,
    traps: [
      { v: `${left}${sq}`, why: `The square of the deviation must fill ${w} digits — pad or carry it.` },
      { v: `${n + dev > 0 ? n - Math.abs(dev) : n}${pad(sq % base, w)}`, why: 'Lessen (or raise) by the deviation itself before appending its square.' },
    ].filter(t => t.v !== String(n * n)),
    canvas: { a: n, b: n, base },
    ops: { std: 9, vedic: 3 },
  };
}

/* ------------------------------------------------------------------ */


/* ------------------------------------------------------------------ */
/* 8 · Sub-base multiplication near 50 (Ānurūpyeṇa — proportionately)  */
/* ------------------------------------------------------------------ */

function genSubBase(band) {
  // working base 50 = 100/2; keep the cross-sum even so the halving is clean
  let a, b;
  const range = band === 1 ? [46, 49] : band === 2 ? [51, 54] : band === 3 ? [46, 54] : [42, 58];
  do {
    a = ri(range[0], range[1]); b = ri(range[0], range[1]);
  } while ((a + b) % 2 !== 0 || a === 50 || b === 50);
  const d1 = a - 50, d2 = b - 50;
  const cross = a + d2;            // = b + d1
  const half = cross / 2;          // clean by construction
  const right = d1 * d2;           // may be negative when straddling 50 (band 4)
  const ans = a * b;
  const steps = [
    { label: 'Working base 50 = 100 ÷ 2', value: `${a} → ${sgn(d1)},  ${b} → ${sgn(d2)}` },
    { label: 'Cross, as with any base', value: `${a} ${d2 < 0 ? '−' : '+'} ${Math.abs(d2)} = ${cross}` },
    { label: 'The base is HALF of 100 — so halve the cross', value: `${cross} ÷ 2 = ${half} (hundreds)` },
    { label: 'Multiply the deviations', value: `${sgn(d1)} × ${sgn(d2)} = ${right}` },
    right >= 0
      ? { label: 'Join (two digits on the right)', value: `${half} | ${pad(right, 2)} → ${ans}` }
      : { label: 'A negative right part borrows 1 from the left', value: `${half} | ${right} → ${half - 1} | ${pad(100 + right, 2)} → ${ans}` },
  ];
  return {
    text: `${a} × ${b}`, sub: 'working base 50',
    answer: String(ans),
    steps,
    traps: [
      { v: String(cross * 100 + Math.abs(right)), why: 'The base is 50, half of 100 — the cross must be HALVED before joining.' },
      { v: String(half * 100 + Math.abs(d1 + d2)), why: 'You added the deviations — the right part is their product.' },
    ].filter(t => t.v !== String(ans)),
    canvas: { a, b, base: 50 },
    ops: { std: 8, vedic: 4 },
  };
}

/* ------------------------------------------------------------------ */
/* 9 · Ūrdhva-tiryagbhyām — general 2×2 multiplication                 */
/* ------------------------------------------------------------------ */

function genUrdhva(band) {
  const lo = band === 1 ? 12 : band === 2 ? 21 : band === 3 ? 32 : 51;
  const hi = band === 1 ? 31 : band === 2 ? 49 : band === 3 ? 79 : 99;
  let a, b;
  if (band === 1) { // gentle: no carries anywhere
    do {
      a = ri(lo, hi); b = ri(lo, hi);
    } while (
      (a % 10) * (b % 10) > 9 ||
      Math.floor(a / 10) * (b % 10) + (a % 10) * Math.floor(b / 10) > 9 ||
      Math.floor(a / 10) * Math.floor(b / 10) > 9
    );
  } else {
    a = ri(lo, hi); b = ri(lo, hi);
  }
  const [a1, a0] = [Math.floor(a / 10), a % 10];
  const [b1, b0] = [Math.floor(b / 10), b % 10];
  const v0 = a0 * b0;                 // vertical right
  const cr = a1 * b0 + a0 * b1;       // crosswise
  const v2 = a1 * b1;                 // vertical left
  const ans = a * b;
  const noCarryConcat = `${v2}${cr}${v0}`;
  return {
    text: `${a} × ${b}`, sub: 'vertically and crosswise',
    answer: String(ans),
    steps: [
      { label: 'Vertical, right column', value: `${a0} × ${b0} = ${v0}` },
      { label: 'Crosswise, both ways, added', value: `(${a1}×${b0}) + (${a0}×${b1}) = ${cr}` },
      { label: 'Vertical, left column', value: `${a1} × ${b1} = ${v2}` },
      { label: 'Stack with carries, right to left', value: `${v2} | ${cr} | ${v0} → ${ans}` },
    ],
    traps: noCarryConcat !== String(ans)
      ? [{ v: noCarryConcat, why: 'Each slot holds ONE digit — tens must carry leftward through the stack.' }]
      : [],
    canvas: { a, b },
    ops: { std: 10, vedic: 3 },
  };
}

/* ------------------------------------------------------------------ */
/* 10 · Beejank — digit-sum & the nine-check                           */
/* ------------------------------------------------------------------ */

function beejank(n) {
  let s = n;
  while (s > 9) s = digitsOf(s).reduce((x, y) => x + y, 0);
  return s;
}

function genBeejank(band) {
  const n =
    band === 1 ? ri(12, 99) :
    band === 2 ? ri(102, 999) :
    band === 3 ? ri(1002, 9999) : ri(10002, 999999);
  const ds = digitsOf(n);
  const firstSum = ds.reduce((x, y) => x + y, 0);
  const ans = beejank(n);
  const steps = [
    { label: 'Add the digits', value: `${ds.join(' + ')} = ${firstSum}` },
  ];
  if (firstSum > 9) steps.push({ label: 'Still two digits — add again', value: `${digitsOf(firstSum).join(' + ')} = ${beejank(firstSum)}` });
  steps.push({ label: 'Tip — cast out the nines', value: 'Digits making 9 may be struck out first; the Beejank is untouched.' });
  steps.push({ label: 'Beejank', value: String(ans) });
  return {
    text: `${n}`, sub: 'find the Beejank (digit-sum to a single digit)',
    answer: String(ans),
    steps,
    traps: firstSum > 9
      ? [{ v: String(firstSum), why: 'Keep folding — the Beejank is always a SINGLE digit.' }]
      : [],
    canvas: { n },
    ops: { std: String(n).length + 2, vedic: 2 },
  };
}


/* ------------------------------------------------------------------ */
/* Left-to-right addition (foundation skill)                           */
/* ------------------------------------------------------------------ */

function genAdditionLR(band) {
  let nums;
  if (band === 1) nums = [ri(23, 89), ri(23, 89)];
  else if (band === 2) nums = [ri(120, 890), ri(34, 98)];
  else if (band === 3) nums = [ri(234, 876), ri(123, 789)];
  else nums = [ri(34, 98), ri(34, 98), ri(34, 98)];
  const ans = nums.reduce((x, y) => x + y, 0);
  const width = Math.max(...nums.map(n => String(n).length));
  const steps = [];
  let running = 0;
  for (let place = width - 1; place >= 0; place--) {
    const pv = Math.pow(10, place);
    const parts = nums.map(n => (Math.floor(n / pv) % 10) * pv).filter(x => x > 0);
    if (!parts.length) continue;
    const prev = running;
    running += parts.reduce((x, y) => x + y, 0);
    steps.push({
      label: steps.length === 0 ? 'Start at the LEFT — the biggest pieces first' : `Sweep right — add the ${pv}s`,
      value: `${prev ? prev + ' + ' : ''}${parts.join(' + ')} = ${running}`,
    });
  }
  steps.push({ label: 'The total grew as you read', value: String(ans) });
  return {
    text: nums.join(' + '), sub: 'add left to right, the way you read',
    answer: String(ans), steps, traps: [],
    canvas: { nums },
    ops: { std: width * nums.length + 2, vedic: width + 1 },
  };
}

/* ------------------------------------------------------------------ */
/* The Twelve Pattern (Ūrdhva special case)                            */
/* ------------------------------------------------------------------ */

function twelveRaw(a) {
  const ds = digitsOf(a), L = ds.length, raw = [];
  for (let k = 0; k <= L; k++) {
    const dk = k < L ? ds[L - 1 - k] : 0;          // digit at this place
    const dr = k >= 1 ? ds[L - k] : 0;             // its right neighbour
    raw.unshift(2 * dk + dr);
  }
  while (raw.length > 1 && raw[0] === 0) raw.shift();
  return raw;
}

function genTwelve(band) {
  let a;
  if (band === 1) { do { a = ri(12, 44); } while (twelveRaw(a).some(x => x > 9)); }
  else if (band === 2) { do { a = ri(26, 99); } while (!twelveRaw(a).some(x => x > 9)); }
  else if (band === 3) a = ri(112, 989);
  else a = ri(1023, 8765);
  const raw = twelveRaw(a);
  const noCarry = raw.join('');
  const steps = [
    { label: 'Each digit DOUBLES, then greets its right neighbour', value: digitsOf(a).map(d => `(2×${d}+→)`).join(' ') },
    { label: 'The columns, before carrying', value: raw.join(' | ') },
  ];
  if (raw.some(x => x > 9)) steps.push({ label: 'Resolve carries right → left', value: `${raw.join(' | ')} → ${a * 12}` });
  steps.push({ label: 'Answer', value: String(a * 12) });
  const traps = [];
  if (noCarry !== String(a * 12)) traps.push({ v: noCarry, why: 'A column passed 9 — its ten must carry left.' });
  if (String(a * 11) !== String(a * 12)) traps.push({ v: String(a * 11), why: 'You added the neighbour WITHOUT doubling — that is the ELEVEN pattern, not twelve.' });
  return {
    text: `${a} × 12`, sub: null, answer: String(a * 12), steps, traps,
    canvas: { a },
    ops: { std: digitsOf(a).length * 2 + 2, vedic: digitsOf(a).length + 1 },
  };
}

/* ------------------------------------------------------------------ */
/* Duplex squares (Dvandva-yoga of Ūrdhva)                             */
/* ------------------------------------------------------------------ */

function genDuplex(band) {
  if (band <= 3) {
    const n = band === 1 ? ri(21, 49) : band === 2 ? ri(51, 79) : ri(81, 99);
    const a = Math.floor(n / 10), b = n % 10;
    const p2 = a * a, p1 = 2 * a * b, p0 = b * b;
    const noCarry = `${p2}${p1}${p0}`;
    return {
      text: `${n}²`, sub: 'by the duplex', answer: String(n * n),
      steps: [
        { label: `Duplex of the units — D(${b}) = ${b}²`, value: String(p0) },
        { label: `Duplex of the pair — D(${a}${b}) = 2×${a}×${b}`, value: String(p1) },
        { label: `Duplex of the tens — D(${a}) = ${a}²`, value: String(p2) },
        { label: 'Stack with carries, right to left', value: `${p2} | ${p1} | ${p0} → ${n * n}` },
      ],
      traps: noCarry !== String(n * n) ? [{ v: noCarry, why: 'Each duplex slot holds ONE digit — the rest must carry leftward.' }] : [],
      canvas: { a: n, b: n },
      ops: { std: 9, vedic: 3 },
    };
  }
  // band 4 — three digits
  const n = ri(112, 139);
  const [a, b, c] = digitsOf(n);
  const d4 = a * a, d3 = 2 * a * b, d2 = 2 * a * c + b * b, d1 = 2 * b * c, d0 = c * c;
  return {
    text: `${n}²`, sub: 'three-digit duplex', answer: String(n * n),
    steps: [
      { label: 'Duplexes, narrow to wide', value: `D(${c})=${d0} · D(${b}${c})=${d1} · D(${a}${b}${c})=${d2} · D(${a}${b})=${d3} · D(${a})=${d4}` },
      { label: 'Stack with carries', value: `${d4} | ${d3} | ${d2} | ${d1} | ${d0} → ${n * n}` },
    ],
    traps: [],
    canvas: { a: n, b: n },
    ops: { std: 12, vedic: 5 },
  };
}

/* ------------------------------------------------------------------ */
/* Division by nine (and ninety-nine)                                  */
/* ------------------------------------------------------------------ */

function genDiv9(band) {
  if (band === 4) { // ÷99 with digit pairs
    const AB = ri(10, 49), CD = ri(0, 48);
    const dividend = AB * 100 + CD;
    const r = AB + CD;
    return {
      text: `${dividend} ÷ 99`, sub: 'enter the quotient',
      answer: String(AB),
      steps: [
        { label: 'Split into pairs', value: `${AB} | ${pad(CD, 2)}` },
        { label: 'Quotient = the first pair', value: String(AB) },
        { label: 'Remainder = sum of the pairs', value: `${AB} + ${pad(CD, 2)} = ${r}` },
        { label: 'So', value: `${dividend} ÷ 99 = ${AB} remainder ${r}` },
      ],
      traps: String(r) !== String(AB) ? [{ v: String(r), why: 'That is the REMAINDER — the question asks for the quotient.' }] : [],
      canvas: { n: dividend },
      ops: { std: 8, vedic: 2 },
    };
  }
  let d1, d2, d3, dividend, qDigits, r, steps;
  if (band === 1) {
    do { d1 = ri(1, 8); d2 = ri(0, 9); } while (d1 + d2 >= 9);
    dividend = d1 * 10 + d2; qDigits = [d1]; r = d1 + d2;
    steps = [
      { label: 'The first digit IS the quotient', value: String(d1) },
      { label: 'The remainder is the digit sum', value: `${d1} + ${d2} = ${r}` },
      { label: 'So', value: `${dividend} ÷ 9 = ${d1} remainder ${r}` },
    ];
  } else {
    // three digits; band 3 allows one adjustment at the end
    let guard = 0;
    do {
      d1 = ri(1, 4); d2 = ri(0, 4); d3 = ri(0, 9); guard++;
    } while (guard < 99 && (d1 + d2 > 9 || (band === 2 ? d1 + d2 + d3 >= 9 : d1 + d2 + d3 < 9 || d1 + d2 + d3 > 16)));
    dividend = d1 * 100 + d2 * 10 + d3;
    const q1 = d1, q2 = d1 + d2;
    let rr = d1 + d2 + d3;
    let q = q1 * 10 + q2;
    steps = [
      { label: 'First quotient digit = first digit', value: String(q1) },
      { label: 'Next = running sum of digits', value: `${d1} + ${d2} = ${q2}` },
      { label: 'Remainder = sum of ALL digits', value: `${d1} + ${d2} + ${d3} = ${rr}` },
    ];
    if (rr >= 9) {
      q += 1; rr -= 9;
      steps.push({ label: 'Remainder reached 9 — one more for the quotient', value: `quotient ${q1 * 10 + q2} + 1 = ${q}, remainder ${rr}` });
    }
    steps.push({ label: 'So', value: `${dividend} ÷ 9 = ${q} remainder ${rr}` });
    qDigits = [q]; r = rr;
    return {
      text: `${dividend} ÷ 9`, sub: 'enter the quotient',
      answer: String(q), steps,
      traps: String(r) !== String(q) ? [{ v: String(r), why: 'That is the REMAINDER — the question asks for the quotient.' }] : [],
      canvas: { n: dividend },
      ops: { std: 9, vedic: 3 },
    };
  }
  return {
    text: `${dividend} ÷ 9`, sub: 'enter the quotient',
    answer: String(qDigits.join('')), steps,
    traps: String(r) !== qDigits.join('') ? [{ v: String(r), why: 'That is the REMAINDER — the question asks for the quotient.' }] : [],
    canvas: { n: dividend },
    ops: { std: 7, vedic: 2 },
  };
}

/* ------------------------------------------------------------------ */
/* Transpose & divide (Parāvartya Yojayet)                             */
/* ------------------------------------------------------------------ */

function genParavartya(band) {
  const t = band === 1 ? 1 : band === 2 ? 2 : band === 3 ? 3 : choice([1, 2, 3]);
  const divisor = 10 + t;
  let q = 0, dividend = 0, qd = [], guard = 0, ok = false;
  while (!ok && guard++ < 400) {
    q = band === 4 ? ri(102, 304) : ri(12, 78);
    dividend = q * divisor;
    const ds = digitsOf(dividend);
    qd = [ds[0]];
    let valid = qd[0] >= 1 && qd[0] <= 9;
    for (let i = 1; valid && i < ds.length - 1; i++) {
      const v = ds[i] - t * qd[i - 1];
      if (v < 0 || v > 9) { valid = false; break; }
      qd.push(v);
    }
    const rem = valid ? ds[ds.length - 1] - t * qd[qd.length - 1] : -1;
    ok = valid && rem === 0 && Number(qd.join('')) === q;
  }
  if (!ok) { q = 12; dividend = 132; qd = [1, 2]; } // provably clean fallback (132 ÷ 11)
  const tt = (dividend / q) - 10;
  const ds = digitsOf(dividend);
  const colSteps = qd.slice(1).map((v, i) =>
    `${ds[i + 1]} − ${tt}×${qd[i]} = ${v}`);
  return {
    text: `${dividend} ÷ ${10 + tt}`, sub: 'transpose and divide · exact',
    answer: String(q),
    steps: [
      { label: `Transpose the divisor: ${10 + tt} → flag −${tt}`, value: `work with −${tt}` },
      { label: 'Bring down the first digit', value: String(qd[0]) },
      ...(colSteps.length ? [{ label: 'Each next digit: subtract flag × previous quotient digit', value: colSteps.join(' · ') }] : []),
      { label: 'Last column closes at zero — exact division', value: `${ds[ds.length - 1]} − ${tt}×${qd[qd.length - 1]} = 0` },
      { label: 'Quotient', value: String(q) },
    ],
    traps: [],
    canvas: { n: dividend },
    ops: { std: 12, vedic: 4 },
  };
}

/* ------------------------------------------------------------------ */
/* Cubes near a base (Yāvadūnam)                                       */
/* ------------------------------------------------------------------ */

function genCubeNB(band) {
  let n;
  if (band === 1) n = ri(101, 102);
  else if (band === 2) n = ri(103, 105);
  else if (band === 3) n = ri(97, 99);
  else n = choice([ri(94, 96), ri(106, 108)]);
  const d = n - 100;
  const first = n + 2 * d;
  const mid = 3 * d * d;
  const last = d * d * d;
  const ans = n * n * n;
  const steps = [
    { label: 'Deviation from 100', value: `${n} → ${sgn(d)}` },
    { label: 'First part — move TWICE the deviation more', value: `${n} ${d < 0 ? '−' : '+'} ${Math.abs(2 * d)} = ${first}` },
    { label: 'Middle part — thrice the square of the deviation', value: `3 × ${d * d} = ${mid}` },
    { label: 'Last part — the deviation cubed', value: `${sgn(d)}³ = ${last >= 0 ? last : '−' + Math.abs(last)}` },
    { label: 'Join two digits each, carrying or borrowing', value: `${first} | ${mid} | ${last >= 0 ? last : '−' + Math.abs(last)} → ${ans}` },
  ];
  const trapVal = String((n + d) * 10000 + mid * 100 + last);
  return {
    text: `${n}³`, sub: 'base 100', answer: String(ans), steps,
    traps: trapVal !== String(ans) ? [{ v: trapVal, why: 'The first part moves TWICE the deviation — n + 2d, not n + d.' }] : [],
    canvas: { a: n, b: n, base: 100 },
    ops: { std: 18, vedic: 4 },
  };
}

/* ------------------------------------------------------------------ */
/* Square roots of perfect squares                                     */
/* ------------------------------------------------------------------ */

const SQ_END = { 1: [1, 9], 4: [2, 8], 5: [5], 6: [4, 6], 9: [3, 7], 0: [0] };

function genSqRoot(band) {
  let root;
  if (band === 1) root = choice([35, 45, 55, 65, 75, 85, 95]);
  else if (band === 2) { do { root = ri(32, 59); } while (root % 10 === 0 || root % 10 === 5); }
  else if (band === 3) { do { root = ri(61, 98); } while (root % 10 === 0 || root % 10 === 5); }
  else { do { root = ri(102, 148); } while (root % 10 === 0 || root % 10 === 5); }
  const sq = root * root;
  if (band === 1) {
    const h = (root - 5) / 10;
    return {
      text: `√${sq}`, sub: 'a square ending in 25', answer: String(root),
      steps: [
        { label: 'It ends in 25 — strip the 25 away', value: `${sq} → ${h * (h + 1)} | 25` },
        { label: 'What times one-more gives the front?', value: `${h} × ${h + 1} = ${h * (h + 1)}` },
        { label: 'Reverse of Ekādhikena — the root ends in 5', value: `√${sq} = ${root}` },
      ],
      traps: [],
      canvas: { n: sq },
      ops: { std: 10, vedic: 2 },
    };
  }
  const s = String(sq);
  const lead = Number(s.slice(0, s.length - 2));
  const tens = Math.floor(Math.sqrt(lead));
  const cands = SQ_END[sq % 10];
  const unit = root % 10;
  const other = cands.length > 1 ? cands.find(c => c !== unit) : null;
  const pivot = tens * (tens + 1) * 100 * Math.pow(10, s.length - 4 >= 1 ? (s.length - 4) * 0 : 0);
  const steps = [
    { label: 'Pair off the last two digits', value: `${lead} | ${pad(sq % 100, 2)}` },
    { label: `Front part ${lead}: the square just below`, value: `${tens}² = ${tens * tens} ≤ ${lead} → first digit(s) ${tens}` },
    { label: `The ending ${sq % 10} comes from ${cands.join(' or ')}`, value: cands.length > 1 ? `candidates: ${tens}${cands[0]} or ${tens}${cands[1]}` : `it must be ${tens}${cands[0]}` },
  ];
  if (cands.length > 1) steps.push({
    label: `Compare with ${tens}×${tens + 1} = ${tens * (tens + 1)}`,
    value: `${lead} ${lead <= tens * (tens + 1) ? '≤' : '>'} ${tens * (tens + 1)} → take the ${lead <= tens * (tens + 1) ? 'smaller' : 'larger'}: ${root}`,
  });
  steps.push({ label: 'Root', value: String(root) });
  return {
    text: `√${sq}`, sub: 'a perfect square', answer: String(root), steps,
    traps: other !== null && other !== undefined ? [{ v: String(tens * 10 + other), why: `Two digits square to that ending — compare the front with ${tens}×${tens + 1} to pick the nearer.` }] : [],
    canvas: { n: sq },
    ops: { std: 14, vedic: 3 },
  };
}

/* ------------------------------------------------------------------ */
/* Cube roots at sight (perfect cubes)                                 */
/* ------------------------------------------------------------------ */

const CUBE_END = { 0: 0, 1: 1, 2: 8, 3: 7, 4: 4, 5: 5, 6: 6, 7: 3, 8: 2, 9: 9 };

function genCubeRoot(band) {
  let root;
  if (band === 1) root = ri(11, 25);
  else if (band === 2) root = ri(26, 50);
  else if (band === 3) root = ri(51, 99);
  else root = ri(101, 125);
  while (root % 10 === 0) root++;
  const cube = root ** 3;
  const s = String(cube);
  const lastGroup = s.slice(-3);
  const lead = Number(s.slice(0, -3));
  const unit = CUBE_END[cube % 10];
  let tens = 1; while ((tens + 1) ** 3 <= lead) tens++;
  const rawTrap = String(Math.floor(root / 10) * 10 + (cube % 10));
  return {
    text: `∛${cube}`, sub: 'a perfect cube, read at sight', answer: String(root),
    steps: [
      { label: 'Split off the last three digits', value: `${lead} | ${lastGroup}` },
      { label: `Cubes end uniquely — ${cube % 10} can only come from ${unit}`, value: `last digit ${unit}` },
      { label: `Front part ${lead}: the cube just below`, value: `${tens}³ = ${tens ** 3} ≤ ${lead} → ${tens}` },
      { label: 'Read the root', value: `∛${cube} = ${root}` },
    ],
    traps: rawTrap !== String(root) && CUBE_END[cube % 10] !== cube % 10
      ? [{ v: rawTrap, why: `The cube ENDS in ${cube % 10}, but only ${unit}³ ends so — use the cube-ending map.` }]
      : [],
    canvas: { n: cube },
    ops: { std: 20, vedic: 3 },
  };
}


/* ------------------------------------------------------------------ */
/* Subtraction by completion (Pūraṇāpūraṇābhyām)                       */
/* ------------------------------------------------------------------ */

function genSubComplete(band) {
  let a, b, round;
  if (band === 1) { b = ri(2, 4) * 10 + ri(6, 9); a = ri(b + 5, 99); round = Math.ceil(b / 10) * 10; }
  else if (band === 2) { b = ri(91, 99); a = ri(b + 5, 480); round = 100; }
  else if (band === 3) { b = ri(2, 8) * 100 + ri(91, 99); a = ri(b + 8, 1900); round = Math.ceil(b / 100) * 100; }
  else { b = ri(1, 8) * 1000 + ri(990, 999); a = ri(b + 10, 19000); round = Math.ceil(b / 1000) * 1000; }
  const def = round - b;
  const ans = a - b;
  return {
    text: `${a} − ${b}`, sub: 'complete the whole, then give back',
    answer: String(ans),
    steps: [
      { label: `Round ${b} up to a whole`, value: `${b} → ${round}  (it is ${def} short)` },
      { label: 'Subtract the easy round number', value: `${a} − ${round} = ${a - round}` },
      { label: 'Give back what you over-took', value: `${a - round} + ${def} = ${ans}` },
      { label: 'Answer', value: String(ans) },
    ],
    traps: [
      { v: String(a - round), why: `You stopped after subtracting ${round} — give back the ${def} you over-removed.` },
      { v: String(ans - 2 * def), why: 'You subtracted the deficiency instead of adding it back.' },
    ].filter(t => t.v !== String(ans)),
    canvas: { n: a },
    ops: { std: String(a).length * 2, vedic: 2 },
  };
}

/* ------------------------------------------------------------------ */
/* Multiply by 5, 25, 50 (doubling & halving family)                  */
/* ------------------------------------------------------------------ */

function genMul5(band) {
  let n, m;
  if (band === 1) { m = 5; n = ri(12, 99); }
  else if (band === 2) { m = 5; n = ri(120, 989); }
  else if (band === 3) { m = 50; n = ri(14, 240); }
  else { m = 25; n = ri(16, 480); }
  const tenPow = m === 25 ? 100 : (m === 50 ? 100 : 10);
  const div = m === 25 ? 4 : 2;
  const lifted = n * tenPow;
  const ans = n * m;
  return {
    text: `${n} × ${m}`, sub: m === 5 ? '5 = 10 ÷ 2' : m === 50 ? '50 = 100 ÷ 2' : '25 = 100 ÷ 4',
    answer: String(ans),
    steps: [
      { label: `Lift to the round number`, value: `${n} × ${tenPow} = ${lifted}` },
      { label: `Now share it down`, value: `${lifted} ÷ ${div} = ${ans}` },
      { label: 'Answer', value: String(ans) },
    ],
    traps: [
      { v: String(lifted), why: `You stopped at ×${tenPow} — still divide by ${div}.` },
    ],
    canvas: { n },
    ops: { std: 6, vedic: 2 },
  };
}

/* ------------------------------------------------------------------ */
/* The Teens — ×13 to ×19 (Ūrdhva-tiryagbhyām special case)           */
/* ------------------------------------------------------------------ */

function teenCols(n, k) {
  const d = digitsOf(n), L = d.length;
  const cols = [d[0]];
  for (let j = 1; j < L; j++) cols.push(k * d[j - 1] + d[j]);
  cols.push(k * d[L - 1]);
  return cols;
}

function genTeens(band) {
  let n, k;
  if (band === 1) { k = ri(3, 4); do { n = ri(11, 41); } while (teenCols(n, k).some(c => c > 9)); }
  else if (band === 2) { k = ri(3, 9); n = ri(13, 99); }
  else if (band === 3) { k = ri(3, 9); n = ri(112, 989); }
  else { k = ri(3, 9); n = ri(1123, 9899); }
  const mult = 10 + k;
  const cols = teenCols(n, k);
  const noCarry = cols.join('');
  const ans = n * mult;
  const steps = [
    { label: `Multiply each digit by ${k}, add its left neighbour`, value: digitsOf(n).map(x => `${k}×${x}`).join('  ') },
    { label: 'The columns, before carrying', value: cols.join(' | ') },
  ];
  if (cols.some(c => c > 9)) steps.push({ label: 'Resolve carries, right → left', value: `${cols.join(' | ')} → ${ans}` });
  steps.push({ label: 'Answer', value: String(ans) });
  return {
    text: `${n} × ${mult}`, sub: 'vertically and crosswise',
    answer: String(ans), steps,
    traps: noCarry !== String(ans) ? [{ v: noCarry, why: 'A column passed 9 — its ten must carry to the left.' }] : [],
    canvas: { a: n, mult },
    ops: { std: digitsOf(n).length * 2 + 1, vedic: digitsOf(n).length + 1 },
  };
}

/* ------------------------------------------------------------------ */
/* Squaring near fifty (working base 50)                               */
/* ------------------------------------------------------------------ */

function genSquare50(band) {
  let n;
  if (band === 1) { do { n = ri(46, 54); } while (n === 50); }
  else if (band === 2) { do { n = ri(41, 59); } while (n === 50 || n % 10 === 5); }
  else { do { n = ri(36, 64); } while (n === 50 || n % 10 === 5); }
  if (band === 4) { do { n = choice([ri(33, 45), ri(55, 67)]); } while (n % 10 === 5); }
  const dev = n - 50;
  const left = 25 + dev;
  const sq = dev * dev;
  const carry = sq >= 100;
  const ans = n * n;
  const steps = [
    { label: 'Deviation from 50', value: `${n} → ${sgn(dev)}` },
    { label: 'Left part — 25 plus the deviation', value: `25 ${dev < 0 ? '−' : '+'} ${Math.abs(dev)} = ${left}` },
    { label: 'Right part — the deviation squared', value: `${Math.abs(dev)}² = ${sq}` },
    carry
      ? { label: 'Right part overflows — carry into the left', value: `${left} | ${sq} → ${left + Math.floor(sq / 100)} | ${pad(sq % 100, 2)} → ${ans}` }
      : { label: 'Join (two digits on the right)', value: `${left} | ${pad(sq, 2)} → ${ans}` },
  ];
  return {
    text: `${n}²`, sub: 'working base 50', answer: String(ans), steps,
    traps: [
      { v: `${left}${pad(sq, 2)}`.length > String(ans).length ? `${left}${sq}` : `${50 + 2 * dev}${pad(sq, 2)}`,
        why: 'The left part is 25 ± the deviation, not 50 ± it.' },
    ].filter(t => t.v !== String(ans)),
    canvas: { a: n, b: n, base: 50 },
    ops: { std: 9, vedic: 3 },
  };
}

/* ------------------------------------------------------------------ */
/* General cubing of any 2-digit number (Ānurūpyeṇa)                  */
/* ------------------------------------------------------------------ */

function genCubeGeneral(band) {
  let n;
  if (band === 1) n = ri(11, 19);
  else if (band === 2) n = ri(21, 39);
  else if (band === 3) n = ri(41, 69);
  else n = ri(71, 99);
  const a = Math.floor(n / 10), b = n % 10;
  const gp = [a * a * a, a * a * b, a * b * b, b * b * b];
  const cols = [gp[0], 3 * a * a * b, 3 * a * b * b, gp[3]];
  const ans = n * n * n;
  let joinVal = 0; for (const c of cols) joinVal = joinVal * 10 + c;
  const noDouble = (() => { let v = 0; for (const c of gp) v = v * 10 + c; return String(v); })();
  return {
    text: `${n}³`, sub: 'by the geometric ratio', answer: String(ans),
    steps: [
      { label: `Geometric row — start a³, keep ×(${b}/${a})`, value: `${gp[0]} · ${gp[1]} · ${gp[2]} · ${gp[3]}` },
      { label: 'Double the middle two', value: `${gp[1]}→${2 * gp[1]},  ${gp[2]}→${2 * gp[2]}` },
      { label: 'Add the rows into four columns', value: `${cols[0]} | ${cols[1]} | ${cols[2]} | ${cols[3]}` },
      { label: 'Carry right → left', value: `→ ${ans}` },
    ],
    traps: noDouble !== String(ans) ? [{ v: noDouble, why: 'You skipped doubling the middle two terms before adding.' }] : [],
    canvas: { a: n, b: n },
    ops: { std: 20, vedic: 4 },
  };
}

export const TECHNIQUES = [
  {
    id: 'complements',
    order: 3,
    title: 'The Complement',
    subtitle: 'How far to the base — the seed of everything',
    sutraId: 'nikhilam',
    color: '#0e9488',
    scene: 'complement',
    blurb: 'Every digit bows to 9, the last to 10. Master the gap and subtraction disappears.',
    bands: [
      { label: 'Base 10', target: 3.5 },
      { label: 'Base 100', target: 6 },
      { label: 'Base 1000', target: 9 },
      { label: 'Subtraction', target: 10 },
    ],
    gen: genComplement,
    learn: [
      {
        h: 'The gap, not the number',
        p: ['Vedic arithmetic constantly asks one question: <strong>how far is this number from its base</strong> — 10, 100, 1000? That distance is the complement (pūraka).',
            'The sūtra gives the whole rule in seven words: take <strong>all digits from 9, and the last from 10</strong>. No borrowing, ever.'],
        worked: ['100 − 67', '6→<span class="hl">3</span> (from 9) · 7→<span class="hl">3</span> (from 10)', '= <span class="hl">33</span>'],
      },
      {
        h: 'Why it works',
        p: ['100 = 99 + 1. Subtracting from 99 never needs a borrow — every digit of 99 is already the biggest. So we take each digit from 9, and hand the spare 1 to the last digit, which is taken from 10 instead.'],
        why: 'base − n = (base − 1 − n) + 1 : every column subtracts from 9 without borrowing; the final +1 turns the last 9 into a 10.',
      },
      {
        h: 'The same move at any scale',
        p: ['1000 − 478: take 4 and 7 from 9, the 8 from 10 → <strong>522</strong>. Ten thousand, a million — the rule never changes, the number just gets longer.',
            'This single reflex powers near-base multiplication, all-nines multiplication and lightning subtraction. It is the first muscle to build.'],
        worked: ['1000 − 478', '4→<span class="hl">5</span> · 7→<span class="hl">2</span> · 8→<span class="hl">2</span>', '= <span class="hl">522</span>'],
      },
    ],
  },

  {
    id: 'nearbase-mult',
    order: 11,
    title: 'Multiplication Near a Base',
    subtitle: 'Two numbers hugging 100 multiply themselves',
    sutraId: 'nikhilam',
    color: '#3b82f6',
    scene: 'nearbase',
    blurb: '97 × 96 in one breath: cross-subtract, multiply the deficits, done.',
    bands: [
      { label: 'Below 100', target: 8 },
      { label: 'Above 100', target: 8 },
      { label: 'Base 1000', target: 12 },
      { label: 'Across 100', target: 14 },
    ],
    gen: genNearBase,
    learn: [
      {
        h: 'Numbers that lean on a base',
        p: ['97 is 100 minus 3. 96 is 100 minus 4. The sūtra says: stop multiplying the numbers — <strong>multiply their shadows</strong>.',
            'Write each deficit beside its number. Then two moves: <strong>cross-subtract</strong> either deficit from the other number for the left part, and <strong>multiply the two deficits</strong> for the right part.'],
        worked: ['97 × 96', '(97−4) <span class="op">|</span> (3×4)', '= 93 <span class="op">|</span> 12 = <span class="hl">9312</span>'],
      },
      {
        h: 'Why it works',
        p: ['Call the deficits a and b. Then (100−a)(100−b) = 100(100−a−b) + ab. The bracket is exactly the cross-subtraction; ab is the deficit product sitting in the last two digit places.'],
        why: '(100−a)(100−b) = 100·(100−a−b) + a·b — the algebra is two lines; the habit is two seconds.',
      },
      {
        h: 'Above the base, and across it',
        p: ['Numbers just above 100 work identically with surpluses: 104 × 103 → (104+3) | (4×3) = <strong>10712</strong>.',
            'One above and one below gives a negative right part — borrow one from the left: 104 × 97 = 101 | −12 = 100 | 88 = <strong>10088</strong>. Near 1000, keep three digits on the right. The base is a choice, not a rule.'],
        worked: ['104 × 103', '(104+3) <span class="op">|</span> (4×3)', '= <span class="hl">10712</span>'],
      },
    ],
  },

  {
    id: 'eleven',
    order: 6,
    title: 'The Eleven Pattern',
    subtitle: 'Digits greet their neighbours',
    sutraId: 'antyayoreva',
    sutraNote: 'Per the Anaadi lesson text, ×11 is governed by Antyayoreva (“only the last terms”): keep the end digits, sum the neighbours into the middle. It can also be derived as the simplest case of Ūrdhva-tiryagbhyām.',
    color: '#8b5cf6',
    scene: 'eleven',
    blurb: 'To multiply by 11, open the number and let each pair of neighbours shake hands.',
    bands: [
      { label: 'Gentle', target: 4 },
      { label: 'Carries', target: 6 },
      { label: '3 digits', target: 9 },
      { label: '× 111', target: 14 },
    ],
    gen: genEleven,
    learn: [
      {
        h: 'Open the number',
        p: ['To multiply 53 by 11, slide the 5 and the 3 apart and drop their sum in between: 5, <strong>5+3</strong>, 3 → <strong>583</strong>.',
            'That is the whole technique. Each digit of the answer is a digit of the original plus its right-hand neighbour — which is exactly what “vertically and crosswise” produces when one number is 11.'],
        worked: ['53 × 11', '5 <span class="op">·</span> (5+3) <span class="op">·</span> 3', '= <span class="hl">583</span>'],
      },
      {
        h: 'When neighbours overflow',
        p: ['If a pair sums past 9, the ten carries left, exactly as in column addition: 87 × 11 → 8, (8+7)=15, 7 → carry → <strong>957</strong>.',
            'Longer numbers change nothing: every digit still greets only its immediate neighbour. 435 × 11 → 4, 4+3, 3+5, 5 → <strong>4785</strong>.'],
        worked: ['87 × 11', '8 <span class="op">·</span> 15 <span class="op">·</span> 7 → carry', '= <span class="hl">957</span>'],
      },
      {
        h: 'And 111, and beyond',
        p: ['×111 widens the handshake to a sliding window of three neighbours. The pattern family is one face of <strong>Ūrdhva-tiryagbhyām</strong>, the general crosswise multiplication that handles any two numbers.'],
        why: '53 × 11 = 53 × (10 + 1) = 530 + 53 — the shift-and-add is what makes each digit meet its neighbour.',
      },
    ],
  },

  {
    id: 'square5',
    order: 9,
    title: 'Squares Ending in 5',
    subtitle: 'One more than the one before',
    sutraId: 'ekadhikena',
    color: '#f59e0b',
    scene: 'areamodel',
    blurb: '75² in a heartbeat: 7×8 then 25. The most famous two seconds in Vedic maths.',
    bands: [
      { label: '15–95', target: 4 },
      { label: '105–195', target: 6 },
      { label: 'to 495', target: 9 },
      { label: 'to 995', target: 12 },
    ],
    gen: genSquare5,
    learn: [
      {
        h: 'The two-second square',
        p: ['Take 75². The part before the 5 is 7. Multiply it by <strong>one more than itself</strong> — 7 × 8 = 56 — and append 25.',
            '75² = <strong>5625</strong>. Always. The right part of such a square is always 25, and the left part is always n(n+1).'],
        worked: ['75²', '7×8 <span class="op">|</span> 25', '= <span class="hl">5625</span>'],
      },
      {
        h: 'Why it works',
        p: ['A number ending in 5 is 10n + 5. Square it: 100n² + 100n + 25 = 100·n(n+1) + 25. The n(n+1) lands in the hundreds, the 25 sits at the end — no overlap, no carrying.'],
        why: '(10n+5)² = 100·n(n+1) + 25.',
      },
      {
        h: 'It scales without mercy',
        p: ['605²: 60 × 61 = 3660, append 25 → <strong>366025</strong>. The “one more” multiplication grows, but the structure never changes — which is why exam-takers drill this to a reflex.'],
        worked: ['605²', '60×61 <span class="op">|</span> 25', '= <span class="hl">366025</span>'],
      },
    ],
  },

  {
    id: 'nines',
    order: 15,
    title: 'Multiplying by All-Nines',
    subtitle: 'One less, then the complement',
    sutraId: 'ekanyunena',
    color: '#ec4899',
    scene: 'complement',
    blurb: '87 × 99: write one-less on the left, the complement on the right. Two thoughts, done.',
    bands: [
      { label: '× 99', target: 6 },
      { label: '× 999', target: 9 },
      { label: 'short × 999', target: 10 },
      { label: '× 9999', target: 12 },
    ],
    gen: genNines,
    learn: [
      {
        h: 'Nines love company',
        p: ['87 × 99. Left part: <strong>one less</strong> than 87 → 86. Right part: the <strong>complement</strong> of 87 to 100 → 13. Answer: <strong>8613</strong>.',
            'Two sūtras shake hands here: Ekanyūnena Pūrveṇa gives the left part, Nikhilaṁ gives the right.'],
        worked: ['87 × 99', '(87−1) <span class="op">|</span> (100−87)', '= 86 <span class="op">|</span> 13 = <span class="hl">8613</span>'],
      },
      {
        h: 'Why it works',
        p: ['87 × 99 = 87 × 100 − 87 = 8700 − 87. Taking 87 from 8700: the hundreds drop by 1 (→ 86), and what remains of the subtraction is precisely the complement of 87.'],
        why: 'a × 99 = 100(a−1) + (100−a).',
      },
      {
        h: 'More nines, same song',
        p: ['456 × 999 = 455 | 544 → <strong>455544</strong>. With 45 × 999, pad the complement to three digits: 44 | 955 → <strong>44955</strong>. The right part always has exactly as many digits as the nines.'],
        worked: ['456 × 999', '455 <span class="op">|</span> 544', '= <span class="hl">455544</span>'],
      },
    ],
  },

  {
    id: 'antyayor',
    order: 10,
    title: 'Last Digits Make Ten',
    subtitle: 'Same start, endings that embrace',
    sutraId: 'antyayordasake',
    color: '#22c55e',
    scene: 'areamodel',
    blurb: '43 × 47: the starts match, the ends make 10 — and the answer writes itself.',
    bands: [
      { label: 'Start 1–4', target: 6 },
      { label: 'Start 5–9', target: 7 },
      { label: '3 digits', target: 10 },
      { label: 'Large', target: 12 },
    ],
    gen: genAntyayor,
    learn: [
      {
        h: 'Spot the form',
        p: ['43 × 47. The starts are the same (4), and the last digits sum to ten (3 + 7). The sub-sūtra <strong>Antyayordaśake’pi</strong> covers exactly this shape.',
            'Left part: start × one-more → 4 × 5 = 20. Right part: product of the last digits → 3 × 7 = 21. Answer: <strong>2021</strong>.'],
        worked: ['43 × 47', '4×5 <span class="op">|</span> 3×7', '= 20 <span class="op">|</span> 21 = <span class="hl">2021</span>'],
      },
      {
        h: 'Why it works',
        p: ['Write the pair as (10p + d) and (10p + 10 − d). Multiply out and the cross terms assemble into 100·p(p+1), leaving d(10−d) in the last two places.',
            'Squares ending in 5 are the d = 5 member of this family — the two techniques are siblings.'],
        why: '(10p+d)(10p+10−d) = 100·p(p+1) + d(10−d).',
      },
      {
        h: 'Keep one eye on the right part',
        p: ['The right part always occupies <strong>two digits</strong>: 81 × 89 = 72 | 09 → <strong>7209</strong>, not 729. Longer starts work unchanged: 123 × 127 = 12×13 | 21 = <strong>15621</strong>.'],
        worked: ['81 × 89', '8×9 <span class="op">|</span> 09', '= <span class="hl">7209</span>'],
      },
    ],
  },

  {
    id: 'yavadunam',
    order: 12,
    title: 'Squaring Near a Base',
    subtitle: 'The deficiency, squared and set up',
    sutraId: 'yavadunam-varganca',
    sutraNote: 'The governing sūtra Yāvadūnam (“by the deficiency”) is elaborated by this sub-sūtra.',
    color: '#f97316',
    scene: 'nearbase',
    blurb: '98² = 96 | 04. Lessen by the deficiency, then append its square.',
    bands: [
      { label: 'Below 100', target: 6 },
      { label: 'Above 100', target: 6 },
      { label: 'Base 1000', target: 10 },
      { label: 'Far out', target: 12 },
    ],
    gen: genYavadunam,
    learn: [
      {
        h: 'A square from its shadow',
        p: ['98 is 2 short of 100. The sub-sūtra instructs: <strong>lessen it by that very deficiency</strong> — 98 − 2 = 96 — and <strong>set up the square of the deficiency</strong> — 2² = 04.',
            '98² = <strong>9604</strong>. One subtraction, one tiny square.'],
        worked: ['98²', '(98−2) <span class="op">|</span> 2²', '= 96 <span class="op">|</span> 04 = <span class="hl">9604</span>'],
      },
      {
        h: 'Why it works',
        p: ['It is the near-base multiplication with both numbers equal: (100−d)² = 100(100−2d) + d². The cross-subtraction becomes “lessen by the deficiency”, and the deficit product becomes a perfect square.'],
        why: '(100−d)² = 100·(100−2d) + d².',
      },
      {
        h: 'Above the base, and with carries',
        p: ['Above the base, raise instead of lessen: 106² = 112 | 36 → <strong>11236</strong>.',
            'When the deficiency is large its square overflows — carry left: 88² = 76 | 144 → 76+1 | 44 = <strong>7744</strong>. Near 1000, the right part keeps three digits: 994² = 988 | 036.'],
        worked: ['106²', '(106+6) <span class="op">|</span> 6²', '= <span class="hl">11236</span>'],
      },
    ],
  },

  {
    id: 'subbase-50',
    order: 14,
    title: 'The Working Base',
    subtitle: 'When numbers hug 50, borrow half of 100',
    sutraId: 'anurupyena',
    sutraNote: 'The sub-base method of the source books: Nikhilaṁ’s cross, scaled proportionately to a working base.',
    color: '#06b6d4',
    scene: 'nearbase',
    blurb: '53 × 52: cross as usual, then halve — the base is half of 100.',
    bands: [
      { label: 'Below 50', target: 9 },
      { label: 'Above 50', target: 9 },
      { label: 'Mixed', target: 11 },
      { label: 'Wider', target: 13 },
    ],
    gen: genSubBase,
    learn: [
      {
        h: 'A base you build yourself',
        p: ['100 is not the only friend. Numbers near <strong>50</strong> can use 50 as a <em>working base</em> — because 50 is exactly <strong>half of 100</strong>.',
            'Deviations and the cross work exactly as before. One new move: since the base is half of 100, <strong>halve the cross</strong> before joining.'],
        worked: ['53 × 52', '(53+2) ÷ 2 <span class="op">|</span> 3×2', '= 27½ → <span class="hl">2756</span>'],
      },
      {
        h: 'Why it works',
        p: ['(50+a)(50+b) = 50(50+a+b) + ab = 100 × (50+a+b)/2 + ab. Halving the cross is just exchanging the 50-base for the 100-base — <em>proportionately</em>, as Ānurūpyeṇa instructs.'],
        why: '(50+a)(50+b) = 100·(50+a+b)/2 + ab — a half-base needs a halved cross.',
      },
      {
        h: 'The odd half, and other bases',
        p: ['When the cross is odd, the spare half is worth <strong>50</strong> — slide it into the right part: 47 × 48 → cross 45, half 22½ → 22 | 50+56? No — the generator here keeps your crosses even while you build the reflex.',
            'The same idea unlocks bases 25, 200, 500 — any convenient multiple of a power of ten. One sūtra, many bases.'],
        worked: ['46 × 48', '(46−2) ÷ 2 <span class="op">|</span> (−4)(−2)', '= 22 <span class="op">|</span> 08 = <span class="hl">2208</span>'],
      },
    ],
  },
  {
    id: 'urdhva-mult',
    order: 16,
    title: 'Vertically & Crosswise',
    subtitle: 'The universal loom — any two numbers, woven',
    sutraId: 'urdhva',
    color: '#6d5bd0',
    scene: 'urdhva',
    blurb: 'The general method: vertical, cross, vertical — any 2-digit pair in one breath.',
    bands: [
      { label: 'Gentle', target: 10 },
      { label: 'Carries', target: 14 },
      { label: 'Bigger', target: 18 },
      { label: 'Full range', target: 22 },
    ],
    gen: genUrdhva,
    learn: [
      {
        h: 'Three movements, one weave',
        p: ['Special cases are beautiful — but <strong>Ūrdhva-tiryagbhyām</strong> multiplies <em>anything</em>. For 2-digit numbers it is three movements:',
            '<strong>1.</strong> Vertical on the right: units × units. <strong>2.</strong> Crosswise both ways, added: the tens-units handshakes. <strong>3.</strong> Vertical on the left: tens × tens.'],
        worked: ['23 × 41', '(2×4) <span class="op">|</span> (2×1 + 3×4) <span class="op">|</span> (3×1)', '= 8 <span class="op">|</span> 14 <span class="op">|</span> 3 → <span class="hl">943</span>'],
      },
      {
        h: 'Why it works',
        p: ['(10a+b)(10c+d) = 100·ac + 10·(ad+bc) + bd. The three movements are the three coefficients — written down in one pass instead of two long rows of school multiplication.'],
        why: '(10a+b)(10c+d) = 100ac + 10(ad+bc) + bd — the cross IS the middle term.',
      },
      {
        h: 'Carries ride the stack',
        p: ['Each slot keeps one digit; tens carry leftward: 47 × 86 → 32 | (24+56)=80 | 42 → 32 | 80+4 | 2 → 32+8 | 4 | 2 = <strong>4042</strong>.',
            'The same weave extends to 3-digit and beyond with wider crosses — the loom never changes, only the width of the cloth.'],
        worked: ['47 × 86', '32 <span class="op">|</span> 80 <span class="op">|</span> 42', 'carries → <span class="hl">4042</span>'],
      },
    ],
  },
  {
    id: 'beejank',
    order: 4,
    title: 'Beejank — the Nine-Check',
    subtitle: 'Every number folds to a single seed digit',
    sutraId: null,
    sutraNote: 'From the source books’ chapter “Digit Sums, Casting out 9s, 9-Check Method” — the traditional verification companion to every sūtra.',
    color: '#10b981',
    scene: 'beejank',
    blurb: 'Fold 632174 → 5 in a glance. Then use it to CHECK any answer you ever compute.',
    bands: [
      { label: '2 digits', target: 4 },
      { label: '3 digits', target: 6 },
      { label: '4 digits', target: 8 },
      { label: 'Long', target: 10 },
    ],
    gen: genBeejank,
    learn: [
      {
        h: 'The seed of a number',
        p: ['Add the digits of a number; if the sum has two digits, add again — until one digit remains. The books call this the <strong>Beejank</strong> (seed number).',
            'Beejank of 348: 3+4+8 = 15 → 1+5 = <strong>6</strong>.'],
        worked: ['348', '3+4+8 = 15 → 1+5', '= <span class="hl">6</span>'],
      },
      {
        h: 'Cast out the nines',
        p: ['Adding or removing 9 never changes a Beejank. So <strong>strike out</strong> any 9, and any digits that sum to 9, before adding: 632174 → strike 6&3, 2&7 → 1+4 = <strong>5</strong>.',
            'This is why the old name is “casting out nines.”'],
        worked: ['632174', '<s>6 3</s> 2 1 7 4 → <s>2 7</s> 1 4', '1+4 = <span class="hl">5</span>'],
      },
      {
        h: 'The checking superpower',
        p: ['Beejanks survive arithmetic: Beejank(a × b) = Beejank(Beejank(a) × Beejank(b)). Computed 87 × 99 = 8613? Check: B(87)=6, B(99)=9, 6×9=54→9; and B(8613)=9. ✓',
            'A mismatch <em>proves</em> an error. A match is strong evidence. This is the traditional self-checking layer over every technique in this app.'],
        why: 'A number and its digit-sum are congruent modulo 9 — arithmetic is preserved mod 9.',
      },
    ],
  },

  {
    id: 'addition-lr',
    order: 1,
    title: 'Left-to-Right Addition',
    subtitle: 'Add the way you read — biggest pieces first',
    sutraId: null,
    sutraNote: 'From the source books’ opening chapters on addition — the mental-first habit every later sūtra assumes.',
    color: '#14b8a6',
    scene: 'steps',
    blurb: 'School adds backwards. The mind adds forwards — 300, then 80, then 7.',
    bands: [
      { label: '2-digit', target: 6 },
      { label: '3-digit', target: 9 },
      { label: 'Both big', target: 12 },
      { label: 'Three numbers', target: 14 },
    ],
    gen: genAdditionLR,
    learn: [
      { h: 'Forwards, like reading',
        p: ['School addition starts at the units and works backwards, carrying as it goes. The mind prefers to move <strong>the way it reads</strong> — hundreds, then tens, then units, growing one running total.',
            '347 + 285: say <strong>500</strong> (hundreds), then <strong>620</strong> (tens), then <strong>632</strong>. No carrying — the total simply grows.'],
        worked: ['347 + 285', '500 → 620 → <span class="hl">632</span>'] },
      { h: 'Why it works',
        p: ['Every number is already a sum of its place-values. Adding place by place from the left is just regrouping — and the running total keeps the answer <em>speakable</em> at every moment, which is what mental arithmetic needs.'],
        why: '347 + 285 = (300+200) + (40+80) + (7+5) — associativity, read forwards.' },
      { h: 'The habit beneath everything',
        p: ['Every technique ahead — crosses, duplexes, flags — produces parts that must be <strong>gathered left to right</strong>. Build this reflex first and every later join becomes effortless.'],
        worked: ['34 + 67 + 89', '120 → 180 → <span class="hl">190</span>'] },
    ],
  },
  {
    id: 'twelve',
    order: 7,
    title: 'The Twelve Pattern',
    subtitle: 'Double each digit, then greet the neighbour',
    sutraId: 'sopantya',
    sutraNote: 'Per the Anaadi lesson text, ×12 follows Sopāntyadvayamantyam — “the ultimate and twice the penultimate” — which is exactly the rule: each answer digit = the digit + twice its right neighbour.',
    color: '#a855f7',
    scene: 'steps',
    blurb: '×11 added the neighbour. ×12 doubles first — one extra beat, a whole new table.',
    bands: [
      { label: 'Gentle', target: 6 },
      { label: 'Carries', target: 8 },
      { label: '3 digits', target: 11 },
      { label: '4 digits', target: 15 },
    ],
    gen: genTwelve,
    learn: [
      { h: 'One beat more than eleven',
        p: ['For ×11 each digit added its right neighbour. For <strong>×12</strong>, each digit first <strong>doubles</strong>, then adds the neighbour.',
            '34 × 12: (2×3 + 4) = 10 … (2×4 + 0) = 8 → carry → <strong>408</strong>.'],
        worked: ['34 × 12', '(2×3+4) · (2×4)', '→ <span class="hl">408</span>'] },
      { h: 'Why it works',
        p: ['12 = 10 + 2. The tens shift gives every digit its right neighbour’s place; the 2 doubles the digit itself. Vertically-and-crosswise with the number 12 produces exactly “double, plus neighbour”.'],
        why: 'a×12 = a×10 + a×2 — the shift hands each digit its neighbour, the 2 doubles it.' },
      { h: 'Dozens everywhere',
        p: ['Dozens, inches in feet, months in years — ×12 appears constantly. Three digits change nothing: every digit still doubles and greets one neighbour. 234 × 12 = <strong>2808</strong>.'],
        worked: ['234 × 12', '4 · 10 · 11 · 8 → carries', '= <span class="hl">2808</span>'] },
    ],
  },
  {
    id: 'duplex-squares',
    order: 17,
    title: 'Duplex Squares',
    subtitle: 'Any square at all — by the Dvandva',
    sutraId: 'urdhva',
    sutraNote: 'The books’ “Squares Using Duplex Method” — the Duplex D(n) is Ūrdhva-tiryagbhyām folded onto one number.',
    color: '#9333ea',
    scene: 'steps',
    blurb: '67² with no base in sight: D(7), D(67), D(6) — stack and read.',
    bands: [
      { label: '21–49', target: 9 },
      { label: '51–79', target: 11 },
      { label: '81–99', target: 12 },
      { label: '3 digits', target: 18 },
    ],
    gen: genDuplex,
    learn: [
      { h: 'The duplex of a number',
        p: ['Define <strong>D</strong>: for one digit, its square — D(7) = 49. For two digits, twice their product — D(67) = 2×6×7 = 84.',
            'Then any 2-digit square is three duplexes stacked: <strong>D(a) | D(ab) | D(b)</strong>.'],
        worked: ['67²', '36 | 84 | 49', 'carries → <span class="hl">4489</span>'] },
      { h: 'Why it works',
        p: ['(10a+b)² = 100a² + 10·2ab + b². The three duplexes are exactly the three coefficients — squaring is just the crosswise multiplication of a number with itself.'],
        why: '(10a+b)² = 100·D(a) + 10·D(ab) + D(b).' },
      { h: 'Grows to any length',
        p: ['Three digits use five duplexes — widening windows across the number, then narrowing again: D(a), D(ab), D(abc), D(bc), D(c). The pattern is a wave passing through the digits.',
            'With near-base squares (technique 9) for numbers hugging 100 and the duplex for everything else, <strong>every square is now yours</strong>.'],
        worked: ['123²', '1 | 4 | 10 | 12 | 9', '→ <span class="hl">15129</span>'] },
    ],
  },
  {
    id: 'div9',
    order: 18,
    title: 'Division by Nine',
    subtitle: 'The quotient writes itself in running sums',
    sutraId: 'nikhilam',
    sutraNote: 'The source books’ Division chapters (÷9, ÷99) — Nikhilaṁ division by a number all-from-nine.',
    color: '#0ea5e9',
    scene: 'steps',
    blurb: '233 ÷ 9 without dividing: 2, 2+3 — and the digit sum is your remainder.',
    bands: [
      { label: '2 digits', target: 6 },
      { label: '3 digits', target: 9 },
      { label: 'With carry', target: 11 },
      { label: '÷ 99', target: 12 },
    ],
    gen: genDiv9,
    learn: [
      { h: 'No dividing required',
        p: ['To divide by 9: the first digit comes down as the first quotient digit; each next quotient digit is the <strong>running sum</strong> of digits; the remainder is the sum of all of them.',
            '233 ÷ 9 → quotient digits 2, 2+3 = 5 → <strong>25</strong>, remainder 2+3+3 = <strong>8</strong>.'],
        worked: ['233 ÷ 9', 'q: 2, 2+3 · r: 2+3+3', '= <span class="hl">25</span> r 8'] },
      { h: 'Why it works',
        p: ['9 = 10 − 1. Dividing by “one less than the base” means every ten you hand over returns a one — so digits pile up into the next quotient place as plain sums. This is Nikhilaṁ division: the complement does the work.'],
        why: '10 ≡ 1 (mod 9): each place collapses onto the next as addition.' },
      { h: 'When the sum overflows — and ÷99',
        p: ['If the running sum reaches 9, the quotient takes one more and the remainder drops by 9.',
            'And ÷99 is the same song in <strong>pairs</strong>: 4316 ÷ 99 → quotient 43, remainder 43 + 16 = 59. The Beejank check (technique 3) verifies any of these in two seconds.'],
        worked: ['4316 ÷ 99', '43 | 16 → q 43, r 43+16', '= <span class="hl">43</span> r 59'] },
    ],
  },
  {
    id: 'paravartya-div',
    order: 19,
    title: 'Transpose & Divide',
    subtitle: 'Division by 11, 12, 13 — with a flag, not a struggle',
    sutraId: 'paravartya',
    color: '#2563eb',
    scene: 'steps',
    blurb: '156 ÷ 12: hoist the flag −2, bring down, multiply, subtract — done.',
    bands: [
      { label: '÷ 11', target: 9 },
      { label: '÷ 12', target: 11 },
      { label: '÷ 13', target: 13 },
      { label: 'Bigger', target: 16 },
    ],
    gen: genParavartya,
    learn: [
      { h: 'Transpose and apply',
        p: ['<strong>Parāvartya Yojayet</strong> — transpose and adjust. To divide by 12, write its excess over 10 with the sign flipped: the flag <strong>−2</strong>.',
            'Bring the first digit down. Then each column: next digit <strong>minus flag × previous quotient digit</strong>.'],
        worked: ['156 ÷ 12', '1 · (5−2×1)=3 · (6−2×3)=0', 'q = <span class="hl">13</span>, exact'] },
      { h: 'Why it works',
        p: ['Dividing by 10+t is dividing by 10, then correcting for the t — and the correction of each quotient digit lands exactly one column to the right, with opposite sign. The flag carries that correction.'],
        why: 'd = q(10+t) ⟺ each digit of d equals next q-digit + t·(previous q-digit).' },
      { h: 'The gateway to long division',
        p: ['The same flag idea scales to any divisor near a power of ten — and (in the books’ later chapters) to the full “straight division” that handles anything. Here every problem divides <em>exactly</em>: the final column closing at zero is your proof.'],
        worked: ['288 ÷ 12', '2 · (8−4)=4 · (8−8)=0', 'q = <span class="hl">24</span>'] },
    ],
  },
  {
    id: 'cubes-nearbase',
    order: 20,
    title: 'Cubes Near a Base',
    subtitle: 'A whole cube from one small deviation',
    sutraId: 'yavadunam',
    sutraNote: 'Yāvadūnam applied to cubing — listed in the source books under the sūtra’s applications: “squaring, cubing.”',
    color: '#e11d48',
    scene: 'steps',
    blurb: '102³ = 106 | 12 | 08. Three parts, one breath.',
    bands: [
      { label: '101–102', target: 10 },
      { label: '103–105', target: 13 },
      { label: 'Below 100', target: 15 },
      { label: 'Far out', target: 18 },
    ],
    gen: genCubeNB,
    learn: [
      { h: 'Three parts, two digits each',
        p: ['For a number near 100 with deviation d: first part <strong>n + 2d</strong>, middle part <strong>3d²</strong>, last part <strong>d³</strong>.',
            '102³: 102+4 = 106, then 3×4 = 12, then 2³ = 08 → <strong>1061208</strong>.'],
        worked: ['102³', '106 | 12 | 08', '= <span class="hl">1061208</span>'] },
      { h: 'Why it works',
        p: ['(100+d)³ = 100³ + 3·100²·d + 3·100·d² + d³. Read in base-100 columns, those coefficients are exactly n+2d, 3d², d³.'],
        why: '(b+d)³ = b³ + 3b²d + 3bd² + d³ — the binomial cube, written in columns of two digits.' },
      { h: 'Below the base, borrow',
        p: ['Below 100 the last part is negative — borrow one from the middle, as in near-base multiplication: 98³ → 94 | 12 | −08 → 94 | 11 | 92 = <strong>941192</strong>.',
            'Larger deviations push the middle past two digits — carry it left. The structure never changes.'],
        worked: ['98³', '94 | 12 | −08', '→ <span class="hl">941192</span>'] },
    ],
  },
  {
    id: 'sqroot',
    order: 22,
    title: 'Square Roots at Sight',
    subtitle: 'Perfect squares unmasked in two looks',
    sutraId: null,
    sutraNote: 'From the books’ Chapter “Squaring and Square Roots”: reverse squaring for …25 endings; digit-pair observation for perfect squares.',
    color: '#d97706',
    scene: 'steps',
    blurb: '√7396: the front says 8-something, the 6 says 4 or 6 — one comparison decides.',
    bands: [
      { label: 'Ends in 25', target: 7 },
      { label: 'Roots 32–59', target: 11 },
      { label: 'Roots 61–98', target: 13 },
      { label: '3-digit roots', target: 16 },
    ],
    gen: genSqRoot,
    learn: [
      { h: 'Run the five-square backwards',
        p: ['A square ending in <strong>25</strong> confesses immediately: strip the 25, ask “what times one-more gives the front?” — 5625 → 56 = 7×8 → <strong>75</strong>.',
            'Ekādhikena Pūrveṇa, played in reverse.'],
        worked: ['√5625', '56 = 7×8 → 7_ · ends in 5', '= <span class="hl">75</span>'] },
      { h: 'Two looks for any perfect square',
        p: ['Pair off the last two digits. The <strong>front</strong> tells the tens: the square just below it. The <strong>ending</strong> tells the units — but squares end ambiguously (1↔9, 2↔8, 3↔7, 4↔6 share endings).',
            '√7396: front 73 → 8 (since 8²=64≤73). Ending 6 → 4 or 6. Candidates 84 or 86.'],
        worked: ['√7396', '73 | 96 → 8_ · 6 → 4 or 6', 'candidates 84 · 86'] },
      { h: 'One comparison decides',
        p: ['Compare the front with t×(t+1): 73 > 8×9 = 72, so take the <strong>larger</strong> candidate → <strong>86</strong>.',
            'That single comparison is the whole trick — the midpoint between the two candidate squares is always t(t+1) hundreds.'],
        why: '(t·10+5)² = t(t+1)·100 + 25 — the …25 square sits exactly between the candidates.' },
    ],
  },
  {
    id: 'cuberoot',
    order: 23,
    title: 'Cube Roots at Sight',
    subtitle: 'Six digits in, two digits out — instantly',
    sutraId: null,
    sutraNote: 'From the source books’ cubes & cube-roots chapters — the celebrated at-sight method for perfect cubes.',
    color: '#65a30d',
    scene: 'steps',
    blurb: '∛571787: ends in 7 so the root ends in 3; the front says 8. Answer: 83.',
    bands: [
      { label: 'Roots 11–25', target: 9 },
      { label: 'Roots 26–50', target: 11 },
      { label: 'Roots 51–99', target: 13 },
      { label: '3-digit roots', target: 16 },
    ],
    gen: genCubeRoot,
    learn: [
      { h: 'Cubes never lie about their ending',
        p: ['Unlike squares, every digit cubes to a <strong>unique</strong> ending: 1→1, 2→8, 3→7, 4→4, 5→5, 6→6, 7→3, 8→2, 9→9. The pairs 2↔8 and 3↔7 swap; everything else keeps itself.',
            'So a perfect cube’s last digit names the root’s last digit, no ambiguity at all.'],
        worked: ['…7 ends the cube', '→ the root ends in <span class="hl">3</span>'] },
      { h: 'The front names the tens',
        p: ['Split off the last <strong>three</strong> digits (a thousand is a cube of ten). The remaining front part: find the cube just below it.',
            '∛571787 → front 571: 8³ = 512 ≤ 571 < 729 = 9³ → tens digit <strong>8</strong>. Ending 7 → units <strong>3</strong>. Root: <strong>83</strong>.'],
        worked: ['∛571787', '571 | 787 → 8_ · _3', '= <span class="hl">83</span>'] },
      { h: 'Why this dazzles',
        p: ['It looks like magic because the work is O(1): one table lookup, one comparison. It is also a beautiful lesson in <em>information</em> — a perfect cube carries its root openly, if you know where to look. Pair with Beejank to verify.'],
        why: 'Cubing is a bijection on last digits (mod 10) — endings decode uniquely.' },
    ],
  },

  {
    id: 'sub-complete',
    order: 2,
    title: 'Subtraction by Completion',
    subtitle: 'Round up, take away, give back',
    sutraId: 'purana',
    color: '#00a896',
    scene: 'steps',
    blurb: '53 − 29? Take 30, hand back 1. Borrowing never happens.',
    bands: [
      { label: 'near a ten', target: 5 },
      { label: 'near 100', target: 7 },
      { label: 'near a hundred', target: 9 },
      { label: 'near 1000', target: 11 },
    ],
    gen: genSubComplete,
    learn: [
      { h: 'Take a round number instead',
        p: ['Subtracting 29 is fiddly; subtracting <strong>30</strong> is easy. So take the round number, then <strong>give back</strong> the little bit you over-removed.',
            '53 − 29: 53 − 30 = 23, then + 1 = <strong>24</strong>.'],
        worked: ['53 − 29', '53 − 30 <span class="op">+</span> 1', '= <span class="hl">24</span>'] },
      { h: 'Why it works',
        p: ['29 = 30 − 1. So a − 29 = a − 30 + 1. The sūtra <em>Pūraṇāpūraṇābhyām</em> — “by completion and non-completion” — names exactly this: complete the number to a whole, then undo the completion.'],
        why: 'a − (r − d) = (a − r) + d.' },
      { h: 'It scales to any size',
        p: ['734 − 298: take 300, give back 2 → 434 + 2 = <strong>436</strong>. 5123 − 996: take 1000, give back 4 → <strong>4127</strong>. The closer the number sits below a round one, the faster this flies.'],
        worked: ['734 − 298', '434 <span class="op">+</span> 2', '= <span class="hl">436</span>'] },
    ],
  },
  {
    id: 'mul5',
    order: 5,
    title: 'Multiply by 5, 25 & 50',
    subtitle: 'Lift to a round number, then share it down',
    sutraId: null,
    sutraNote: 'A doubling-and-halving shortcut from the source books; presented as a supporting skill.',
    color: '#fb8500',
    scene: 'steps',
    blurb: '×5 is just ×10 then halve. 87 × 5 = 870 ÷ 2 = 435.',
    bands: [
      { label: '× 5', target: 5 },
      { label: '× 5, big', target: 7 },
      { label: '× 50', target: 7 },
      { label: '× 25', target: 9 },
    ],
    gen: genMul5,
    learn: [
      { h: 'Five is half of ten',
        p: ['Multiplying by 5 the long way is clumsy. But 5 = 10 ÷ 2 — so <strong>add a zero, then halve</strong>.',
            '87 × 5 → 870 ÷ 2 = <strong>435</strong>.'],
        worked: ['87 × 5', '870 ÷ 2', '= <span class="hl">435</span>'] },
      { h: 'The same idea makes 50 and 25 easy',
        p: ['50 = 100 ÷ 2, and 25 = 100 ÷ 4. Lift by two zeros, then share down.',
            '27 × 50 → 2700 ÷ 2 = <strong>1350</strong>.  82 × 25 → 8200 ÷ 4 = <strong>2050</strong>.'],
        worked: ['82 × 25', '8200 ÷ 4', '= <span class="hl">2050</span>'] },
      { h: 'Why it works',
        p: ['Every one of these multipliers is a round number divided by a small one: 5, 25, 50, 125 are 10/2, 100/4, 100/2, 1000/8. Lifting and sharing turns an awkward product into a halving you can do in your head.'],
        why: 'n × 5 = n × 10 ÷ 2;  n × 25 = n × 100 ÷ 4.' },
    ],
  },
  {
    id: 'teens',
    order: 8,
    title: 'The Teens — ×13 to ×19',
    subtitle: 'Times the digit, plus its neighbour',
    sutraId: 'urdhva',
    sutraNote: 'A special case of “vertically and crosswise”, like ×11 and ×12.',
    color: '#a855f7',
    scene: 'steps',
    blurb: '×11 added the neighbour, ×12 doubled first — ×1k multiplies by k, then adds the neighbour.',
    bands: [
      { label: 'gentle', target: 6 },
      { label: 'carries', target: 9 },
      { label: '3 digits', target: 12 },
      { label: '4 digits', target: 16 },
    ],
    gen: genTeens,
    learn: [
      { h: 'One knob past twelve',
        p: ['To multiply by 1k (13, 14 … 19), walk the digits: <strong>multiply each by k</strong> and add the digit to its <strong>left</strong>.',
            '1235 × 13 (k = 3): the columns 1 · 5 · 9 · 14 · 15 → carry → <strong>16055</strong>.'],
        worked: ['53 × 13', '5 · (5·3) · (3·3) …', '= <span class="hl">689</span>'] },
      { h: 'Why it works',
        p: ['13 = 10 + 3. So n × 13 = 10n + 3n: the 10n shift hands each digit to its left neighbour, and the 3n multiplies each digit by 3. Vertically-and-crosswise with the multiplier “1k” produces exactly that.'],
        why: 'n × (10 + k) = 10n + kn — shift, plus k times each digit.' },
      { h: 'The whole teens table, one rule',
        p: ['Change only k: ×17 means k = 7, ×19 means k = 9. Longer numbers add columns but never change the move — every digit greets its left neighbour exactly once.'],
        worked: ['234 × 17', '2 · 11 · 25 · 28', 'carries → <span class="hl">3978</span>'] },
    ],
  },
  {
    id: 'square50',
    order: 13,
    title: 'Squaring Near Fifty',
    subtitle: 'Twenty-five, plus the lean',
    sutraId: 'yavadunam',
    sutraNote: 'The Yāvadūnam square taken to the working base 50; the source books give the rule without naming a sūtra at that spot.',
    color: '#f97316',
    scene: 'steps',
    blurb: '52² = 27 | 04. Start from 25, lean by the deviation, append its square.',
    bands: [
      { label: '46–54', target: 6 },
      { label: '41–59', target: 8 },
      { label: '36–64', target: 10 },
      { label: 'wider', target: 12 },
    ],
    gen: genSquare50,
    learn: [
      { h: 'Twenty-five is the anchor',
        p: ['50² = 2500, so a square near 50 starts from <strong>25</strong> (hundreds). Add the deviation to 25 for the left part, and append the <strong>square of the deviation</strong>.',
            '52²: 25 + 2 = 27, then 2² = 04 → <strong>2704</strong>.'],
        worked: ['52²', '(25+2) | 2²', '= <span class="hl">2704</span>'] },
      { h: 'Below fifty, lean the other way',
        p: ['48²: 25 − 2 = 23, then 2² = 04 → <strong>2304</strong>. The deviation’s sign only changes the left part; the right part is always its square.'],
        worked: ['48²', '(25−2) | 2²', '= <span class="hl">2304</span>'] },
      { h: 'Why it works, and when it carries',
        p: ['(50 + d)² = 2500 + 100d + d² = 100·(25 + d) + d². When d² reaches three digits, carry the hundreds left: 63² → 25 + 13 = 38, 13² = 169 → 38 + 1 | 69 = <strong>3969</strong>.'],
        why: '(50 + d)² = 100·(25 + d) + d².' },
    ],
  },
  {
    id: 'cube-general',
    order: 21,
    title: 'General Cubing',
    subtitle: 'A cube from a geometric whisper',
    sutraId: 'anurupyena',
    color: '#d6336c',
    scene: 'steps',
    blurb: '23³ from one ratio: 8 · 12 · 18 · 27, double the middle, add → 12167.',
    bands: [
      { label: '11–19', target: 9 },
      { label: '21–39', target: 12 },
      { label: '41–69', target: 15 },
      { label: '71–99', target: 18 },
    ],
    gen: genCubeGeneral,
    learn: [
      { h: 'Start with a ratio',
        p: ['For a two-digit number with digits a and b, write a <strong>geometric row</strong>: start at a³, then keep multiplying by the ratio b⁄a — giving a³, a²b, ab², b³.',
            '12³ (a=1, b=2): 1 · 2 · 4 · 8.'],
        worked: ['12³', '1 · 2 · 4 · 8', '…'] },
      { h: 'Double the middle, then add',
        p: ['Beneath the two middle terms, write <strong>double</strong> each. Add the two rows into four columns, then carry.',
            '12³: columns 1 | (2+4) | (4+8) | 8 = 1 | 6 | 12 | 8 → <strong>1728</strong>.'],
        worked: ['12³', '1 | 6 | 12 | 8', '= <span class="hl">1728</span>'] },
      { h: 'Why it works',
        p: ['(10a + b)³ = 1000a³ + 300a²b + 30ab² + b³ — the four coefficients are a³, 3a²b, 3ab², b³. The geometric row gives a³, a²b, ab², b³; doubling the middle two turns a²b into 3a²b and ab² into 3ab². <em>Ānurūpyeṇa</em> — proportionately.'],
        why: '(10a+b)³ = a³ | 3a²b | 3ab² | b³, carried.' },
    ],
  },
];

export function getTechnique(id) {
  return TECHNIQUES.find(t => t.id === id) || null;
}
