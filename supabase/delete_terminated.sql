-- 지금 '해지' 상태인 회원 계정을 지움 (로그인 정보·프로필·플래너 기록 전부, 되돌릴 수 없음)
delete from auth.users where id in (select id from public.profiles where role = 'student' and terminated);
select count(*) as 남은_해지_회원 from public.profiles where terminated;  -- 0 이면 완료
