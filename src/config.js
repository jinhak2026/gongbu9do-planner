// Supabase 연결 정보 (공개용 값이라 코드에 넣어도 괜찮아요. 데이터 보호는 supabase/schema.sql 의 권한 규칙이 맡아요.)
// 둘 다 비우면 "체험 모드"(이 브라우저에만 저장)로 돌아가요.
const OFF = import.meta.env.VITE_OFFLINE === '1';
// 한 파일짜리 오프라인 버전에는 워크북이 없음 (VITE_BOOK=1 은 시험용)
export const HAS_BOOK = !OFF || import.meta.env.VITE_BOOK === '1';
export const SUPABASE_URL = OFF ? '' : import.meta.env.VITE_SUPABASE_URL || 'https://mwjkiopangmfynwvpuyp.supabase.co';
export const SUPABASE_ANON_KEY = OFF ? '' : import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_ks2Z09ZADyS6RpScSnpo7g_jFrZZU0I';
