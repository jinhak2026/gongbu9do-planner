# 공부9도 플래너 (테스트 버전)

공부 코칭 수업용 실시간 플래너. 학생 플래너(주간·일간·월간·누적·성적), 코치 관리 화면, 학부모 리포트.

## 회원
- 가입 없음. 관리자 페이지 '명단 올리기'에 상세실적 엑셀을 올리면 공부9도 상품 회원과 담당 코치 계정이 만들어짐
- 코치 아이디 = 코치ID, 회원 아이디 = 회원아이디. 처음 비밀번호 = 아이디, 첫 로그인 때 재설정
- 로그인: 아이디 + 이름 + 비밀번호, '자동 로그인' 선택 가능
- 공부9도 상품이 모두 휴회로 끝난 회원은 '해지' 표시 (계정 유지, 코치가 목록에서 삭제 가능)
- 학생 데이터는 회원별로 저장, 학생과 담당 코치만 보고 고칠 수 있음
- 같은 플래너를 학생·코치가 동시에 열면 실시간으로 맞춰짐

## 서버 연결 (Supabase)
`SUPABASE_URL`, `SUPABASE_ANON_KEY` 가 없으면 **체험 모드**(브라우저에만 저장)로 동작.

1. supabase.com 에서 새 프로젝트 만들기 (무료)
2. SQL Editor 에 `supabase/schema.sql` 전체를 붙여 넣고 Run
3. Authentication > Sign In / Providers > Email 에서 **Confirm email 끄기** (아이디 가입이라 메일 인증을 안 씀)
4. Project Settings > API Keys 의 Project URL, publishable key 를 `src/config.js` 에 넣기 (또는 저장소 Actions Variables `SUPABASE_URL`, `SUPABASE_ANON_KEY`)
5. 관리자 계정: Authentication > Users > Add user 로 관리자 이메일 계정을 만든 뒤 `supabase/admin_account.sql` 실행 → 그 이메일로 로그인하면 바로 관리자 페이지 (관리자는 가입으로 만들 수 없음)
6. `supabase/roster.sql` 실행 (명단 올리기용), Authentication > Sign In / Providers 에서 **Allow new users to sign up 끄기**

## 개발
```
npm install
npm run dev
```
`main` 에 push 하면 GitHub Actions 가 빌드해서 GitHub Pages 로 배포.

## 회원별 워크북
- 주소: 회원 `#/workbook`, 코치 `#/workbook/회원id` (코치 화면의 '워크북 열기')
- 서버: `supabase/workbook.sql` 을 SQL Editor 에서 한 번 실행한 뒤에 배포
- 화면은 `public/workbook/index.html` 한 파일(따로 만든 결과물)이고, 저장과 동기화는 `src/pages/Workbook.jsx` 가 맡음
- 워크북에서 넣은 할 일·시험·매주 고정은 실제 플래너 기록에 들어감: 규칙은 `src/wbplan.js` 와 `supabase/workbook.sql` 의 `patch_plan` (둘이 같아야 함)

## 과제
- 회원: 플래너의 '과제' 탭(마감일 칸에도 표시). 코치: `#/homework`
- 서버: `supabase/homework.sql` 을 SQL Editor 에서 한 번 실행한 뒤에 배포. 과제는 플래너 기록과 따로 `homework` 표에 저장
- 파일: 서버 함수 `homework-files`(Verify JWT 끄기)가 구글 드라이브의 '공부9도 과제' 폴더에 저장. Secrets 에 `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` 을 넣고, 관리자 페이지 '과제 저장소'에서 드라이브를 연결해야 파일을 쓸 수 있음 (연결 전에는 파일 칸만 잠김)
- 구글 클라이언트의 돌아올 주소: `https://<프로젝트>.supabase.co/functions/v1/homework-files`, 권한은 `drive.file` 하나
- 과제로 줄 워크북 목록은 빌드할 때 `public/workbook/index.html` 의 목차에서 뽑음
