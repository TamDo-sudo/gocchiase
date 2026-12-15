create type public.app_role as enum ('admin','qa','board','faculty_manager','lecturer','student');
create type public.teaching_mode as enum ('truc_tiep','truc_tuyen','ket_hop');
create type public.survey_status as enum ('draft','open','closed');
create type public.question_type as enum ('likert','open');
create type public.pdca_phase as enum ('plan','do','check','act');
create type public.plan_status as enum ('chua_thuc_hien','dang_thuc_hien','hoan_thanh','can_danh_gia_lai');

create table public.faculties (id uuid primary key default gen_random_uuid(), code text not null unique, name text not null, created_at timestamptz not null default now());
create table public.departments (id uuid primary key default gen_random_uuid(), faculty_id uuid not null references public.faculties(id) on delete restrict, code text not null unique, name text not null);
create index departments_faculty_idx on public.departments(faculty_id);
create table public.majors (id uuid primary key default gen_random_uuid(), faculty_id uuid not null references public.faculties(id) on delete restrict, code text not null unique, name text not null, program text not null default 'Chương trình chuẩn');
create index majors_faculty_idx on public.majors(faculty_id);
create table public.academic_years (id uuid primary key default gen_random_uuid(), name text not null unique);
create table public.semesters (id uuid primary key default gen_random_uuid(), academic_year_id uuid not null references public.academic_years(id) on delete restrict, name text not null, ordinal int not null unique, starts_on date, ends_on date);
create index semesters_year_idx on public.semesters(academic_year_id);

create table public.profiles (id uuid primary key references auth.users(id) on delete cascade, full_name text not null default '', email text, faculty_id uuid references public.faculties(id) on delete set null, created_at timestamptz not null default now());
create index profiles_faculty_idx on public.profiles(faculty_id);
create table public.user_roles (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade, role public.app_role not null, unique(user_id, role));
create table public.admin_allowlist (email text primary key);

create table public.lecturers (id uuid primary key default gen_random_uuid(), department_id uuid not null references public.departments(id) on delete restrict, code text not null unique, full_name text not null, academic_title text, email text unique, user_id uuid unique);
create index lecturers_department_idx on public.lecturers(department_id);
create table public.students (id uuid primary key default gen_random_uuid(), major_id uuid not null references public.majors(id) on delete restrict, code text not null unique, full_name text not null, cohort text, email text unique, user_id uuid unique);
create index students_major_idx on public.students(major_id);
create table public.courses (id uuid primary key default gen_random_uuid(), department_id uuid not null references public.departments(id) on delete restrict, code text not null unique, name text not null, credits int not null default 3);
create index courses_department_idx on public.courses(department_id);
create table public.course_classes (id uuid primary key default gen_random_uuid(), course_id uuid not null references public.courses(id) on delete restrict, lecturer_id uuid not null references public.lecturers(id) on delete restrict, semester_id uuid not null references public.semesters(id) on delete restrict, major_id uuid references public.majors(id) on delete set null, code text not null, mode public.teaching_mode not null default 'truc_tiep', unique(code, semester_id));
create index course_classes_course_idx on public.course_classes(course_id);
create index course_classes_lecturer_idx on public.course_classes(lecturer_id);
create index course_classes_semester_idx on public.course_classes(semester_id);
create index course_classes_major_idx on public.course_classes(major_id);
create table public.enrollments (id uuid primary key default gen_random_uuid(), student_id uuid not null references public.students(id) on delete cascade, class_id uuid not null references public.course_classes(id) on delete cascade, unique(student_id, class_id));
create index enrollments_class_idx on public.enrollments(class_id);

create table public.survey_criteria (id uuid primary key default gen_random_uuid(), ordinal int not null, name text not null, description text not null default '', weight numeric not null default 1, is_overall boolean not null default false, is_active boolean not null default true);
create table public.survey_questions (id uuid primary key default gen_random_uuid(), criterion_id uuid not null references public.survey_criteria(id) on delete restrict, ordinal int not null default 1, content text not null, type public.question_type not null default 'likert', allow_na boolean not null default true, is_required boolean not null default true, is_active boolean not null default true, faculty_id uuid references public.faculties(id) on delete cascade);
create index survey_questions_criterion_idx on public.survey_questions(criterion_id);
create index survey_questions_faculty_idx on public.survey_questions(faculty_id);
create table public.surveys (id uuid primary key default gen_random_uuid(), title text not null, description text not null default '', semester_id uuid not null references public.semesters(id) on delete restrict, faculty_id uuid references public.faculties(id) on delete set null, opens_at timestamptz not null, closes_at timestamptz not null, status public.survey_status not null default 'draft', created_by uuid, created_at timestamptz not null default now());
create index surveys_semester_idx on public.surveys(semester_id);
create index surveys_faculty_idx on public.surveys(faculty_id);

create table public.survey_participations (id uuid primary key default gen_random_uuid(), survey_id uuid not null references public.surveys(id) on delete cascade, class_id uuid not null references public.course_classes(id) on delete cascade, student_id uuid not null references public.students(id) on delete cascade, completed_on date not null default current_date, unique(survey_id, class_id, student_id));
create index survey_participations_class_idx on public.survey_participations(class_id);
create index survey_participations_student_idx on public.survey_participations(student_id);
create table public.survey_responses (id uuid primary key default gen_random_uuid(), survey_id uuid not null references public.surveys(id) on delete cascade, class_id uuid not null references public.course_classes(id) on delete cascade, submitted_on date not null default current_date);
create index survey_responses_class_idx on public.survey_responses(class_id);
create index survey_responses_survey_idx on public.survey_responses(survey_id);
create table public.response_details (id bigint generated always as identity primary key, response_id uuid not null references public.survey_responses(id) on delete cascade, question_id uuid not null references public.survey_questions(id) on delete restrict, score smallint check (score between 1 and 5), unique(response_id, question_id));
create index response_details_question_idx on public.response_details(question_id);
create table public.response_comments (id uuid primary key default gen_random_uuid(), response_id uuid not null references public.survey_responses(id) on delete cascade, question_id uuid not null references public.survey_questions(id) on delete restrict, content text not null);
create index response_comments_response_idx on public.response_comments(response_id);
create index response_comments_question_idx on public.response_comments(question_id);
create table public.survey_drafts (user_id uuid not null, survey_id uuid not null references public.surveys(id) on delete cascade, class_id uuid not null references public.course_classes(id) on delete cascade, answers jsonb not null default '{}'::jsonb, comments jsonb not null default '{}'::jsonb, updated_at timestamptz not null default now(), primary key (user_id, survey_id, class_id));

create table public.improvement_plans (id uuid primary key default gen_random_uuid(), title text not null, criterion_id uuid references public.survey_criteria(id) on delete set null, faculty_id uuid references public.faculties(id) on delete set null, lecturer_id uuid references public.lecturers(id) on delete set null, problem text not null default '', goal text not null default '', solution text not null default '', phase public.pdca_phase not null default 'plan', status public.plan_status not null default 'chua_thuc_hien', owner_name text not null default '', due_date date, progress int not null default 0 check (progress between 0 and 100), baseline_score numeric, result_score numeric, result text not null default '', evidence text not null default '', created_by uuid, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index improvement_plans_faculty_idx on public.improvement_plans(faculty_id);
create index improvement_plans_lecturer_idx on public.improvement_plans(lecturer_id);
create index improvement_plans_criterion_idx on public.improvement_plans(criterion_id);

create table public.audit_logs (id bigint generated always as identity primary key, actor_id uuid, action text not null, entity text not null, entity_id text, details jsonb, created_at timestamptz not null default now());
create index audit_logs_created_idx on public.audit_logs(created_at desc);
create table public.app_settings (id boolean primary key default true check (id), min_group_size int not null default 5, rating_bands jsonb not null, scale_labels jsonb not null, contact_email text not null default '');

grant select, insert, update, delete on public.faculties, public.departments, public.majors, public.academic_years, public.semesters, public.lecturers, public.students, public.courses, public.course_classes, public.enrollments, public.survey_criteria, public.survey_questions, public.surveys, public.survey_drafts, public.improvement_plans, public.app_settings to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, delete on public.user_roles to authenticated;
grant select on public.survey_participations, public.audit_logs to authenticated;
grant all on public.faculties, public.departments, public.majors, public.academic_years, public.semesters, public.lecturers, public.students, public.courses, public.course_classes, public.enrollments, public.survey_criteria, public.survey_questions, public.surveys, public.survey_drafts, public.improvement_plans, public.app_settings, public.profiles, public.user_roles, public.admin_allowlist, public.survey_participations, public.survey_responses, public.response_details, public.response_comments, public.audit_logs to service_role;

alter table public.faculties enable row level security;
alter table public.departments enable row level security;
alter table public.majors enable row level security;
alter table public.academic_years enable row level security;
alter table public.semesters enable row level security;
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.admin_allowlist enable row level security;
alter table public.lecturers enable row level security;
alter table public.students enable row level security;
alter table public.courses enable row level security;
alter table public.course_classes enable row level security;
alter table public.enrollments enable row level security;
alter table public.survey_criteria enable row level security;
alter table public.survey_questions enable row level security;
alter table public.surveys enable row level security;
alter table public.survey_participations enable row level security;
alter table public.survey_responses enable row level security;
alter table public.response_details enable row level security;
alter table public.response_comments enable row level security;
alter table public.survey_drafts enable row level security;
alter table public.improvement_plans enable row level security;
alter table public.audit_logs enable row level security;
alter table public.app_settings enable row level security;

create function public.has_role(_user_id uuid, _role public.app_role) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role) $$;
create function public.has_any_role(_user_id uuid, _roles public.app_role[]) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = any(_roles)) $$;
create function public.is_qa_admin() returns boolean language sql stable security definer set search_path = public as $$
  select public.has_any_role(auth.uid(), array['admin','qa']::public.app_role[]) $$;
create function public.is_staff_viewer() returns boolean language sql stable security definer set search_path = public as $$
  select public.has_any_role(auth.uid(), array['admin','qa','board','faculty_manager']::public.app_role[]) $$;
create function public.can_manage_faculty(_faculty uuid) returns boolean language sql stable security definer set search_path = public as $$
  select public.has_any_role(auth.uid(), array['admin','qa']::public.app_role[])
    or (public.has_role(auth.uid(), 'faculty_manager') and _faculty is not null and exists (select 1 from public.profiles p where p.id = auth.uid() and p.faculty_id = _faculty)) $$;
create function public.can_view_faculty(_faculty uuid) returns boolean language sql stable security definer set search_path = public as $$
  select public.has_role(auth.uid(), 'board') or public.can_manage_faculty(_faculty) $$;
create function public.dept_faculty(_dept uuid) returns uuid language sql stable security definer set search_path = public as $$
  select faculty_id from public.departments where id = _dept $$;
create function public.course_faculty(_course uuid) returns uuid language sql stable security definer set search_path = public as $$
  select d.faculty_id from public.courses c join public.departments d on d.id = c.department_id where c.id = _course $$;

do $$
declare
  r text[];
  rules text[][] := array[
    array['faculties','true','(select public.is_qa_admin())'],
    array['departments','true','(select public.is_qa_admin())'],
    array['majors','true','(select public.is_qa_admin())'],
    array['academic_years','true','(select public.is_qa_admin())'],
    array['semesters','true','(select public.is_qa_admin())'],
    array['survey_criteria','true','(select public.is_qa_admin())'],
    array['survey_questions','true','(select public.is_qa_admin())'],
    array['surveys','true','(select public.is_qa_admin())'],
    array['app_settings','true','(select public.is_qa_admin())'],
    array['courses','true','public.can_manage_faculty(public.dept_faculty(department_id))'],
    array['course_classes','true','public.can_manage_faculty(public.course_faculty(course_id))'],
    array['lecturers','(select public.is_staff_viewer()) or user_id = (select auth.uid())','public.can_manage_faculty(public.dept_faculty(department_id))'],
    array['students','(select public.is_qa_admin()) or user_id = (select auth.uid())','(select public.is_qa_admin())'],
    array['enrollments','(select public.is_qa_admin()) or student_id in (select id from public.students where user_id = (select auth.uid()))','(select public.is_qa_admin())'],
    array['improvement_plans','public.can_view_faculty(faculty_id) or lecturer_id in (select id from public.lecturers where user_id = (select auth.uid()))','public.can_manage_faculty(faculty_id)']
  ];
begin
  foreach r slice 1 in array rules loop
    execute format('create policy "%s_select" on public.%I for select to authenticated using (%s)', r[1], r[1], r[2]);
    execute format('create policy "%s_insert" on public.%I for insert to authenticated with check (%s)', r[1], r[1], r[3]);
    execute format('create policy "%s_update" on public.%I for update to authenticated using (%s) with check (%s)', r[1], r[1], r[3], r[3]);
    execute format('create policy "%s_delete" on public.%I for delete to authenticated using (%s)', r[1], r[1], r[3]);
  end loop;
end $$;

create policy "profiles_select" on public.profiles for select to authenticated using (id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "profiles_update" on public.profiles for update to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "user_roles_select" on public.user_roles for select to authenticated using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "user_roles_insert" on public.user_roles for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "user_roles_delete" on public.user_roles for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "participations_select" on public.survey_participations for select to authenticated using ((select public.is_qa_admin()) or student_id in (select id from public.students where user_id = (select auth.uid())));
create policy "audit_logs_select" on public.audit_logs for select to authenticated using ((select public.is_qa_admin()));
create policy "drafts_select" on public.survey_drafts for select to authenticated using (user_id = (select auth.uid()));
create policy "drafts_insert" on public.survey_drafts for insert to authenticated with check (user_id = (select auth.uid()));
create policy "drafts_update" on public.survey_drafts for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "drafts_delete" on public.survey_drafts for delete to authenticated using (user_id = (select auth.uid()));

-- Signup: profile, admin allowlist, link to lecturer/student record by email
create function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(coalesce(new.email,''), '@', 1)), new.email)
  on conflict (id) do nothing;
  if new.email is not null then
    if exists (select 1 from public.admin_allowlist where lower(email) = lower(new.email)) then
      insert into public.user_roles (user_id, role) values (new.id, 'admin') on conflict do nothing;
    end if;
    update public.lecturers set user_id = new.id where lower(email) = lower(new.email) and user_id is null;
    if found then insert into public.user_roles (user_id, role) values (new.id, 'lecturer') on conflict do nothing; end if;
    update public.students set user_id = new.id where lower(email) = lower(new.email) and user_id is null;
    if found then insert into public.user_roles (user_id, role) values (new.id, 'student') on conflict do nothing; end if;
  end if;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create function public.log_audit() returns trigger language plpgsql security definer set search_path = public as $$
declare v jsonb := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
begin
  insert into public.audit_logs (actor_id, action, entity, entity_id, details)
  values (auth.uid(), tg_op, tg_table_name, coalesce(v->>'id', v->>'user_id'), v);
  return null;
end $$;

-- Student: list of surveys to take
create function public.my_survey_tasks() returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(t order by t.is_open desc, t.closes_at desc, t.course_name), '[]'::jsonb) from (
    select s.id as survey_id, s.title as survey_title, s.opens_at, s.closes_at,
      (s.status = 'open' and now() between s.opens_at and s.closes_at) as is_open,
      cc.id as class_id, cc.code as class_code, c.code as course_code, c.name as course_name, c.credits,
      l.full_name as lecturer_name, cc.mode::text as mode, sem.name as semester_name, ay.name as year_name,
      f.id as faculty_id, f.name as faculty_name, m.name as major_name, m.program,
      exists (select 1 from public.survey_participations p where p.survey_id = s.id and p.class_id = cc.id and p.student_id = st.id) as completed
    from public.students st
    join public.enrollments e on e.student_id = st.id
    join public.course_classes cc on cc.id = e.class_id
    join public.courses c on c.id = cc.course_id
    join public.departments d on d.id = c.department_id
    join public.faculties f on f.id = d.faculty_id
    join public.lecturers l on l.id = cc.lecturer_id
    join public.semesters sem on sem.id = cc.semester_id
    join public.academic_years ay on ay.id = sem.academic_year_id
    left join public.majors m on m.id = cc.major_id
    join public.surveys s on s.semester_id = cc.semester_id and (s.faculty_id is null or s.faculty_id = d.faculty_id) and s.status <> 'draft'
    where st.user_id = auth.uid()
  ) t $$;

-- Student: anonymous submission. Participation and answers are stored separately with no link.
create function public.submit_survey(_survey_id uuid, _class_id uuid, _answers jsonb, _comments jsonb) returns void language plpgsql security definer set search_path = public as $$
declare v_student uuid; v_faculty uuid; v_resp uuid; v_missing int;
begin
  select id into v_student from public.students where user_id = auth.uid();
  if v_student is null then raise exception 'Tài khoản chưa được liên kết với hồ sơ sinh viên.'; end if;
  if not exists (select 1 from public.enrollments where student_id = v_student and class_id = _class_id) then
    raise exception 'Bạn không thuộc lớp học phần này.'; end if;
  select d.faculty_id into v_faculty from public.course_classes cc join public.courses c on c.id = cc.course_id join public.departments d on d.id = c.department_id where cc.id = _class_id;
  if not exists (select 1 from public.surveys s join public.course_classes cc on cc.id = _class_id and cc.semester_id = s.semester_id
      where s.id = _survey_id and s.status = 'open' and now() between s.opens_at and s.closes_at and (s.faculty_id is null or s.faculty_id = v_faculty)) then
    raise exception 'Đợt khảo sát chưa mở hoặc đã đóng.'; end if;
  if exists (select 1 from public.survey_participations where survey_id = _survey_id and class_id = _class_id and student_id = v_student) then
    raise exception 'Bạn đã hoàn thành khảo sát này.'; end if;
  if jsonb_typeof(_answers) <> 'array' then raise exception 'Dữ liệu không hợp lệ.'; end if;
  select count(*) into v_missing from public.survey_questions q join public.survey_criteria c on c.id = q.criterion_id
   where q.is_active and c.is_active and q.type = 'likert' and q.is_required and (q.faculty_id is null or q.faculty_id = v_faculty)
     and not exists (select 1 from jsonb_array_elements(_answers) a where (a->>'question_id')::uuid = q.id
       and ((a->>'score') is not null or (q.allow_na and coalesce((a->>'na')::boolean, false))));
  if v_missing > 0 then raise exception 'Còn % câu hỏi bắt buộc chưa trả lời.', v_missing; end if;

  insert into public.survey_participations (survey_id, class_id, student_id) values (_survey_id, _class_id, v_student);
  insert into public.survey_responses (survey_id, class_id) values (_survey_id, _class_id) returning id into v_resp;
  insert into public.response_details (response_id, question_id, score)
    select distinct on (q.id) v_resp, q.id, (a->>'score')::smallint
    from jsonb_array_elements(_answers) a join public.survey_questions q on q.id = (a->>'question_id')::uuid
    where q.type = 'likert' and q.is_active and ((a->>'score') is not null or (q.allow_na and coalesce((a->>'na')::boolean, false)));
  if jsonb_typeof(_comments) = 'array' then
    insert into public.response_comments (response_id, question_id, content)
      select v_resp, q.id, left(btrim(a->>'content'), 2000)
      from jsonb_array_elements(_comments) a join public.survey_questions q on q.id = (a->>'question_id')::uuid
      where q.type = 'open' and length(btrim(coalesce(a->>'content', ''))) > 0;
  end if;
  delete from public.survey_drafts where user_id = auth.uid() and survey_id = _survey_id and class_id = _class_id;
end $$;

-- Report scope by role
create function public.report_scope(inout _faculty uuid, inout _lecturer uuid) language plpgsql stable security definer set search_path = public as $$
declare v_uid uuid := auth.uid();
begin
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

create function public.report_summary(_year uuid default null, _semester uuid default null, _faculty uuid default null, _major uuid default null, _lecturer uuid default null, _course uuid default null, _criterion uuid default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_k int; v_res jsonb;
begin
  select * into _faculty, _lecturer from public.report_scope(_faculty, _lecturer);
  select min_group_size into v_k from public.app_settings;
  v_k := coalesce(v_k, 5);
  with scope_all as (
    select cc.id as class_id, cc.lecturer_id, cc.course_id, cc.semester_id, d.faculty_id, d.id as department_id
    from public.course_classes cc join public.courses c on c.id = cc.course_id join public.departments d on d.id = c.department_id
    where (_faculty is null or d.faculty_id = _faculty) and (_major is null or cc.major_id = _major)
      and (_lecturer is null or cc.lecturer_id = _lecturer) and (_course is null or cc.course_id = _course)
  ), scope as (
    select sa.* from scope_all sa join public.semesters s on s.id = sa.semester_id
    where (_semester is null or s.id = _semester) and (_year is null or s.academic_year_id = _year)
  ), resp as (
    select r.id, sc.lecturer_id, sc.course_id, sc.faculty_id, sc.department_id from public.survey_responses r join scope sc on sc.class_id = r.class_id
  ), det as (
    select r.id as response_id, r.lecturer_id, r.course_id, r.faculty_id, r.department_id, q.criterion_id, dt.question_id, dt.score, c.weight, c.is_overall
    from resp r join public.response_details dt on dt.response_id = r.id
    join public.survey_questions q on q.id = dt.question_id join public.survey_criteria c on c.id = q.criterion_id
    where (_criterion is null or q.criterion_id = _criterion)
  ), cov as (
    select sc.class_id, sc.faculty_id, sv.id as survey_id from scope sc
    join public.surveys sv on sv.semester_id = sc.semester_id and (sv.faculty_id is null or sv.faculty_id = sc.faculty_id) and sv.status <> 'draft'
  ), elig as (
    select cov.faculty_id, count(*) as n from cov join public.enrollments e on e.class_id = cov.class_id group by cov.faculty_id
  ), part as (
    select cov.faculty_id, count(*) as n from cov join public.survey_participations p on p.class_id = cov.class_id and p.survey_id = cov.survey_id group by cov.faculty_id
  ), trend as (
    select s.id, ay.name || ' · ' || s.name as label, s.ordinal,
      round(sum(dt.score * c.weight) / nullif(sum(c.weight) filter (where dt.score is not null), 0), 2) as mean, count(distinct r.id) as n
    from scope_all sa join public.semesters s on s.id = sa.semester_id join public.academic_years ay on ay.id = s.academic_year_id
    join public.survey_responses r on r.class_id = sa.class_id join public.response_details dt on dt.response_id = r.id
    join public.survey_questions q on q.id = dt.question_id join public.survey_criteria c on c.id = q.criterion_id
    where (_criterion is null or q.criterion_id = _criterion)
    group by s.id, ay.name having count(distinct r.id) >= v_k
  )
  select jsonb_build_object(
    'suppressed', false, 'min_group', v_k,
    'kpis', jsonb_build_object(
      'eligible', (select coalesce(sum(n), 0) from elig), 'participated', (select coalesce(sum(n), 0) from part),
      'responses', (select count(*) from resp), 'lecturers', (select count(distinct lecturer_id) from resp), 'courses', (select count(distinct course_id) from resp),
      'overall', (select round(sum(score * weight) / nullif(sum(weight) filter (where score is not null), 0), 2) from det),
      'active_surveys', (select count(*) from public.surveys where status = 'open' and now() between opens_at and closes_at)),
    'by_criterion', (select coalesce(jsonb_agg(x order by x.ordinal), '[]'::jsonb) from (
       select c.id, c.ordinal, c.name, c.weight, round(avg(d.score), 2) as mean, count(d.score) as n from det d join public.survey_criteria c on c.id = d.criterion_id group by c.id) x),
    'by_question', (select coalesce(jsonb_agg(x order by x.criterion_ordinal, x.ordinal), '[]'::jsonb) from (
       select q.id, c.ordinal as criterion_ordinal, c.name as criterion_name, q.ordinal, q.content, round(avg(d.score), 2) as mean, count(d.score) as n,
         count(*) filter (where d.score is null) as na, count(*) filter (where d.score >= 4) as agree
       from det d join public.survey_questions q on q.id = d.question_id join public.survey_criteria c on c.id = q.criterion_id group by q.id, c.ordinal, c.name) x),
    'likert', (select coalesce(jsonb_agg(jsonb_build_object('score', score, 'count', cnt) order by score), '[]'::jsonb) from (select score, count(*) as cnt from det where score is not null group by score) x),
    'satisfaction', (select jsonb_build_object('satisfied', count(*) filter (where score >= 4), 'neutral', count(*) filter (where score = 3), 'dissatisfied', count(*) filter (where score <= 2)) from det where is_overall and score is not null),
    'by_faculty', (select coalesce(jsonb_agg(x order by x.name), '[]'::jsonb) from (
       select f.id, f.code, f.name, round(sum(d.score * d.weight) / nullif(sum(d.weight) filter (where d.score is not null), 0), 2) as mean, count(distinct d.response_id) as n
       from det d join public.faculties f on f.id = d.faculty_id group by f.id having count(distinct d.response_id) >= v_k) x),
    'by_faculty_criterion', (select coalesce(jsonb_agg(x), '[]'::jsonb) from (
       select f.code as faculty, c.ordinal, c.name, round(avg(d.score), 2) as mean
       from det d join public.faculties f on f.id = d.faculty_id join public.survey_criteria c on c.id = d.criterion_id group by f.code, c.ordinal, c.name having count(distinct d.response_id) >= v_k) x),
    'by_department', (select coalesce(jsonb_agg(x order by x.mean desc), '[]'::jsonb) from (
       select dp.id, dp.name, f.name as faculty, round(sum(d.score * d.weight) / nullif(sum(d.weight) filter (where d.score is not null), 0), 2) as mean, count(distinct d.response_id) as n
       from det d join public.departments dp on dp.id = d.department_id join public.faculties f on f.id = dp.faculty_id group by dp.id, f.name having count(distinct d.response_id) >= v_k) x),
    'by_lecturer', (select coalesce(jsonb_agg(x order by x.mean desc), '[]'::jsonb) from (
       select l.id, l.code, l.full_name as name, dp.name as department, round(sum(d.score * d.weight) / nullif(sum(d.weight) filter (where d.score is not null), 0), 2) as mean, count(distinct d.response_id) as n
       from det d join public.lecturers l on l.id = d.lecturer_id join public.departments dp on dp.id = l.department_id group by l.id, dp.name having count(distinct d.response_id) >= v_k) x),
    'by_course', (select coalesce(jsonb_agg(x order by x.mean desc), '[]'::jsonb) from (
       select c.id, c.code, c.name, round(sum(d.score * d.weight) / nullif(sum(d.weight) filter (where d.score is not null), 0), 2) as mean, count(distinct d.response_id) as n
       from det d join public.courses c on c.id = d.course_id group by c.id having count(distinct d.response_id) >= v_k) x),
    'participation', (select coalesce(jsonb_agg(jsonb_build_object('faculty', f.name, 'code', f.code, 'eligible', e.n, 'participated', coalesce(p.n, 0)) order by f.name), '[]'::jsonb)
       from elig e join public.faculties f on f.id = e.faculty_id left join part p on p.faculty_id = e.faculty_id),
    'trend', (select coalesce(jsonb_agg(jsonb_build_object('label', label, 'mean', mean, 'n', n) order by ordinal), '[]'::jsonb) from trend)
  ) into v_res;
  if (v_res->'kpis'->>'responses')::int < v_k then
    return jsonb_build_object('suppressed', true, 'min_group', v_k, 'kpis', jsonb_build_object(
      'eligible', v_res->'kpis'->'eligible', 'participated', v_res->'kpis'->'participated', 'responses', v_res->'kpis'->'responses', 'active_surveys', v_res->'kpis'->'active_surveys'),
      'participation', v_res->'participation');
  end if;
  return v_res;
end $$;

create function public.report_comments(_year uuid default null, _semester uuid default null, _faculty uuid default null, _major uuid default null, _lecturer uuid default null, _course uuid default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_k int; v_n int; v_res jsonb;
begin
  select * into _faculty, _lecturer from public.report_scope(_faculty, _lecturer);
  select coalesce(min_group_size, 5) into v_k from public.app_settings;
  v_k := coalesce(v_k, 5);
  with resp as (
    select r.id from public.survey_responses r join public.course_classes cc on cc.id = r.class_id
    join public.courses c on c.id = cc.course_id join public.departments d on d.id = c.department_id join public.semesters s on s.id = cc.semester_id
    where (_faculty is null or d.faculty_id = _faculty) and (_major is null or cc.major_id = _major) and (_lecturer is null or cc.lecturer_id = _lecturer)
      and (_course is null or cc.course_id = _course) and (_semester is null or s.id = _semester) and (_year is null or s.academic_year_id = _year)
  )
  select (select count(*) from resp), (select coalesce(jsonb_agg(x), '[]'::jsonb) from (
      select q.ordinal, q.content as question, rc.content from public.response_comments rc join resp on resp.id = rc.response_id
      join public.survey_questions q on q.id = rc.question_id order by q.ordinal, md5(rc.id::text) limit 400) x)
  into v_n, v_res;
  if v_n < v_k then return jsonb_build_object('suppressed', true, 'min_group', v_k, 'items', '[]'::jsonb); end if;
  return jsonb_build_object('suppressed', false, 'min_group', v_k, 'items', v_res);
end $$;

create function public.survey_progress(_survey uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_faculty uuid; v_lect uuid;
begin
  select * into v_faculty, v_lect from public.report_scope(null, null);
  if v_lect is not null then raise exception 'Bạn không có quyền xem tiến độ.'; end if;
  return (select coalesce(jsonb_agg(x order by x.faculty, x.course_name), '[]'::jsonb) from (
    select cc.id as class_id, cc.code as class_code, c.name as course_name, l.full_name as lecturer_name, f.name as faculty,
      (select count(*) from public.enrollments e where e.class_id = cc.id) as enrolled,
      (select count(*) from public.survey_participations p where p.class_id = cc.id and p.survey_id = sv.id) as participated
    from public.surveys sv join public.course_classes cc on cc.semester_id = sv.semester_id
    join public.courses c on c.id = cc.course_id join public.departments d on d.id = c.department_id join public.faculties f on f.id = d.faculty_id
    join public.lecturers l on l.id = cc.lecturer_id
    where sv.id = _survey and (sv.faculty_id is null or sv.faculty_id = d.faculty_id) and (v_faculty is null or d.faculty_id = v_faculty)) x);
end $$;

create function public.export_backup() returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'Chỉ quản trị viên được sao lưu dữ liệu.'; end if;
  return jsonb_build_object(
    'exported_at', now(),
    'faculties', (select coalesce(jsonb_agg(t), '[]'::jsonb) from public.faculties t),
    'departments', (select coalesce(jsonb_agg(t), '[]'::jsonb) from public.departments t),
    'majors', (select coalesce(jsonb_agg(t), '[]'::jsonb) from public.majors t),
    'academic_years', (select coalesce(jsonb_agg(t), '[]'::jsonb) from public.academic_years t),
    'semesters', (select coalesce(jsonb_agg(t), '[]'::jsonb) from public.semesters t),
    'lecturers', (select coalesce(jsonb_agg(t), '[]'::jsonb) from public.lecturers t),
    'students', (select coalesce(jsonb_agg(t), '[]'::jsonb) from public.students t),
    'courses', (select coalesce(jsonb_agg(t), '[]'::jsonb) from public.courses t),
    'course_classes', (select coalesce(jsonb_agg(t), '[]'::jsonb) from public.course_classes t),
    'enrollments', (select coalesce(jsonb_agg(t), '[]'::jsonb) from public.enrollments t),
    'survey_criteria', (select coalesce(jsonb_agg(t), '[]'::jsonb) from public.survey_criteria t),
    'survey_questions', (select coalesce(jsonb_agg(t), '[]'::jsonb) from public.survey_questions t),
    'surveys', (select coalesce(jsonb_agg(t), '[]'::jsonb) from public.surveys t),
    'survey_participations', (select coalesce(jsonb_agg(t), '[]'::jsonb) from public.survey_participations t),
    'survey_responses', (select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'survey_id', r.survey_id, 'class_id', r.class_id, 'submitted_on', r.submitted_on,
        'answers', (select jsonb_object_agg(d.question_id, d.score) from public.response_details d where d.response_id = r.id),
        'comments', (select jsonb_object_agg(c.question_id, c.content) from public.response_comments c where c.response_id = r.id))), '[]'::jsonb) from public.survey_responses r),
    'improvement_plans', (select coalesce(jsonb_agg(t), '[]'::jsonb) from public.improvement_plans t),
    'app_settings', (select to_jsonb(t) from public.app_settings t),
    'user_roles', (select coalesce(jsonb_agg(t), '[]'::jsonb) from public.user_roles t),
    'profiles', (select coalesce(jsonb_agg(t), '[]'::jsonb) from public.profiles t));
end $$;

revoke execute on function public.has_role(uuid, public.app_role), public.has_any_role(uuid, public.app_role[]), public.is_qa_admin(), public.is_staff_viewer(), public.can_manage_faculty(uuid), public.can_view_faculty(uuid), public.dept_faculty(uuid), public.course_faculty(uuid), public.my_survey_tasks(), public.submit_survey(uuid, uuid, jsonb, jsonb), public.report_scope(uuid, uuid), public.report_summary(uuid, uuid, uuid, uuid, uuid, uuid, uuid), public.report_comments(uuid, uuid, uuid, uuid, uuid, uuid), public.survey_progress(uuid), public.export_backup(), public.handle_new_user(), public.log_audit() from public, anon;
grant execute on function public.has_role(uuid, public.app_role), public.has_any_role(uuid, public.app_role[]), public.is_qa_admin(), public.is_staff_viewer(), public.can_manage_faculty(uuid), public.can_view_faculty(uuid), public.dept_faculty(uuid), public.course_faculty(uuid), public.my_survey_tasks(), public.submit_survey(uuid, uuid, jsonb, jsonb), public.report_summary(uuid, uuid, uuid, uuid, uuid, uuid, uuid), public.report_comments(uuid, uuid, uuid, uuid, uuid, uuid), public.survey_progress(uuid), public.export_backup() to authenticated, service_role;

-- ===================== Reference data: criteria, questions, settings =====================
insert into public.app_settings (min_group_size, rating_bands, scale_labels) values (5,
  '[{"label":"Rất thấp","min":1,"max":1.8},{"label":"Thấp","min":1.81,"max":2.6},{"label":"Trung bình","min":2.61,"max":3.4},{"label":"Khá","min":3.41,"max":4.2},{"label":"Tốt","min":4.21,"max":5}]'::jsonb,
  '["Hoàn toàn không đồng ý","Không đồng ý","Bình thường","Đồng ý","Hoàn toàn đồng ý"]'::jsonb);

insert into public.survey_criteria (ordinal, name, description, is_overall) values
 (2,'Công tác chuẩn bị và tổ chức giảng dạy','Khả năng chuẩn bị và tổ chức hoạt động giảng dạy của giảng viên.',false),
 (3,'Nội dung và chất lượng kiến thức giảng dạy','Chất lượng nội dung học thuật và tính phù hợp của kiến thức.',false),
 (4,'Phương pháp và kỹ năng sư phạm','Năng lực triển khai phương pháp dạy học của giảng viên.',false),
 (5,'Năng lực chuyên môn và khả năng truyền đạt','Năng lực chuyên môn và kỹ năng giao tiếp học thuật.',false),
 (6,'Tương tác và hỗ trợ người học','Mức độ quan tâm, hỗ trợ và tương tác giữa giảng viên với sinh viên.',false),
 (7,'Kiểm tra, đánh giá và phản hồi kết quả học tập','Tính khoa học, minh bạch và công bằng trong kiểm tra đánh giá.',false),
 (8,'Ứng dụng công nghệ và học liệu số','Mức độ ứng dụng công nghệ trong hoạt động dạy học.',false),
 (9,'Môi trường và điều kiện học tập','Các yếu tố môi trường và điều kiện hỗ trợ hoạt động giảng dạy.',false),
 (10,'Kết quả và hiệu quả học tập','Cảm nhận của sinh viên về kết quả đạt được sau học phần. Không thay thế việc đo lường chuẩn đầu ra bằng minh chứng học thuật.',false),
 (11,'Đạo đức nghề nghiệp và văn hóa giáo dục','Thái độ, chuẩn mực nghề nghiệp và trách nhiệm của giảng viên.',false),
 (12,'Đánh giá tổng thể và mức độ hài lòng','Mức độ hài lòng chung và ý kiến đóng góp của sinh viên.',true);

insert into public.survey_questions (criterion_id, ordinal, content, type, allow_na, is_required)
select c.id, t.ord, t.content, t.typ::public.question_type, t.typ = 'likert', t.typ = 'likert'
from (values
 (2,1,'Giảng viên cung cấp đề cương học phần đầy đủ trước khi bắt đầu môn học.','likert'),
 (2,2,'Giảng viên giới thiệu rõ mục tiêu và chuẩn đầu ra học phần.','likert'),
 (2,3,'Nội dung giảng dạy được triển khai theo đúng kế hoạch.','likert'),
 (2,4,'Giảng viên thông báo rõ lịch học và kế hoạch giảng dạy.','likert'),
 (2,5,'Giảng viên chuẩn bị đầy đủ tài liệu và học liệu phục vụ môn học.','likert'),
 (2,6,'Nội dung giảng dạy được phân bổ hợp lý theo thời lượng.','likert'),
 (2,7,'Giảng viên đảm bảo thời gian lên lớp theo quy định.','likert'),
 (2,8,'Các hoạt động giảng dạy được tổ chức có hệ thống.','likert'),
 (2,9,'Giảng viên thông báo rõ yêu cầu và phương pháp đánh giá học phần.','likert'),
 (2,10,'Giảng viên thực hiện đúng kế hoạch giảng dạy đã công bố.','likert'),
 (3,1,'Nội dung giảng dạy phù hợp với mục tiêu học phần.','likert'),
 (3,2,'Nội dung giảng dạy bám sát chuẩn đầu ra.','likert'),
 (3,3,'Kiến thức được trình bày chính xác và có tính khoa học.','likert'),
 (3,4,'Nội dung học tập có tính cập nhật.','likert'),
 (3,5,'Nội dung học phần có tính ứng dụng thực tiễn.','likert'),
 (3,6,'Kiến thức được sắp xếp từ cơ bản đến nâng cao.','likert'),
 (3,7,'Nội dung học tập có sự liên kết giữa lý thuyết và thực hành.','likert'),
 (3,8,'Giảng viên cung cấp ví dụ minh họa phù hợp.','likert'),
 (3,9,'Nội dung học phần có sự liên hệ với thực tiễn nghề nghiệp.','likert'),
 (3,10,'Khối lượng kiến thức phù hợp với thời lượng và số tín chỉ.','likert'),
 (4,1,'Giảng viên sử dụng phương pháp giảng dạy phù hợp với đặc điểm học phần.','likert'),
 (4,2,'Giảng viên kết hợp linh hoạt nhiều phương pháp dạy học.','likert'),
 (4,3,'Giảng viên khuyến khích sinh viên chủ động học tập.','likert'),
 (4,4,'Giảng viên sử dụng phương pháp dạy học lấy người học làm trung tâm.','likert'),
 (4,5,'Giảng viên tổ chức thảo luận nhóm và hoạt động tương tác.','likert'),
 (4,6,'Giảng viên khuyến khích tư duy phản biện và sáng tạo.','likert'),
 (4,7,'Giảng viên hướng dẫn sinh viên giải quyết vấn đề thực tiễn.','likert'),
 (4,8,'Giảng viên sử dụng các tình huống thực tế trong giảng dạy.','likert'),
 (4,9,'Giảng viên hướng dẫn sinh viên tự học và nghiên cứu.','likert'),
 (4,10,'Phương pháp giảng dạy phù hợp với trình độ và khả năng tiếp thu của sinh viên.','likert'),
 (5,1,'Giảng viên thể hiện kiến thức chuyên môn vững vàng.','likert'),
 (5,2,'Giảng viên giải thích kiến thức rõ ràng và dễ hiểu.','likert'),
 (5,3,'Giảng viên có khả năng diễn đạt logic và mạch lạc.','likert'),
 (5,4,'Giảng viên giải đáp chính xác các câu hỏi chuyên môn.','likert'),
 (5,5,'Giảng viên có khả năng liên hệ kiến thức với thực tiễn.','likert'),
 (5,6,'Giảng viên thể hiện sự tự tin và chuyên nghiệp.','likert'),
 (5,7,'Giảng viên sử dụng ngôn ngữ phù hợp.','likert'),
 (5,8,'Giảng viên biết cách tạo hứng thú học tập.','likert'),
 (5,9,'Giảng viên có khả năng xử lý những vấn đề phát sinh trong giờ học.','likert'),
 (5,10,'Giảng viên thể hiện tinh thần trách nhiệm trong hoạt động giảng dạy.','likert'),
 (6,1,'Giảng viên tạo điều kiện để sinh viên đặt câu hỏi.','likert'),
 (6,2,'Giảng viên lắng nghe ý kiến của sinh viên.','likert'),
 (6,3,'Giảng viên phản hồi câu hỏi một cách rõ ràng.','likert'),
 (6,4,'Giảng viên hỗ trợ sinh viên khi gặp khó khăn trong học tập.','likert'),
 (6,5,'Giảng viên phản hồi thắc mắc trong thời gian hợp lý.','likert'),
 (6,6,'Giảng viên khuyến khích sinh viên tham gia xây dựng bài học.','likert'),
 (6,7,'Giảng viên tôn trọng sự khác biệt về quan điểm.','likert'),
 (6,8,'Giảng viên có thái độ thân thiện và cởi mở.','likert'),
 (6,9,'Giảng viên đảm bảo sự công bằng trong tương tác với sinh viên.','likert'),
 (6,10,'Giảng viên tạo môi trường học tập tích cực và an toàn.','likert'),
 (7,1,'Hình thức đánh giá được thông báo rõ ràng từ đầu học phần.','likert'),
 (7,2,'Tiêu chí chấm điểm được công khai và minh bạch.','likert'),
 (7,3,'Nội dung kiểm tra phù hợp với nội dung đã giảng dạy.','likert'),
 (7,4,'Phương pháp đánh giá phù hợp với chuẩn đầu ra học phần.','likert'),
 (7,5,'Hình thức kiểm tra đa dạng và phù hợp.','likert'),
 (7,6,'Giảng viên đánh giá kết quả học tập công bằng.','likert'),
 (7,7,'Giảng viên phản hồi kết quả học tập kịp thời.','likert'),
 (7,8,'Giảng viên giải thích rõ những sai sót trong bài làm.','likert'),
 (7,9,'Điểm số phản ánh tương đối chính xác năng lực học tập.','likert'),
 (7,10,'Giảng viên tạo cơ hội để sinh viên cải thiện kết quả học tập.','likert'),
 (8,1,'Giảng viên sử dụng công nghệ hỗ trợ giảng dạy hiệu quả.','likert'),
 (8,2,'Bài giảng điện tử được thiết kế rõ ràng và dễ theo dõi.','likert'),
 (8,3,'Giảng viên sử dụng hệ thống quản lý học tập (LMS) phù hợp.','likert'),
 (8,4,'Tài liệu học tập trực tuyến dễ dàng truy cập.','likert'),
 (8,5,'Giảng viên sử dụng công cụ tương tác trong lớp học.','likert'),
 (8,6,'Các tài nguyên học tập số có nội dung phù hợp.','likert'),
 (8,7,'Giảng viên hướng dẫn sinh viên sử dụng nền tảng học tập.','likert'),
 (8,8,'Hoạt động giảng dạy trực tuyến được tổ chức hiệu quả (nếu có).','likert'),
 (8,9,'Công nghệ được sử dụng để nâng cao trải nghiệm học tập.','likert'),
 (8,10,'Hệ thống học liệu số hỗ trợ tốt cho quá trình tự học.','likert'),
 (9,1,'Phòng học đảm bảo điều kiện tổ chức giảng dạy.','likert'),
 (9,2,'Trang thiết bị phục vụ giảng dạy hoạt động tốt.','likert'),
 (9,3,'Không gian lớp học tạo điều kiện thuận lợi cho tương tác.','likert'),
 (9,4,'Hệ thống mạng Internet đáp ứng nhu cầu học tập.','likert'),
 (9,5,'Thư viện cung cấp tài liệu phù hợp với học phần.','likert'),
 (9,6,'Hệ thống học liệu của nhà trường dễ tiếp cận.','likert'),
 (9,7,'Cơ sở vật chất hỗ trợ tốt cho hoạt động thực hành.','likert'),
 (9,8,'Môi trường học tập đảm bảo sự an toàn và thân thiện.','likert'),
 (9,9,'Các dịch vụ hỗ trợ học tập đáp ứng nhu cầu sinh viên.','likert'),
 (9,10,'Điều kiện học tập nhìn chung đáp ứng yêu cầu của học phần.','likert'),
 (10,1,'Sinh viên hiểu rõ những kiến thức trọng tâm của học phần.','likert'),
 (10,2,'Sinh viên đạt được các mục tiêu học tập đã đề ra.','likert'),
 (10,3,'Học phần giúp nâng cao kiến thức chuyên môn.','likert'),
 (10,4,'Học phần phát triển khả năng tư duy và phân tích.','likert'),
 (10,5,'Học phần nâng cao khả năng vận dụng kiến thức.','likert'),
 (10,6,'Học phần phát triển kỹ năng làm việc nhóm.','likert'),
 (10,7,'Học phần hỗ trợ khả năng tự học và nghiên cứu.','likert'),
 (10,8,'Học phần giúp sinh viên phát triển năng lực giải quyết vấn đề.','likert'),
 (10,9,'Kiến thức học phần có giá trị đối với định hướng nghề nghiệp.','likert'),
 (10,10,'Sinh viên cảm nhận được sự tiến bộ về năng lực sau khi hoàn thành học phần.','likert'),
 (11,1,'Giảng viên có thái độ tôn trọng sinh viên.','likert'),
 (11,2,'Giảng viên thực hiện đúng quy định chuyên môn.','likert'),
 (11,3,'Giảng viên đảm bảo tính công bằng trong giảng dạy.','likert'),
 (11,4,'Giảng viên không có hành vi phân biệt đối xử.','likert'),
 (11,5,'Giảng viên tôn trọng quyền riêng tư của sinh viên.','likert'),
 (11,6,'Giảng viên có tinh thần trách nhiệm cao.','likert'),
 (11,7,'Giảng viên thể hiện sự tận tâm với hoạt động giáo dục.','likert'),
 (11,8,'Giảng viên có tác phong sư phạm phù hợp.','likert'),
 (11,9,'Giảng viên tiếp nhận phản hồi với thái độ cầu thị.','likert'),
 (11,10,'Giảng viên góp phần xây dựng văn hóa học đường tích cực.','likert'),
 (12,1,'Tôi hài lòng với chất lượng giảng dạy của học phần.','likert'),
 (12,2,'Tôi hài lòng với phương pháp giảng dạy của giảng viên.','likert'),
 (12,3,'Học phần đáp ứng kỳ vọng ban đầu của tôi.','likert'),
 (12,4,'Tôi đánh giá cao tinh thần trách nhiệm của giảng viên.','likert'),
 (12,5,'Tôi cảm thấy thời gian học tập được sử dụng hiệu quả.','likert'),
 (12,6,'Tôi sẵn sàng giới thiệu học phần này cho sinh viên khác.','likert'),
 (12,7,'Theo bạn, điểm mạnh nổi bật nhất trong hoạt động giảng dạy của giảng viên là gì?','open'),
 (12,8,'Những hạn chế nào cần được cải thiện?','open'),
 (12,9,'Bạn có đề xuất gì để nâng cao chất lượng học phần?','open'),
 (12,10,'Bạn mong muốn giảng viên thay đổi hoặc bổ sung điều gì trong phương pháp giảng dạy?','open')
) t(crit, ord, content, typ) join public.survey_criteria c on c.ordinal = t.crit;
update public.survey_questions q set allow_na = false from public.survey_criteria c where c.id = q.criterion_id and c.is_overall and q.type = 'likert';

-- ===================== Sample data =====================
insert into public.faculties (code, name) values ('SOICT','Trường Công nghệ Thông tin và Truyền thông'),('SEEE','Trường Điện - Điện tử'),('SME','Trường Cơ khí'),('SEM','Viện Kinh tế và Quản lý');
insert into public.departments (faculty_id, code, name) select f.id, t.code, t.name from (values
 ('SOICT','KHMT','Bộ môn Khoa học máy tính'),('SOICT','CNPM','Bộ môn Công nghệ phần mềm'),
 ('SEEE','DTVT','Bộ môn Điện tử viễn thông'),('SEEE','TDH','Bộ môn Tự động hóa'),
 ('SME','CTM','Bộ môn Công nghệ chế tạo máy'),('SME','CDT','Bộ môn Cơ điện tử'),
 ('SEM','QTKD','Bộ môn Quản trị kinh doanh'),('SEM','KTH','Bộ môn Kinh tế học')) t(f, code, name) join public.faculties f on f.code = t.f;
insert into public.majors (faculty_id, code, name, program) select f.id, t.code, t.name, t.program from (values
 ('SOICT','IT1','Khoa học máy tính','Chương trình chuẩn'),('SOICT','IT2','Kỹ thuật máy tính','Chương trình tiên tiến'),
 ('SEEE','ET1','Kỹ thuật điện tử - viễn thông','Chương trình chuẩn'),('SEEE','EE2','Kỹ thuật điều khiển và tự động hóa','Chương trình chuẩn'),
 ('SME','ME1','Kỹ thuật cơ điện tử','Chương trình chuẩn'),('SME','ME2','Kỹ thuật cơ khí','Chương trình chất lượng cao'),
 ('SEM','EM1','Quản trị kinh doanh','Chương trình chuẩn'),('SEM','EM3','Kinh tế công nghiệp','Chương trình chuẩn')) t(f, code, name, program) join public.faculties f on f.code = t.f;
insert into public.academic_years (name) values ('2024-2025'),('2025-2026'),('2026-2027');
insert into public.semesters (academic_year_id, name, ordinal, starts_on, ends_on) select y.id, t.name, t.ord, t.s::date, t.e::date from (values
 ('2024-2025','Học kỳ 2',20242,'2025-02-10','2025-06-29'),('2025-2026','Học kỳ 1',20251,'2025-09-08','2026-01-18'),
 ('2025-2026','Học kỳ 2',20252,'2026-02-09','2026-06-28'),('2026-2027','Học kỳ 1',20261,'2026-09-07','2027-01-17')) t(y, name, ord, s, e) join public.academic_years y on y.name = t.y;
insert into public.lecturers (department_id, code, full_name, academic_title) select d.id, t.code, t.name, t.title from (values
 ('KHMT','GV001','Nguyễn Minh Khoa','PGS.TS.'),('KHMT','GV002','Trần Thị Thu Hà','TS.'),
 ('CNPM','GV003','Lê Quang Huy','TS.'),('CNPM','GV004','Phạm Ngọc Lan','ThS.'),
 ('DTVT','GV005','Hoàng Đức Thắng','PGS.TS.'),('DTVT','GV006','Vũ Thị Mai Anh','TS.'),
 ('TDH','GV007','Đặng Văn Sơn','TS.'),('TDH','GV008','Bùi Thanh Tùng','ThS.'),
 ('CTM','GV009','Ngô Hải Long','PGS.TS.'),('CTM','GV010','Đỗ Thị Hồng Nhung','TS.'),
 ('CDT','GV011','Phan Anh Tuấn','TS.'),('CDT','GV012','Lý Minh Châu','ThS.'),
 ('QTKD','GV013','Trịnh Thu Trang','TS.'),('QTKD','GV014','Dương Quốc Bảo','ThS.'),
 ('KTH','GV015','Mai Văn Phúc','PGS.TS.'),('KTH','GV016','Cao Thị Bích Ngọc','TS.')) t(d, code, name, title) join public.departments d on d.code = t.d;
insert into public.courses (department_id, code, name, credits) select d.id, t.code, t.name, t.credits from (values
 ('KHMT','IT3011','Cấu trúc dữ liệu và thuật toán',3),('KHMT','IT3160','Nhập môn Trí tuệ nhân tạo',3),
 ('CNPM','IT3180','Nhập môn Công nghệ phần mềm',3),('CNPM','IT4409','Công nghệ Web và dịch vụ trực tuyến',3),
 ('DTVT','ET2040','Cấu kiện điện tử',3),('DTVT','ET3220','Điện tử số',3),
 ('TDH','EE3280','Lý thuyết điều khiển tự động',3),('TDH','EE3410','Điện tử công suất',3),
 ('CTM','ME3110','Vật liệu chất dẻo và composite',2),('CTM','ME3171','Công nghệ chế tạo máy',3),
 ('CDT','ME3210','Robot công nghiệp',3),('CDT','ME4082','Hệ thống cơ điện tử',3),
 ('QTKD','EM3100','Quản trị học đại cương',2),('QTKD','EM3211','Marketing căn bản',3),
 ('KTH','EM1100','Kinh tế học vi mô',3),('KTH','EM1110','Kinh tế học vĩ mô',3)) t(d, code, name, credits) join public.departments d on d.code = t.d;

insert into public.students (major_id, code, full_name, cohort)
select m.id, '2023' || lpad(g.i::text, 4, '0'),
  (array['Nguyễn','Trần','Lê','Phạm','Hoàng','Vũ','Đặng','Bùi'])[1 + g.i % 8] || ' ' ||
  (array['Văn','Thị','Minh','Thu','Đức','Ngọc','Quang'])[1 + g.i % 7] || ' ' ||
  (array['An','Bình','Chi','Dũng','Giang','Hà','Khánh','Linh','Minh','Nam','Phương','Quân','Sơn','Trang','Tú','Vy','Yến'])[1 + g.i % 17],
  'K68'
from generate_series(1, 160) g(i)
join (select id, row_number() over (order by code) as rn from public.majors) m on m.rn = (g.i - 1) / 20 + 1;

insert into public.course_classes (course_id, lecturer_id, semester_id, major_id, code, mode)
select c.id,
  (select l.id from public.lecturers l where l.department_id = c.department_id order by l.code offset ((s.ordinal + c.rn) % 2) limit 1),
  s.id,
  (select m.id from public.majors m where m.faculty_id = d.faculty_id order by m.code offset (c.rn % 2) limit 1),
  c.code || '-' || s.ordinal,
  (array['truc_tiep','truc_tiep','truc_tiep','ket_hop','truc_tuyen'])[1 + (c.rn + s.ordinal) % 5]::public.teaching_mode
from (select *, row_number() over (order by code) as rn from public.courses) c
join public.departments d on d.id = c.department_id cross join public.semesters s;

insert into public.enrollments (student_id, class_id) select st.id, cc.id from public.course_classes cc join public.students st on st.major_id = cc.major_id;

insert into public.surveys (title, description, semester_id, opens_at, closes_at, status)
select 'Khảo sát chất lượng giảng dạy ' || s.name || ' năm học ' || y.name, 'Lấy ý kiến phản hồi của sinh viên về hoạt động giảng dạy các học phần trong học kỳ.', s.id,
  case when s.ordinal = 20261 then timestamptz '2026-12-01 00:00+07' else (s.ends_on - 35)::timestamptz end,
  case when s.ordinal = 20261 then timestamptz '2027-01-10 23:59+07' else (s.ends_on - 5)::timestamptz end,
  case when s.ordinal = 20261 then 'open' else 'closed' end::public.survey_status
from public.semesters s join public.academic_years y on y.id = s.academic_year_id;

insert into public.survey_participations (survey_id, class_id, student_id, completed_on)
select sv.id, cc.id, e.student_id, (sv.opens_at + (random() * 12) * interval '1 day')::date
from public.surveys sv join public.semesters s on s.id = sv.semester_id join public.course_classes cc on cc.semester_id = sv.semester_id
join public.enrollments e on e.class_id = cc.id
where random() < case when s.ordinal = 20261 then 0.45 else 0.62 + (abs(hashtext('p' || cc.id::text)::bigint) % 28) / 100.0 end;

insert into public.survey_responses (survey_id, class_id, submitted_on) select survey_id, class_id, completed_on from public.survey_participations;

insert into public.response_details (response_id, question_id, score)
select r.id, q.id,
  case when q.allow_na and random() < 0.02 then null else
    greatest(1, least(5, round((
      3.45 + (abs(hashtext('b' || r.class_id::text)::bigint) % 100) / 100.0
      + (s.ordinal - 20242) * 0.012
      + case c.ordinal when 9 then -0.6 when 8 then -0.35 when 7 then -0.25 when 4 then -0.1 when 11 then 0.2 when 5 then 0.12 else 0 end
      + ((abs(hashtext('r' || r.id::text)::bigint) % 100) - 50) / 100.0 * 0.9
      + (random() + random() + random() - 1.5) * 1.3)::numeric)))::smallint end
from public.survey_responses r join public.course_classes cc on cc.id = r.class_id join public.semesters s on s.id = cc.semester_id
cross join public.survey_questions q join public.survey_criteria c on c.id = q.criterion_id
where q.type = 'likert';

insert into public.response_comments (response_id, question_id, content)
select r.id, q.id, (case q.ordinal
  when 7 then array['Thầy cô giảng bài rõ ràng, có nhiều ví dụ thực tế.','Giảng viên nhiệt tình, sẵn sàng giải đáp thắc mắc ngoài giờ.','Kiến thức chuyên môn vững, liên hệ tốt với thực tiễn nghề nghiệp.','Bài giảng có hệ thống, dễ theo dõi.','Tạo không khí lớp học cởi mở, khuyến khích sinh viên phát biểu.']
  when 8 then array['Tốc độ giảng ở một số buổi còn nhanh.','Phản hồi bài tập và điểm thành phần còn chậm.','Phòng học đôi lúc máy chiếu hoạt động không ổn định.','Tài liệu trên hệ thống học trực tuyến cập nhật chưa kịp thời.','Thời lượng thực hành còn ít so với lý thuyết.']
  when 9 then array['Bổ sung thêm bài tập tình huống và dự án nhóm.','Tăng thời lượng thực hành tại phòng thí nghiệm.','Mời chuyên gia doanh nghiệp chia sẻ kinh nghiệm.','Công bố tiêu chí chấm điểm chi tiết hơn từ đầu kỳ.','Cải thiện mạng Internet và thiết bị phòng học.']
  else array['Nên có thêm hoạt động thảo luận nhóm trên lớp.','Mong thầy cô sử dụng nhiều công cụ tương tác trực tuyến hơn.','Giảng chậm hơn ở các nội dung khó và tóm tắt cuối buổi.','Bổ sung video bài giảng để sinh viên tự ôn tập.','Tăng phản hồi cá nhân cho bài tập lớn.'] end)[1 + floor(random() * 5)::int]
from public.survey_responses r cross join public.survey_questions q
where q.type = 'open' and random() < 0.22;

insert into public.improvement_plans (title, criterion_id, faculty_id, problem, goal, solution, phase, status, owner_name, due_date, progress, baseline_score, result_score, result, evidence)
select t.title, c.id, f.id, t.problem, t.goal, t.solution, t.phase::public.pdca_phase, t.status::public.plan_status, t.owner, t.due::date, t.progress, t.base, t.res, t.result, t.evidence
from (values
 ('Nâng cấp thiết bị trình chiếu và mạng tại phòng học',9,null,'Điểm nhóm Môi trường và điều kiện học tập thấp nhất toàn trường; sinh viên phản ánh máy chiếu và Internet chưa ổn định.','Điểm trung bình nhóm 9 đạt từ 3,60 trở lên sau hai học kỳ.','Rà soát thiết bị các tòa nhà giảng đường, thay thế máy chiếu hỏng, bổ sung điểm phát Wi-Fi.','do','dang_thuc_hien','Phòng Cơ sở vật chất','2027-03-31',45,3.21,null::numeric,'',''),
 ('Bồi dưỡng thiết kế bài giảng số và sử dụng LMS',8,'SME','Giảng viên chưa khai thác hết hệ thống quản lý học tập; học liệu số cập nhật chậm.','100% học phần của Trường Cơ khí có học liệu số đầy đủ trên LMS.','Tổ chức 3 khóa bồi dưỡng thiết kế bài giảng điện tử; phân công trợ giảng hỗ trợ.','plan','chua_thuc_hien','Trường Cơ khí','2027-05-15',0,3.42,null,'',''),
 ('Chuẩn hóa quy trình phản hồi kết quả học tập',7,'SOICT','Sinh viên phản ánh phản hồi bài tập, điểm thành phần còn chậm.','Phản hồi điểm thành phần trong vòng 10 ngày sau hạn nộp.','Ban hành hướng dẫn rubric và thời hạn phản hồi; theo dõi qua LMS.','check','can_danh_gia_lai','Bộ môn Công nghệ phần mềm','2026-12-31',80,3.55,3.71,'Điểm nhóm 7 tăng 0,16 sau một học kỳ; cần khảo sát lại để khẳng định.','Biên bản họp bộ môn tháng 10/2026'),
 ('Tăng cường phương pháp dạy học tích cực',4,'SEEE','Hoạt động thảo luận nhóm và tình huống thực tế còn hạn chế ở một số học phần.','Điểm nhóm Phương pháp sư phạm đạt mức Tốt.','Tập huấn phương pháp dạy học dựa trên dự án; dự giờ chia sẻ kinh nghiệm.','act','hoan_thanh','Trường Điện - Điện tử','2026-06-30',100,3.78,4.02,'Đã chuẩn hóa thành hướng dẫn dự giờ định kỳ mỗi học kỳ.','Kế hoạch tập huấn và báo cáo tổng kết HK2 2025-2026'),
 ('Mở rộng học liệu thư viện cho các học phần kinh tế',9,'SEM','Tài liệu tham khảo cập nhật cho học phần kinh tế còn thiếu.','Bổ sung tối thiểu 40 đầu sách và cơ sở dữ liệu điện tử.','Lập danh mục đề xuất, phối hợp Thư viện mua bổ sung.','do','dang_thuc_hien','Viện Kinh tế và Quản lý','2027-02-28',30,3.3,null,'','')
) t(title, crit, fcode, problem, goal, solution, phase, status, owner, due, progress, base, res, result, evidence)
join public.survey_criteria c on c.ordinal = t.crit left join public.faculties f on f.code = t.fcode;

-- Audit triggers (after seeding)
do $$ declare t text; begin
  foreach t in array array['surveys','survey_criteria','survey_questions','user_roles','improvement_plans','app_settings','faculties','departments','majors','lecturers','courses','course_classes'] loop
    execute format('create trigger audit_%I after insert or update or delete on public.%I for each row execute function public.log_audit()', t, t);
  end loop;
end $$;