import { SC_QUESTIONS, SC_PLAN, SC_STEPS } from './startcheckData.js';
export { SC_QUESTIONS };

export const SC_AREAS = ['자기만족도', '자기통제력', '학습환경', '진로이해'];
export const SC_GRADES = ['초등 4학년', '초등 5학년', '초등 6학년', '중등 1학년', '중등 2학년', '중등 3학년', '고등 1학년', '고등 2학년', '고등 3학년'];
export const SC_LEVELS = ['최하위권', '하위권', '중위권', '상위권'];
export const SC_TYPES = ['작은다이아몬드형', '큰다이아몬드형', '자기만족도 부족유형', '자기통제력 부족유형', '학습환경 부족유형', '진로이해 부족유형'];
export const SC_CUT = 60;

const GRADE_CODE = { '초등 4학년': 'E5M1', '초등 5학년': 'E5M1', '초등 6학년': 'E5M1', '중등 1학년': 'M1', '중등 2학년': 'M2M3', '중등 3학년': 'M2M3', '고등 1학년': 'H1H2', '고등 2학년': 'H1H2', '고등 3학년': 'H1H2' };
const LEVEL_CODE = { '최하위권': 'Z', '하위권': 'L', '중위권': 'G', '상위권': 'N' };
const TYPE_CODE = { '작은다이아몬드형': 'S', '큰다이아몬드형': 'B', '자기만족도 부족유형': 'O', '자기통제력 부족유형': 'T', '학습환경 부족유형': 'V', '진로이해 부족유형': 'J' };

// answers: 80개 (1~5, 미응답 0)
export const scAnswered = a => (a || []).filter(x => x >= 1 && x <= 5).length;
export function scScores(a) {
  return [0, 1, 2, 3].map(s => { let t = 0; for (let i = 0; i < 20; i++) t += (a && a[s * 20 + i]) || 0; return t; });
}

// 엑셀 매크로 '스타트체크로직'과 같은 순서로 판정
export function scType([SS, SC, SE, CU]) {
  const c = SC_CUT;
  if (SS >= c && SC >= c && SE >= c && CU >= c) return '큰다이아몬드형';
  if (SS < c && SC < c && SE < c) return '작은다이아몬드형';
  if (SS < c && SC < c && CU < c) return '작은다이아몬드형';
  if (SS < c && SE < c && CU < c) return '작은다이아몬드형';
  if (SC < c && SE < c && CU < c) return '작은다이아몬드형';
  if (SS >= c && SC >= c && SE >= c && CU < c) return '진로이해 부족유형';
  if (SS < c && SC >= c && SE >= c && CU < c && SS > CU) return '진로이해 부족유형';
  if (SS >= c && SC < c && SE >= c && CU < c && SC > CU) return '진로이해 부족유형';
  if (SS >= c && SC >= c && SE < c && CU < c && SE >= CU) return '진로이해 부족유형';
  if (SS < c && SC >= c && SE >= c && CU >= c) return '자기만족도 부족유형';
  if (SS < c && SC < c && SE >= c && CU >= c && SS <= SC) return '자기만족도 부족유형';
  if (SS < c && SC >= c && SE < c && CU >= c && SS <= SE) return '자기만족도 부족유형';
  if (SS < c && SC >= c && SE >= c && CU < c && SS <= CU) return '자기만족도 부족유형';
  if (SS >= c && SC < c && SE >= c && CU >= c) return '자기통제력 부족유형';
  if (SS < c && SC < c && SE >= c && CU >= c && SS > SC) return '자기통제력 부족유형';
  if (SS >= c && SC < c && SE < c && CU >= c && SC <= SE) return '자기통제력 부족유형';
  if (SS >= c && SC < c && SE >= c && CU < c && SC <= CU) return '자기통제력 부족유형';
  if (SS >= c && SC >= c && SE < c && CU >= c) return '학습환경 부족유형';
  if (SS >= c && SC < c && SE < c && CU >= c && SC > SE) return '학습환경 부족유형';
  if (SS < c && SC >= c && SE < c && CU >= c && SS > SE) return '학습환경 부족유형';
  if (SS >= c && SC >= c && SE < c && CU < c && SE < CU) return '학습환경 부족유형';
  return '';
}

export const SC_TRACK = code => code.startsWith('SP') ? '스터디+' : code[0] === 'C' ? '커리어' : code[0] === 'H' ? '해빗' : '스터디';

export function scCurriculum(grade, level, type) {
  const key = (GRADE_CODE[grade] || '') + (LEVEL_CODE[level] || '') + (TYPE_CODE[type] || '');
  const row = SC_PLAN[key];
  if (!row) return [];
  return row.map((code, i) => { const s = SC_STEPS[code] || [code, '']; return { n: i + 1, code, name: s[0], detail: s[1], track: SC_TRACK(code) }; });
}

// '중2', '고등학교 1학년' 같은 자유 입력에서 학년 추정
export function scGuessGrade(text) {
  const t = String(text || '').replace(/\s/g, '');
  const m = t.match(/(초|중|고)[^0-9]*([1-6])/);
  if (!m) return '';
  const g = { 초: '초등 ', 중: '중등 ', 고: '고등 ' }[m[1]] + m[2] + '학년';
  return SC_GRADES.includes(g) ? g : '';
}
