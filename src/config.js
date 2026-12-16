// Supabase 연결 정보. 비워 두면 "체험 모드"(이 브라우저에만 저장)로 돌아가요.
// Supabase 대시보드 > Project Settings > API 에서 Project URL 과 anon public key 를 복사해 넣으면 됩니다.
// (anon key 는 공개용 키라 여기에 넣어도 괜찮아요. 데이터 보호는 supabase/schema.sql 의 권한 규칙이 맡아요.)
export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || '';
export const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
