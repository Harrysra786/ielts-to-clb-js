# ielts-to-clb-js

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-blue.svg)](#installation)

Zero-dependency JavaScript library (ESM + CommonJS + TypeScript types) for converting **IELTS General Training** band scores into official **IRCC Canadian Language Benchmark (CLB)** levels and calculating **Canada Express Entry Comprehensive Ranking System (CRS)** scores — including "What-If" next-band CRS jumps (such as the CLB 8 → CLB 9 Skill Transferability cliff).

- **Live GitHub Pages Demo:** [https://harrysra786.github.io/ielts-to-clb-js/](https://harrysra786.github.io/ielts-to-clb-js/)
- **Full Interactive IELTS-to-CLB Converter & Canada PR Guides:** [https://www.ielts-hub.com/tools/ielts-to-clb](https://www.ielts-hub.com/tools/ielts-to-clb)
- **Full Express Entry CRS Calculator:** [https://www.ielts-hub.com/tools/crscalculator](https://www.ielts-hub.com/tools/crscalculator)

---

## IRCC Rules Reference (Verified 3 November 2026)

All conversion tables and CRS formulas strictly follow published IRCC documentation:
- [IRCC Language Test Equivalency Charts](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/documents/language-requirements/language-testing.html)
- [IRCC Express Entry CRS Criteria](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/check-score/crs-criteria.html) *(reflects the 25 March 2025 removal of LMIA arranged-employment points)*

### IELTS General Training → CLB Table

| CLB Level | Listening | Reading | Writing | Speaking | Single CRS / Skill | Married CRS / Skill |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **CLB 10** | 8.5 | 8.0 | 7.5 | 7.5 | 34 | 32 |
| **CLB 9** | **8.0** | **7.0** | **7.0** | **7.0** | **31** | **29** |
| **CLB 8** | 7.5 | 6.5 | 6.5 | 6.5 | 23 | 22 |
| **CLB 7** | 6.0 | 6.0 | 6.0 | 6.0 | 17 | 16 |
| **CLB 6** | 5.5 | 5.0 | 5.5 | 5.5 | 9 | 8 |
| **CLB 5** | 5.0 | 4.0 | 5.0 | 5.0 | 6 | 6 |
| **CLB 4** | 4.5 | 3.5 | 4.0 | 4.0 | 6 | 6 |

---

## Usage

### ESM (`import`)

```js
import {
  ieltsToClb,
  clbOf,
  bandForClb,
  calculateCrsFromIelts,
  checkProgramEligibility
} from 'ielts-to-clb-js';

// Single skill conversion
ieltsToClb('writing', 6.5); // 8
ieltsToClb('listening', 8.0); // 9
bandForClb('reading', 9); // 7

// Full IELTS GT bands → CLB + CRS + Program Eligibility + What-If next-band gain
const result = calculateCrsFromIelts({
  spouse: false,
  age: 28,
  education: 'masters',
  canadianWorkYears: 0,
  foreignWorkYears: 3,
  ieltsBands: { listening: 8.0, reading: 7.0, writing: 6.5, speaking: 7.0 }
});

console.log(result.clb); // { listening: 9, reading: 9, writing: 8, speaking: 9 }
console.log(result.crs.total); // 423
console.log(result.whatIf.find((w) => w.skill === 'writing'));
// { skill: 'writing', from: 6.5, to: 7, targetClb: 9, totalGain: 58, directGain: 8, transferabilityGain: 50 }
```

### CommonJS (`require`)

```js
const { clbOf, calculateCrs, checkProgramEligibility } = require('ielts-to-clb-js');

const clb = clbOf({ listening: 8.0, reading: 7.0, writing: 7.0, speaking: 7.0 });
const programs = checkProgramEligibility(clb);
```

---

## Running Tests

Zero external dependencies — uses Node's built-in test runner (`node >= 18`):

```bash
npm test
# or
node --test test.mjs
```

---

## IELTS General Training Resources (CLB 9 Writing & Letters)

If your Express Entry profile is blocked by a single **6.5 in IELTS Writing** (missing the CLB 9 Skill Transferability jump by 0.5 band), explore the free diagnostic tools and General Training study guides from IELTS Hub:

- **Interactive IELTS → CLB Converter:** [ielts-hub.com/tools/ielts-to-clb](https://www.ielts-hub.com/tools/ielts-to-clb)
- **Writing 6.5 Diagnostic Quiz (Free):** [ielts-hub.com/tools/writing-6-5-diagnostic](https://www.ielts-hub.com/tools/writing-6-5-diagnostic)
- **[Break the Band 6.5 Ceiling](https://www.ielts-hub.com/books/band-6-5-to-7-5)** — Side-by-side Task 2 rewrites targeting the 6.5 → 7.5 ceiling (`$13.99 USD` / `~$18.99 CAD`, instant web reader + printable PDF, free sample chapters online)
- **[100 Band 9 Letters](https://www.ielts-hub.com/books/band-9-letters)** — 100 General Training Task 1 letters across formal, semi-formal, and informal registers (`$16.99 USD` / `~$22.99 CAD`, 15 free sample letters online)
- **[Master IELTS Letters](https://www.ielts-hub.com/books/master-ielts-letters)** — General Training Task 1 guide, structure frameworks, and reusable lines (`$9.99 USD` / `~$13.99 CAD`)

---

## License

MIT License — see [`LICENSE`](./LICENSE). Maintained by [IELTS Hub](https://www.ielts-hub.com).
