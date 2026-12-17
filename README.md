# 공부9도 플래너 (테스트 버전)

공부 코칭 수업용 실시간 플래너. 학생 플래너(주간·일간·월간·누적·성적), 코치 관리 화면, 학부모 리포트.

## 회원
- 아이디·비밀번호로 가입 (학생 / 코치)
- 코치는 가입하면 **초대 코드**가 생김 → 학생이 가입할 때(또는 '내 정보'에서) 코드를 넣으면 그 코치의 담당 회원이 됨
- 학생 데이터는 회원별로 저장, 학생과 담당 코치만 보고 고칠 수 있음
- 같은 플래너를 학생·코치가 동시에 열면 실시간으로 맞춰짐

## 서버 연결 (Supabase)
`SUPABASE_URL`, `SUPABASE_ANON_KEY` 가 없으면 **체험 모드**(브라우저에만 저장)로 동작.

1. supabase.com 에서 새 프로젝트 만들기 (무료)
2. SQL Editor 에 `supabase/schema.sql` 전체를 붙여 넣고 Run
3. Authentication > Sign In / Providers > Email 에서 **Confirm email 끄기** (아이디 가입이라 메일 인증을 안 씀)
4. Project Settings > API Keys 의 Project URL, publishable key 를 `src/config.js` 에 넣기 (또는 저장소 Actions Variables `SUPABASE_URL`, `SUPABASE_ANON_KEY`)
5. 관리자 계정: Authentication > Users > Add user 로 관리자 이메일 계정을 만든 뒤 `supabase/admin_account.sql` 실행 → 그 이메일로 로그인하면 바로 관리자 페이지 (관리자는 가입으로 만들 수 없음)

## 개발
```
npm install
npm run dev
```
`main` 에 push 하면 GitHub Actions 가 빌드해서 GitHub Pages 로 배포.
