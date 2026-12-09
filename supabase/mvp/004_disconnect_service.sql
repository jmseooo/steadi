-- 004: 연동 연결 해제 함수 (002 실행 뒤 한 번 실행)
--
-- 연결 해제 = 앞으로 안 가져오기. 지금까지 가져온 원본 기록·경험 카드는 남긴다 (카드의 근거라서).
-- - connections: 지우지 않고 status = 'off' (다시 연결할 때 고른 범위를 기억, 새벽 배치는 off를 건너뜀)
-- - connection_secrets: 토큰은 바로 지운다. 브라우저 정책이 없어 사용자 권한으로는 못 지우므로 이 함수로만
-- 모든 기록까지 지우는 건 회원 탈퇴(auth.users 삭제 → cascade).

create or replace function public.disconnect_service(p_service text)
returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_id uuid;
begin
  if v_user is null then
    raise exception '로그인이 필요해요' using errcode = '42501';
  end if;

  update public.connections set status = 'off'
  where user_id = v_user and service = p_service
  returning id into v_id;

  if v_id is null then
    return false; -- 연결한 적 없는 서비스
  end if;

  delete from public.connection_secrets where connection_id = v_id and user_id = v_user;
  return true;
end $$;

revoke all on function public.disconnect_service(text) from public, anon;
grant execute on function public.disconnect_service(text) to authenticated;
