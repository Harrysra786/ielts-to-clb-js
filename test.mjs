import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import * as esm from './src/index.mjs';

const require = createRequire(import.meta.url);
const cjs = require('./src/index.cjs');

test('IRCC IELTS General Training → CLB conversion across all 4 skills', () => {
	// Official IRCC CLB 9 benchmark: L 8.0, R 7.0, W 7.0, S 7.0
	assert.deepEqual(esm.clbOf({ listening: 8.0, reading: 7.0, writing: 7.0, speaking: 7.0 }), {
		listening: 9,
		reading: 9,
		writing: 9,
		speaking: 9
	});

	// Official IRCC CLB 10 benchmark: L 8.5, R 8.0, W 7.5, S 7.5
	assert.deepEqual(esm.clbOf({ listening: 8.5, reading: 8.0, writing: 7.5, speaking: 7.5 }), {
		listening: 10,
		reading: 10,
		writing: 10,
		speaking: 10
	});

	// Listening 7.0 is STILL CLB 7 (7.5 is required for CLB 8)
	assert.equal(esm.ieltsToClb('listening', 7.0), 7);
	assert.equal(esm.ieltsToClb('listening', 7.5), 8);

	// Reading 6.5 is CLB 8, 6.0 is CLB 7, 3.5 is CLB 4, 3.0 is 0
	assert.equal(esm.ieltsToClb('reading', 6.5), 8);
	assert.equal(esm.ieltsToClb('reading', 6.0), 7);
	assert.equal(esm.ieltsToClb('reading', 3.5), 4);
	assert.equal(esm.ieltsToClb('reading', 3.0), 0);

	// Writing & Speaking 6.5 = CLB 8, 6.0 = CLB 7, 5.5 = CLB 6, 4.0 = CLB 4, 3.5 = 0
	assert.equal(esm.ieltsToClb('writing', 6.5), 8);
	assert.equal(esm.ieltsToClb('writing', 5.5), 6);
	assert.equal(esm.ieltsToClb('writing', 4.0), 4);
	assert.equal(esm.ieltsToClb('writing', 3.5), 0);
	assert.equal(esm.ieltsToClb('speaking', 7.5), 10);
});

test('bandForClb round-trips cleanly for CLB 4–10 and returns null out of range', () => {
	for (const skill of esm.SKILLS) {
		for (let clb = 4; clb <= 10; clb++) {
			const band = esm.bandForClb(skill, clb);
			assert.notEqual(band, null);
			assert.equal(esm.ieltsToClb(skill, band), clb);
		}
		assert.equal(esm.bandForClb(skill, 3), null);
		assert.equal(esm.bandForClb(skill, 11), null);
	}
	assert.throws(() => esm.ieltsToClb('grammar', 7), RangeError);
});

test('Federal program eligibility matches FSW / CEC / FST minimums', () => {
	const clb7All = esm.checkProgramEligibility({ listening: 6.0, reading: 6.0, writing: 6.0, speaking: 6.0 }, { isBands: true });
	assert.equal(clb7All.every((p) => p.eligible), true);

	const clb5All = esm.checkProgramEligibility({ listening: 5.0, reading: 4.0, writing: 5.0, speaking: 5.0 }, { isBands: true });
	assert.equal(clb5All.find((p) => p.id === 'fsw').eligible, false);
	assert.equal(clb5All.find((p) => p.id === 'cec-high').eligible, false);
	assert.equal(clb5All.find((p) => p.id === 'cec-low').eligible, true);
	assert.equal(clb5All.find((p) => p.id === 'fst').eligible, true);
});

test('Express Entry CRS: Writing 6.5 → 7.0 CLB 9 cliff unlocks +45 CRS points on reference profile', () => {
	// Single, 30 (105), bachelor (120), 0 Cdn work, 3+ yrs foreign work
	const stuckAt65 = esm.calculateCrsFromIelts({
		...esm.EXAMPLE_PROFILE,
		ieltsBands: { listening: 8.0, reading: 7.0, writing: 6.5, speaking: 7.0 }
	});
	// L9(31) + R9(31) + W8(23) + S9(31) = 116; transferability: eduLang(13) + fwLang(25) = 38
	assert.equal(stuckAt65.crs.parts.firstLang, 116);
	assert.equal(stuckAt65.crs.transferability, 38);
	assert.equal(stuckAt65.crs.total, 105 + 120 + 116 + 38);

	const hitClb9 = esm.calculateCrsFromIelts({
		...esm.EXAMPLE_PROFILE,
		ieltsBands: { listening: 8.0, reading: 7.0, writing: 7.0, speaking: 7.0 }
	});
	// L9(31) + R9(31) + W9(31) + S9(31) = 124 (+8); transferability: eduLang(25) + fwLang(50) = 75 (+37) -> total +45!
	assert.equal(hitClb9.crs.parts.firstLang, 124);
	assert.equal(hitClb9.crs.transferability, 75);
	assert.equal(hitClb9.crs.total - stuckAt65.crs.total, 45);

	const writingStep = stuckAt65.whatIf.find((w) => w.skill === 'writing');
	assert.equal(writingStep.to, 7.0);
	assert.equal(writingStep.targetClb, 9);
	assert.equal(writingStep.directGain, 8);
	assert.equal(writingStep.transferabilityGain, 37);
	assert.equal(writingStep.totalGain, 45);
});

test('Express Entry CRS: Master degree + 3yr foreign work CLB 8→9 jump = +58 CRS points', () => {
	const before = esm.calculateCrsFromIelts({
		spouse: false,
		age: 28,
		education: 'masters',
		canadianWorkYears: 0,
		foreignWorkYears: 3,
		ieltsBands: { listening: 8.0, reading: 7.0, writing: 6.5, speaking: 7.0 }
	});
	// Direct +8, eduLang 25->50 (+25), fwLang 25->50 (+25) => +58
	const w = before.whatIf.find((x) => x.skill === 'writing');
	assert.equal(w.totalGain, 58);
});

test('Express Entry CRS: Married profile, French bilingual bonus, Canadian study, sibling, and PNP cap', () => {
	const res = esm.calculateCrs({
		spouse: true,
		age: 29,
		education: 'masters',
		canadianWorkYears: 2,
		foreignWorkYears: 3,
		firstLanguage: { listening: 9, reading: 9, writing: 9, speaking: 9 },
		secondLanguage: { listening: 7, reading: 7, writing: 7, speaking: 7 },
		spouseEducation: 'bachelor',
		spouseCanadianWorkYears: 1,
		spouseLanguage: { listening: 9, reading: 9, writing: 8, speaking: 8 },
		canadianStudyYears: 3,
		sibling: true,
		provincialNomination: false
	});
	// Core: age 100 + edu 126 + firstLang 116 (29*4) + secondLang 12 (3*4) + cdnWork 46 = 400
	assert.equal(res.core, 400);
	// Spouse: edu 8 + work 5 + lang (5+5+3+3=16) = 29
	assert.equal(res.spouse, 29);
	// Transferability: eduPair capped 50 + foreignPair capped 50 = 100
	assert.equal(res.transferability, 100);
	// Additional: study 30 + sibling 15 + French NCLC7+ with English CLB5+ = 50 => 95
	assert.equal(res.additional, 95);
	assert.equal(res.total, 624);

	// PNP caps additional points at 600
	const pnpRes = esm.calculateCrs({
		spouse: false,
		age: 25,
		education: 'bachelor',
		canadianWorkYears: 1,
		foreignWorkYears: 0,
		firstLanguage: { listening: 9, reading: 9, writing: 9, speaking: 9 },
		sibling: true,
		provincialNomination: true
	});
	assert.equal(pnpRes.additional, 600);
});

test('ESM and CommonJS exports produce identical results', () => {
	const profile = {
		spouse: false,
		age: 32,
		education: 'two-or-more',
		canadianWorkYears: 1,
		foreignWorkYears: 3,
		ieltsBands: { listening: 8.5, reading: 7.0, writing: 6.5, speaking: 7.5 }
	};
	assert.deepEqual(esm.calculateCrsFromIelts(profile), cjs.calculateCrsFromIelts(profile));
	assert.deepEqual(esm.CLB_TABLE, cjs.CLB_TABLE);
	assert.equal(esm.RULES_DATE, cjs.RULES_DATE);
});
