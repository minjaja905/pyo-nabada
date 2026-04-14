-- 표나바다 Supabase Schema
-- Supabase 대시보드 > SQL Editor에서 실행

-- 1. 프로필 테이블 (패스 잔액 관리)
create table if not exists profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  pass_count int not null default 3,
  created_at timestamptz default now()
);

-- 2. 티켓 테이블
create table if not exists tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade not null,
  from_station text not null,
  to_station text not null,
  date date not null,
  time time not null,
  train_type text,
  train_no text,
  car_no text,
  seat_no text,
  contact_type text not null default 'kakao', -- 'kakao' | 'sms' | 'app'
  contact_value text,
  status text not null default 'open',        -- 'open' | 'claimed' | 'expired'
  created_at timestamptz default now()
);

-- 3. 트랜잭션 테이블 (수령 기록)
create table if not exists transactions (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid references tickets(id) on delete cascade not null,
  giver_id uuid references profiles(id) not null,
  taker_id uuid references profiles(id) not null,
  created_at timestamptz default now()
);

-- 4. RLS 활성화
alter table profiles enable row level security;
alter table tickets enable row level security;
alter table transactions enable row level security;

-- 5. RLS 정책
-- profiles: 본인만 읽기/수정
create policy "profiles_select" on profiles for select using (auth.uid() = id);
create policy "profiles_update" on profiles for update using (auth.uid() = id);
create policy "profiles_insert" on profiles for insert with check (auth.uid() = id);

-- tickets: 누구나 open 목록 조회 / 본인만 등록·수정
create policy "tickets_select_open" on tickets for select using (status = 'open' or auth.uid() = user_id);
create policy "tickets_insert" on tickets for insert with check (auth.uid() = user_id);
create policy "tickets_update_own" on tickets for update using (auth.uid() = user_id);

-- transactions: 본인 관련 기록만 조회
create policy "transactions_select" on transactions for select
  using (auth.uid() = giver_id or auth.uid() = taker_id);

-- 6. 수령 처리 RPC (원자적 트랜잭션)
create or replace function claim_ticket(p_ticket_id uuid, p_taker_id uuid)
returns void
language plpgsql
security definer
as $$
declare
  v_giver_id uuid;
  v_taker_passes int;
begin
  -- 티켓 유효성 확인
  select user_id into v_giver_id
  from tickets
  where id = p_ticket_id and status = 'open'
  for update;

  if v_giver_id is null then
    raise exception '이미 수령됐거나 없는 티켓입니다.';
  end if;

  if v_giver_id = p_taker_id then
    raise exception '본인 티켓은 수령할 수 없습니다.';
  end if;

  -- 수령자 패스 확인
  select pass_count into v_taker_passes
  from profiles
  where id = p_taker_id
  for update;

  if v_taker_passes < 1 then
    raise exception '패스가 부족합니다.';
  end if;

  -- 처리
  update tickets set status = 'claimed' where id = p_ticket_id;
  update profiles set pass_count = pass_count - 1 where id = p_taker_id;
  update profiles set pass_count = pass_count + 1 where id = v_giver_id;
  insert into transactions (ticket_id, giver_id, taker_id)
    values (p_ticket_id, v_giver_id, p_taker_id);
end;
$$;
