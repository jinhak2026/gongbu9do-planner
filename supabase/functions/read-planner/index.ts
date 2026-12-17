// 종이 플래너 사진을 읽어 할 일·완료 체크·타임테이블을 JSON으로 돌려주는 함수.
// 비밀값: GEMINI_API_KEY (Supabase > Edge Functions > Secrets). 선택: GEMINI_MODEL
let cached: string[] | null = null;
// 이 키로 쓸 수 있는 Flash 모델을 직접 물어봐서 최신 것부터 써요 (모델 이름이 바뀌어도 그대로 동작).
async function pickModels(key: string): Promise<string[]> {
  if (cached) return cached;
  const pref = Deno.env.get('GEMINI_MODEL');
  let names: string[] = [];
  try {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': key } });
    const j = await r.json();
    names = (j.models || []).filter((m: { supportedGenerationMethods?: string[] }) => (m.supportedGenerationMethods || []).includes('generateContent'))
      .map((m: { name: string }) => m.name.replace('models/', ''));
  } catch (_) { /* ignore */ }
  const ver = (n: string) => parseFloat((n.match(/(\d+(\.\d+)?)/) || ['0'])[0]);
  const flash = names.filter(n => /flash/.test(n) && !/(lite|image|tts|live|audio|exp|thinking|robotics|embedding)/.test(n))
    .sort((a, b) => ver(b) - ver(a) || Number(/preview/.test(a)) - Number(/preview/.test(b)));
  // 붐빌 때를 대비해 여러 세대의 Flash와 가벼운 Flash-Lite까지 차례로 써 봐요
  const lite = names.filter(n => /flash-lite/.test(n) && !/(image|tts|live|audio|exp|preview)/.test(n)).sort((a, b) => ver(b) - ver(a));
  const majors: string[] = []; const seen = new Set<number>();
  for (const n of flash) { const m = Math.floor(ver(n)); if (!seen.has(m)) { seen.add(m); majors.push(n); } }
  cached = [...new Set([pref, ...flash.slice(0, 3), ...majors, ...lite.slice(0, 2)].filter(Boolean) as string[])].slice(0, 8);
  if (!cached.length) cached = ['gemini-flash-latest'];
  return cached;
}
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const SUBJ = ['kor', 'math', 'eng', 'sci', 'soc', 'etc'];
const schema = {
  type: 'OBJECT',
  properties: {
    date: { type: 'STRING', description: '플래너에 적힌 날짜를 M.D 형식으로 (예: 12.17). 안 보이면 빈 문자열' },
    tasks: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          subject: { type: 'STRING', enum: SUBJ },
          text: { type: 'STRING' },
          minutes: { type: 'INTEGER' },
          done: { type: 'BOOLEAN' },
        },
        required: ['subject', 'text', 'minutes', 'done'],
      },
    },
    timetable: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          hour: { type: 'INTEGER', description: '0~23시' },
          from_slot: { type: 'INTEGER', description: '0~5 (10분 칸, 0 = 00~10분)' },
          to_slot: { type: 'INTEGER', description: '0~5, from_slot 이상' },
          subject: { type: 'STRING', enum: SUBJ },
        },
        required: ['hour', 'from_slot', 'to_slot', 'subject'],
      },
    },
    memo: { type: 'STRING', description: '피드백·메모 칸에 적힌 글, 없으면 빈 문자열' },
  },
  required: ['date', 'tasks', 'timetable', 'memo'],
};

const PROMPT = `이 사진은 한국 학생이 손으로 쓴 종이 공부 플래너야. 보이는 그대로만 옮겨 적어 줘. 없는 내용을 지어내지 마.
- tasks: 할 일 목록(TASKS 칸)의 각 줄. text는 적힌 그대로. subject는 과목 표시(국/수/영/과/사, 국어/수학/영어/과학/사회/한국사 등)를 보고 kor, math, eng, sci, soc 중 하나, 모르겠으면 etc.
  minutes는 적힌 예상 시간(분), 없으면 0. done은 체크(✓, O, 줄 긋기, 색칠 등) 표시가 있으면 true.
- timetable: 오른쪽 10분 단위 시간표(TIME TABLE)에서 색칠되거나 칠해진 칸. 한 시간 줄에서 이어서 칠해진 구간마다 하나씩. 칸은 한 시간에 6칸(10분씩), 왼쪽부터 from_slot 0~5. 색으로 과목을 알 수 있으면 넣고 모르면 etc. 시간표가 없거나 비어 있으면 빈 배열.
- date: 날짜가 적혀 있으면 M.D 형식.
- memo: 메모·피드백 칸의 글.`;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const key = Deno.env.get('GEMINI_API_KEY');
    if (!key) return json({ error: '서버에 GEMINI_API_KEY 가 설정되지 않았어요' }, 500);
    const { image, mime } = await req.json();
    if (!image || typeof image !== 'string' || image.length > 8_000_000) return json({ error: '사진이 없거나 너무 커요' }, 400);
    // 생각(thinking) 단계를 끄거나 줄여서 빠르게 — 옮겨 적기에는 필요 없어요
    const thinking = (m: string) => /2\.5/.test(m) ? { thinkingBudget: 0 } : /gemini-3/.test(m) ? { thinkingLevel: 'low' } : undefined;
    const bodyFor = (m: string) => ({
      contents: [{ parts: [{ inline_data: { mime_type: mime || 'image/jpeg', data: image } }, { text: PROMPT }] }],
      generationConfig: { responseMimeType: 'application/json', responseSchema: schema, temperature: 0, ...(thinking(m) ? { thinkingConfig: thinking(m) } : {}) },
    });
    let lastErr = ''; let busy = 0; let tries = 0;
    const t0 = Date.now();
    const models = await pickModels(key);
    for (const model of [...models, ...models]) {   // 다 붐비면 한 바퀴 더
      if (Date.now() - t0 > 100_000) break;
      if (tries === models.length) { if (busy < tries) break; await new Promise(r => setTimeout(r, 3000)); }
      tries++;
      const ac = new AbortController(); const tm = setTimeout(() => ac.abort(), 60_000);
      let r: Response | null = null;
      try {
        r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
          method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify(bodyFor(model)), signal: ac.signal,
        });
      } catch (e) { lastErr += ` ${model} 시간 초과;`; console.log('read-planner', model, 'timeout', Date.now() - t0); continue; }
      finally { clearTimeout(tm); }
      if (!r) continue;
      console.log('read-planner', model, r.status, Date.now() - t0, 'ms');
      if (!r.ok) {
        if (r.status === 503 || r.status === 500) busy++;
        lastErr += ` ${model} ${r.status} ${(await r.text()).slice(0, 160)};`;
        if (r.status === 429) return json({ error: '오늘 무료 사용량이 다 찼어요. 잠시 뒤나 내일 다시 해 주세요' }, 429);
        continue;
      }
      const out = await r.json();
      const text = out?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text || '').join('') || '';
      try {
        const parsed = JSON.parse(text);
        console.log('read-planner ok', model, (parsed.tasks || []).length, 'tasks', (parsed.timetable || []).length, 'blocks');
        return json({ model, ...parsed });
      } catch { lastErr += ` ${model} 응답 해석 실패;`; }
    }
    console.log('read-planner fail', lastErr);
    if (busy && busy >= tries - 1) return json({ error: '지금 사진 읽는 AI(구글)가 붐벼서 답을 못 받았어요. 1~2분 뒤에 다시 해 주세요' }, 503);
    return json({ error: '사진을 읽지 못했어요. 잠시 뒤 다시 해 주세요' }, 502);
  } catch (e) {
    return json({ error: String(e?.message || e) }, 500);
  }
});
