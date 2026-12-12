-- 한성교회 새 홈페이지 · 교역자 글 올리기
-- Supabase SQL Editor에 전부 붙여 넣고 Run 한 번. 표 이름이 모두 hs_ 로 시작한다.

create extension if not exists pgcrypto with schema extensions;

-- 1. 글
create table if not exists hs_post (
  id         bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  board      text   not null,                    -- 게시판 코드 (worship01_1 ...)
  title      text   not null,
  date       date   not null default current_date,
  writer     text   not null default '',         -- 올린 사람
  preacher   text   not null default '',         -- 설교/인도
  bible      text   not null default '',         -- 본문 말씀
  youtube    text[] not null default '{}',
  body       text   not null default '',
  images     text[] not null default '{}',
  files      jsonb  not null default '[]'::jsonb
);
create index if not exists hs_post_board_idx on hs_post (board, date desc, id desc);

-- 2. 올릴 때 쓰는 암호 한 개
create table if not exists hs_key (
  id      int  primary key default 1,
  pw_hash text not null,
  constraint hs_key_one check (id = 1)
);

alter table hs_post enable row level security;
alter table hs_key  enable row level security;

-- 홈페이지는 글을 읽기만 한다. 쓰기는 아래 함수로만.
drop policy if exists hs_post_read on hs_post;
create policy hs_post_read on hs_post for select to anon, authenticated using (true);
grant select on hs_post to anon, authenticated;
revoke all on hs_key from anon, authenticated;

-- 3. 암호 확인
create or replace function hs_ok(p_pw text) returns boolean
language sql security definer set search_path = public, extensions as $$
  select exists (select 1 from hs_key where id = 1 and pw_hash = crypt(p_pw, pw_hash))
$$;

-- 4. 암호 정하기 / 바꾸기 (처음 한 번은 p_old 를 빈 칸으로)
create or replace function hs_pw_set(p_old text, p_new text) returns boolean
language plpgsql security definer set search_path = public, extensions as $$
begin
  if coalesce(length(p_new), 0) < 4 then raise exception 'pw'; end if;
  if not exists (select 1 from hs_key where id = 1) then
    insert into hs_key (id, pw_hash) values (1, crypt(p_new, gen_salt('bf')));
    return true;
  end if;
  if not hs_ok(p_old) then return false; end if;
  update hs_key set pw_hash = crypt(p_new, gen_salt('bf')) where id = 1;
  return true;
end $$;

-- 5. 글 올리기
create or replace function hs_add(
  p_pw text, p_board text, p_title text, p_date date, p_writer text,
  p_preacher text, p_bible text, p_youtube text[], p_body text, p_images text[], p_files jsonb
) returns bigint
language plpgsql security definer set search_path = public, extensions as $$
declare new_id bigint;
begin
  if not hs_ok(p_pw) then raise exception 'pw'; end if;
  if coalesce(length(trim(p_title)), 0) < 1 or length(p_title) > 200 then raise exception 'title'; end if;
  insert into hs_post (board, title, date, writer, preacher, bible, youtube, body, images, files)
  values (p_board, trim(p_title), coalesce(p_date, current_date),
          left(coalesce(p_writer, ''), 40), left(coalesce(p_preacher, ''), 40), left(coalesce(p_bible, ''), 80),
          coalesce(p_youtube, '{}'), coalesce(p_body, ''), coalesce(p_images, '{}'), coalesce(p_files, '[]'::jsonb))
  returning id into new_id;
  return new_id;
end $$;

-- 6. 고치기
create or replace function hs_edit(
  p_pw text, p_id bigint, p_board text, p_title text, p_date date, p_writer text,
  p_preacher text, p_bible text, p_youtube text[], p_body text, p_images text[], p_files jsonb
) returns boolean
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not hs_ok(p_pw) then raise exception 'pw'; end if;
  if coalesce(length(trim(p_title)), 0) < 1 then raise exception 'title'; end if;
  update hs_post set board = p_board, title = trim(p_title), date = coalesce(p_date, date),
         writer = left(coalesce(p_writer, ''), 40), preacher = left(coalesce(p_preacher, ''), 40),
         bible = left(coalesce(p_bible, ''), 80), youtube = coalesce(p_youtube, '{}'),
         body = coalesce(p_body, ''), images = coalesce(p_images, '{}'), files = coalesce(p_files, '[]'::jsonb)
   where id = p_id;
  return found;
end $$;

-- 7. 지우기
create or replace function hs_del(p_pw text, p_id bigint) returns boolean
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not hs_ok(p_pw) then raise exception 'pw'; end if;
  delete from hs_post where id = p_id;
  return found;
end $$;

grant execute on function hs_ok(text), hs_pw_set(text, text),
  hs_add(text, text, text, date, text, text, text, text[], text, text[], jsonb),
  hs_edit(text, bigint, text, text, date, text, text, text, text[], text, text[], jsonb),
  hs_del(text, bigint) to anon, authenticated;

-- 8. 사진과 첨부파일 넣는 곳
insert into storage.buckets (id, name, public) values ('hansung', 'hansung', true)
on conflict (id) do update set public = true;

drop policy if exists hs_file_read on storage.objects;
create policy hs_file_read on storage.objects for select to anon, authenticated
  using (bucket_id = 'hansung');
drop policy if exists hs_file_add on storage.objects;
create policy hs_file_add on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'hansung');

-- ──────────────────────────────────────────────────────────────
-- 9. 올릴 때 쓸 암호 정하기
--    아래 줄의 바꿀암호 를 교역자에게 알려 줄 암호로 바꾼 뒤, 그 줄만 골라 Run.
--    나중에 바꿀 때는 첫 칸에 지금 암호, 둘째 칸에 새 암호.
-- select hs_pw_set('', '바꿀암호');
