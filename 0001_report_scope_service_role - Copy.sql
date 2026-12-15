create or replace function public.report_scope(inout _faculty uuid, inout _lecturer uuid) language plpgsql stable security definer set search_path = public as $$
declare v_uid uuid := auth.uid();
begin
  if auth.role() = 'service_role' then return; end if;
  if v_uid is null then raise exception 'Chưa đăng nhập.'; end if;
  if public.has_any_role(v_uid, array['admin','qa','board']::public.app_role[]) then return; end if;
  if public.has_role(v_uid, 'faculty_manager') then
    select faculty_id into _faculty from public.profiles where id = v_uid;
    if _faculty is null then raise exception 'Tài khoản cán bộ khoa chưa được gán khoa.'; end if;
    return;
  end if;
  if public.has_role(v_uid, 'lecturer') then
    select id into _lecturer from public.lecturers where user_id = v_uid;
    if _lecturer is null then raise exception 'Tài khoản chưa được liên kết với hồ sơ giảng viên.'; end if;
    return;
  end if;
  raise exception 'Bạn không có quyền xem báo cáo.';
end $$;