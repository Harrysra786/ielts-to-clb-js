export type Skill = 'listening' | 'reading' | 'writing' | 'speaking';

export type EducationLevel =
	| 'less-secondary'
	| 'secondary'
	| 'one-year'
	| 'two-year'
	| 'bachelor'
	| 'two-or-more'
	| 'masters'
	| 'phd';

export interface SkillScores {
	listening: number;
	reading: number;
	writing: number;
	speaking: number;
}

export interface CrsProfile {
	spouse: boolean;
	age: number | null;
	education: EducationLevel | null;
	canadianWorkYears: number;
	foreignWorkYears: number;
	firstLanguage: SkillScores;
	secondLanguage?: SkillScores | null;
	firstLanguageIsFrench?: boolean;
	certificateOfQualification?: boolean;
	spouseEducation?: EducationLevel | null;
	spouseCanadianWorkYears?: number;
	spouseLanguage?: SkillScores | null;
	sibling?: boolean;
	canadianStudyYears?: 0 | 1 | 3;
	provincialNomination?: boolean;
}

export interface CrsResult {
	core: number;
	spouse: number;
	transferability: number;
	additional: number;
	total: number;
	parts: {
		age: number;
		education: number;
		firstLang: number;
		secondLang: number;
		canadianWork: number;
		educationPair: number;
		foreignPair: number;
		certificate: number;
	};
}

export interface NextStepResult {
	skill: Skill;
	from: number;
	to: number;
	clb: number;
	gain: number;
}

export interface ProgramEligibility {
	id: string;
	name: string;
	note: string;
	eligible: boolean;
	gaps: Partial<Record<Skill, { have: number; need: number; minBand: number | null }>>;
}

export interface WhatIfStep {
	skill: Skill;
	from: number;
	to: number | null;
	targetClb: number | null;
	totalGain: number;
	directGain: number;
	transferabilityGain: number;
}

export const RULES_DATE: string;
export const RULES_URL: string;
export const ROUNDS_URL: string;
export const LANGUAGE_CHART_URL: string;
export const SKILLS: readonly Skill[];
export const EDUCATION_LEVELS: readonly { value: EducationLevel; label: string }[];
export const IELTS_GT_CLB: Readonly<Record<Skill, readonly [number, number][]>>;
export const CLB_TABLE: readonly { clb: number; bands: Record<Skill, number | null> }[];
export const PROGRAMS: readonly { id: string; name: string; min: SkillScores; note: string }[];
export const EXAMPLE_PROFILE: Omit<CrsProfile, 'firstLanguage'>;

export function ieltsToClb(skill: Skill, band: number): number;
export function bandForClb(skill: Skill, clb: number): number | null;
export function clbOf(bands: Partial<SkillScores>): SkillScores;
export function firstLanguagePoints(clb: number, spouse?: boolean): number;
export function secondLanguagePoints(clb: number): number;
export function spouseLanguagePoints(clb: number): number;
export function languagePoints(bands: Partial<SkillScores>, spouse?: boolean): number;
export function nextStep(skill: Skill, band: number, spouse?: boolean): NextStepResult | null;
export function checkProgramEligibility(
	scores: Partial<SkillScores>,
	options?: { isBands?: boolean }
): ProgramEligibility[];
export function calculateCrs(profile: CrsProfile): CrsResult;
export function calculateCrsFromIelts(
	profile: Omit<CrsProfile, 'firstLanguage'> & { ieltsBands: SkillScores }
): {
	clb: SkillScores;
	minClb: number;
	crs: CrsResult;
	eligibility: ProgramEligibility[];
	whatIf: WhatIfStep[];
};
export function exampleCrs(bands: Partial<SkillScores>): CrsResult;
