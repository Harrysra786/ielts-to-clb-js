/**
 * ielts-to-clb-js — Zero-dependency IRCC IELTS General Training → CLB & Express Entry CRS library.
 *
 * Criteria sourced directly from IRCC published tables (verified 3 November 2026):
 * - Language test equivalency: https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/documents/language-requirements/language-testing.html
 * - CRS criteria: https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/check-score/crs-criteria.html
 *   (LMIA arranged-employment points removed on 2025-03-25; core language, IELTS GT → CLB,
 *    education, age, spouse, and skill-transferability tables match IRCC published schedules.)
 *
 * Interactive online reference: https://www.ielts-hub.com/tools/ielts-to-clb
 */

export const RULES_DATE = '3 November 2026';
export const RULES_URL =
	'https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/check-score/crs-criteria.html';
export const ROUNDS_URL =
	'https://www.canada.ca/en/immigration-refugees-citizenship/corporate/mandate/policies-operational-instructions-agreements/ministerial-instructions/express-entry-rounds.html';
export const LANGUAGE_CHART_URL =
	'https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/documents/language-requirements/language-testing.html';

export const SKILLS = Object.freeze(['listening', 'reading', 'writing', 'speaking']);

/** [withSpouse, withoutSpouse] by age (ages 20–29 earn [100, 110]). */
const AGE_POINTS = Object.freeze({
	18: [90, 99],
	19: [95, 105],
	30: [95, 105],
	31: [90, 99],
	32: [85, 94],
	33: [80, 88],
	34: [75, 83],
	35: [70, 77],
	36: [65, 72],
	37: [60, 66],
	38: [55, 61],
	39: [50, 55],
	40: [45, 50],
	41: [35, 39],
	42: [25, 28],
	43: [15, 17],
	44: [5, 6]
});

/** Education levels, lowest to highest. */
export const EDUCATION_LEVELS = Object.freeze([
	{ value: 'less-secondary', label: 'Less than secondary school' },
	{ value: 'secondary', label: 'Secondary school (high school)' },
	{ value: 'one-year', label: 'One-year post-secondary credential' },
	{ value: 'two-year', label: 'Two-year post-secondary credential' },
	{ value: 'bachelor', label: "Bachelor's degree or a 3+ year post-secondary credential" },
	{ value: 'two-or-more', label: 'Two or more credentials (one of 3+ years)' },
	{ value: 'masters', label: "Master's degree or professional degree" },
	{ value: 'phd', label: 'Doctoral degree (PhD)' }
]);

const EDUCATION_POINTS = Object.freeze({
	'less-secondary': [0, 0],
	secondary: [28, 30],
	'one-year': [84, 90],
	'two-year': [91, 98],
	bachelor: [112, 120],
	'two-or-more': [119, 128],
	masters: [126, 135],
	phd: [140, 150]
});

const SPOUSE_EDUCATION_POINTS = Object.freeze({
	'less-secondary': 0,
	secondary: 2,
	'one-year': 6,
	'two-year': 7,
	bachelor: 8,
	'two-or-more': 9,
	masters: 10,
	phd: 10
});

/** Canadian work experience, by whole years (0–5, where 5 means five or more). */
const CANADIAN_WORK_POINTS = Object.freeze([
	[0, 0],
	[35, 40],
	[46, 53],
	[56, 64],
	[63, 72],
	[70, 80]
]);

const SPOUSE_WORK_POINTS = Object.freeze([0, 5, 7, 8, 9, 10]);

/** IRCC language test equivalency chart: IELTS General Training minimum band → CLB, per skill. */
export const IELTS_GT_CLB = Object.freeze({
	listening: [
		[8.5, 10],
		[8, 9],
		[7.5, 8],
		[6, 7],
		[5.5, 6],
		[5, 5],
		[4.5, 4]
	],
	reading: [
		[8, 10],
		[7, 9],
		[6.5, 8],
		[6, 7],
		[5, 6],
		[4, 5],
		[3.5, 4]
	],
	writing: [
		[7.5, 10],
		[7, 9],
		[6.5, 8],
		[6, 7],
		[5.5, 6],
		[5, 5],
		[4, 4]
	],
	speaking: [
		[7.5, 10],
		[7, 9],
		[6.5, 8],
		[6, 7],
		[5.5, 6],
		[5, 5],
		[4, 4]
	]
});

/** Minimum CLB per skill for each federal Express Entry program. */
export const PROGRAMS = Object.freeze([
	{
		id: 'fsw',
		name: 'Federal Skilled Worker',
		min: { listening: 7, reading: 7, writing: 7, speaking: 7 },
		note: 'CLB 7 in all four skills'
	},
	{
		id: 'cec-high',
		name: 'Canadian Experience Class (TEER 0 or 1 job)',
		min: { listening: 7, reading: 7, writing: 7, speaking: 7 },
		note: 'CLB 7 in all four skills'
	},
	{
		id: 'cec-low',
		name: 'Canadian Experience Class (TEER 2 or 3 job)',
		min: { listening: 5, reading: 5, writing: 5, speaking: 5 },
		note: 'CLB 5 in all four skills'
	},
	{
		id: 'fst',
		name: 'Federal Skilled Trades',
		min: { listening: 5, reading: 4, writing: 4, speaking: 5 },
		note: 'CLB 5 speaking and listening, CLB 4 reading and writing'
	}
]);

/** Reference worked-example profile: single, age 30, bachelor's degree, 3+ years foreign work. */
export const EXAMPLE_PROFILE = Object.freeze({
	spouse: false,
	age: 30,
	education: 'bachelor',
	canadianWorkYears: 0,
	foreignWorkYears: 3
});

/**
 * Convert an IELTS General Training band to its official IRCC CLB level (0, or 4–10).
 * @param {'listening'|'reading'|'writing'|'speaking'} skill
 * @param {number} band
 */
export function ieltsToClb(skill, band) {
	const table = IELTS_GT_CLB[skill];
	if (!table) throw new RangeError(`Unknown IELTS skill: "${skill}". Expected one of ${SKILLS.join(', ')}.`);
	const score = Number(band);
	if (!Number.isFinite(score) || score < 0) return 0;
	for (const [min, clb] of table) {
		if (score >= min) return clb;
	}
	return 0;
}

/**
 * Return the minimum IELTS General Training band required to achieve a target CLB level (4–10), or null.
 * @param {'listening'|'reading'|'writing'|'speaking'} skill
 * @param {number} clb
 */
export function bandForClb(skill, clb) {
	const table = IELTS_GT_CLB[skill];
	if (!table) throw new RangeError(`Unknown IELTS skill: "${skill}". Expected one of ${SKILLS.join(', ')}.`);
	return table.find(([, c]) => c === clb)?.[0] ?? null;
}

/** Equivalency table rows from CLB 10 down to CLB 4. */
export const CLB_TABLE = Object.freeze(
	[10, 9, 8, 7, 6, 5, 4].map((clb) => ({
		clb,
		bands: Object.fromEntries(SKILLS.map((s) => [s, bandForClb(s, clb)]))
	}))
);

/**
 * Convert all four IELTS General Training bands into CLB levels.
 * @param {{ listening?: number, reading?: number, writing?: number, speaking?: number }} bands
 */
export function clbOf(bands) {
	return {
		listening: ieltsToClb('listening', bands?.listening ?? 0),
		reading: ieltsToClb('reading', bands?.reading ?? 0),
		writing: ieltsToClb('writing', bands?.writing ?? 0),
		speaking: ieltsToClb('speaking', bands?.speaking ?? 0)
	};
}

/** First official language CRS points, per ability. */
export function firstLanguagePoints(clb, spouse = false) {
	const i = spouse ? 0 : 1;
	if (clb >= 10) return [32, 34][i];
	if (clb === 9) return [29, 31][i];
	if (clb === 8) return [22, 23][i];
	if (clb === 7) return [16, 17][i];
	if (clb === 6) return [8, 9][i];
	if (clb >= 4) return 6;
	return 0;
}

/** Second official language CRS points, per ability (total capped at 22 with spouse / 24 without). */
export function secondLanguagePoints(clb) {
	if (clb >= 9) return 6;
	if (clb >= 7) return 3;
	if (clb >= 5) return 1;
	return 0;
}

/** Spouse's first official language CRS points, per ability. */
export function spouseLanguagePoints(clb) {
	if (clb >= 9) return 5;
	if (clb >= 7) return 3;
	if (clb >= 5) return 1;
	return 0;
}

/** First-language CRS points summed across all four IELTS GT bands. */
export function languagePoints(bands, spouse = false) {
	return SKILLS.reduce((sum, s) => sum + firstLanguagePoints(ieltsToClb(s, bands?.[s] ?? 0), spouse), 0);
}

/** Next CLB step for a single IELTS GT skill: required band, target CLB, and direct first-language points gained. */
export function nextStep(skill, band, spouse = false) {
	const clb = ieltsToClb(skill, band);
	if (clb >= 10) return null;
	const target = Math.max(4, clb + 1);
	const need = bandForClb(skill, target);
	if (need === null) return null;
	return {
		skill,
		from: band,
		to: need,
		clb: target,
		gain: firstLanguagePoints(target, spouse) - firstLanguagePoints(clb, spouse)
	};
}

/** Check federal Express Entry program eligibility from a CLB object (or IELTS GT bands if `isBands` is true). */
export function checkProgramEligibility(scores, { isBands = false } = {}) {
	const clb = isBands ? clbOf(scores) : scores;
	return PROGRAMS.map((prog) => {
		const gaps = {};
		let eligible = true;
		for (const s of SKILLS) {
			const have = clb?.[s] ?? 0;
			const need = prog.min[s];
			if (have < need) {
				eligible = false;
				gaps[s] = { have, need, minBand: bandForClb(s, need) };
			}
		}
		return {
			id: prog.id,
			name: prog.name,
			note: prog.note,
			eligible,
			gaps
		};
	});
}

const ABILITIES = ['speaking', 'listening', 'reading', 'writing'];
const allAtLeast = (lang, min) => !!lang && ABILITIES.every((a) => (lang[a] || 0) >= min);

/**
 * Calculate Express Entry Comprehensive Ranking System (CRS) score.
 * @param {object} p
 */
export function calculateCrs(p) {
	const s = Boolean(p?.spouse);
	const i = s ? 0 : 1;

	// A. Core / human capital
	let age = 0;
	if (p.age !== null && p.age !== undefined) {
		if (p.age >= 20 && p.age <= 29) age = [100, 110][i];
		else age = AGE_POINTS[p.age]?.[i] ?? 0;
	}
	const education = p.education ? EDUCATION_POINTS[p.education]?.[i] ?? 0 : 0;
	const first = p.firstLanguage ?? { listening: 0, reading: 0, writing: 0, speaking: 0 };
	const firstLang = ABILITIES.reduce((sum, a) => sum + firstLanguagePoints(first[a] || 0, s), 0);
	const secondLang = Math.min(
		s ? 22 : 24,
		p.secondLanguage ? ABILITIES.reduce((sum, a) => sum + secondLanguagePoints(p.secondLanguage[a] || 0), 0) : 0
	);
	const canadianWork = CANADIAN_WORK_POINTS[Math.min(5, Math.max(0, p.canadianWorkYears || 0))][i];
	const core = age + education + firstLang + secondLang + canadianWork;

	// B. Spouse factors
	let spouse = 0;
	if (s) {
		spouse += p.spouseEducation ? SPOUSE_EDUCATION_POINTS[p.spouseEducation] ?? 0 : 0;
		spouse += SPOUSE_WORK_POINTS[Math.min(5, Math.max(0, p.spouseCanadianWorkYears || 0))];
		if (p.spouseLanguage) {
			spouse += ABILITIES.reduce((sum, a) => sum + spouseLanguagePoints(p.spouseLanguage[a] || 0), 0);
		}
	}

	// C. Skill transferability (each pair capped at 50, total at 100)
	const lang9 = allAtLeast(first, 9);
	const lang7 = allAtLeast(first, 7);
	const eduTier = ['two-or-more', 'masters', 'phd'].includes(p.education ?? '')
		? 2
		: ['one-year', 'two-year', 'bachelor'].includes(p.education ?? '')
			? 1
			: 0;
	const cdn = Math.min(5, Math.max(0, p.canadianWorkYears || 0));
	const eduLang = eduTier === 0 ? 0 : lang9 ? (eduTier === 2 ? 50 : 25) : lang7 ? (eduTier === 2 ? 25 : 13) : 0;
	const eduCdn = eduTier === 0 || cdn < 1 ? 0 : cdn >= 2 ? (eduTier === 2 ? 50 : 25) : eduTier === 2 ? 25 : 13;
	const educationPair = Math.min(50, eduLang + eduCdn);

	const fw = p.foreignWorkYears || 0;
	const fwTier = fw >= 3 ? 2 : fw >= 1 ? 1 : 0;
	const fwLang = fwTier === 0 ? 0 : lang9 ? (fwTier === 2 ? 50 : 25) : lang7 ? (fwTier === 2 ? 25 : 13) : 0;
	const fwCdn = fwTier === 0 || cdn < 1 ? 0 : cdn >= 2 ? (fwTier === 2 ? 50 : 25) : fwTier === 2 ? 25 : 13;
	const foreignPair = Math.min(50, fwLang + fwCdn);

	const certificate = p.certificateOfQualification ? (lang7 ? 50 : allAtLeast(first, 5) ? 25 : 0) : 0;
	const transferability = Math.min(100, educationPair + foreignPair + certificate);

	// D. Additional points (capped at 600)
	let additional = 0;
	if (p.provincialNomination) additional += 600;
	if (p.sibling) additional += 15;
	if (p.canadianStudyYears === 1) additional += 15;
	if (p.canadianStudyYears === 3) additional += 30;
	const french = p.firstLanguageIsFrench ? first : p.secondLanguage;
	const english = p.firstLanguageIsFrench ? p.secondLanguage : first;
	if (allAtLeast(french, 7)) additional += allAtLeast(english, 5) ? 50 : 25;
	additional = Math.min(600, additional);

	return {
		core,
		spouse,
		transferability,
		additional,
		total: core + spouse + transferability + additional,
		parts: { age, education, firstLang, secondLang, canadianWork, educationPair, foreignPair, certificate }
	};
}

/**
 * Compute full CRS + CLB + Program Eligibility + "What-If Next Band" impact directly from IELTS GT bands.
 * @param {object} profile - CRS profile with `ieltsBands: { listening, reading, writing, speaking }`
 */
export function calculateCrsFromIelts(profile) {
	const bands = profile?.ieltsBands ?? { listening: 0, reading: 0, writing: 0, speaking: 0 };
	const clb = clbOf(bands);
	const baseProfile = { ...profile, firstLanguage: clb };
	const crs = calculateCrs(baseProfile);
	const eligibility = checkProgramEligibility(clb);
	const whatIf = SKILLS.map((skill) => {
		const step = nextStep(skill, bands[skill] ?? 0, Boolean(profile?.spouse));
		if (!step) return { skill, from: bands[skill] ?? 0, to: null, targetClb: null, totalGain: 0, directGain: 0, transferabilityGain: 0 };
		const nextBands = { ...bands, [skill]: step.to };
		const nextCrs = calculateCrs({ ...profile, firstLanguage: clbOf(nextBands) });
		return {
			skill,
			from: step.from,
			to: step.to,
			targetClb: step.clb,
			totalGain: nextCrs.total - crs.total,
			directGain: nextCrs.parts.firstLang - crs.parts.firstLang,
			transferabilityGain: nextCrs.transferability - crs.transferability
		};
	});
	return {
		clb,
		minClb: Math.min(...SKILLS.map((s) => clb[s])),
		crs,
		eligibility,
		whatIf
	};
}

/** Convenience CRS calculation for the standard reference profile (single, 30, bachelor's, 3+ yrs foreign work). */
export function exampleCrs(bands) {
	return calculateCrs({ ...EXAMPLE_PROFILE, firstLanguage: clbOf(bands) });
}
