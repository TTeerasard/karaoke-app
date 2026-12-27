create table rooms(id uuid primary key default gen_random_uuid(), code text unique not null, host uuid not null,
 current uuid, playing boolean not null default true, volume int not null default 80 check(volume between 0 and 100),
 rev bigint not null default 0, closed boolean not null default false, expires_at timestamptz not null default now()+interval '12 hours');
create table members(room_id uuid references rooms on delete cascade, uid uuid, name text not null, primary key(room_id,uid));
create table queue_items(id uuid primary key default gen_random_uuid(), room_id uuid not null references rooms on delete cascade,
 video_id text not null, title text not null, channel text, thumb text, requester text, pos bigserial);
create index on queue_items(room_id,pos);

create function is_member(r uuid) returns boolean language sql security definer set search_path=public stable as
$$ select exists(select 1 from members m join rooms x on x.id=m.room_id where m.room_id=r and m.uid=auth.uid() and not x.closed and x.expires_at>now()) $$;

alter table rooms enable row level security;
alter table members enable row level security;
alter table queue_items enable row level security;
create policy r on rooms for select using(host=auth.uid() or is_member(id));
create policy m on members for select using(is_member(room_id));
create policy q on queue_items for select using(is_member(room_id));

create function create_room() returns text language plpgsql security definer set search_path=public as $$
declare c text := upper(substr(replace(gen_random_uuid()::text,'-',''),1,8)); i uuid;
begin
 if auth.uid() is null then raise 'not signed in'; end if;
 insert into rooms(code,host) values(c,auth.uid()) returning id into i;
 insert into members values(i,auth.uid(),'Host');
 return c;
end $$;

create function join_room(p_code text,p_name text) returns uuid language plpgsql security definer set search_path=public as $$
declare x rooms;
begin
 select * into x from rooms where code=upper(p_code) for update;
 if x.id is null then raise 'Room not found'; end if;
 if x.closed or x.expires_at<now() then raise 'This room has closed'; end if;
 if not exists(select 1 from members where room_id=x.id and uid=auth.uid())
    and (select count(*) from members where room_id=x.id and uid<>x.host)>=10 then raise 'Room is full (10 phones)'; end if;
 insert into members values(x.id,auth.uid(),left(p_name,30)) on conflict(room_id,uid) do update set name=excluded.name;
 return x.id;
end $$;

-- every queue and playback change goes through here; the row lock prevents conflicts
create function act(p_room uuid,p_type text,p jsonb default '{}') returns void language plpgsql security definer set search_path=public as $$
declare x rooms; a queue_items; b queue_items; n uuid;
begin
 select * into x from rooms where id=p_room for update;
 if not is_member(p_room) then raise 'Not in this room'; end if;
 if p_type='add' then
  insert into queue_items(room_id,video_id,title,channel,thumb,requester)
  values(p_room,p->>'video_id',p->>'title',p->>'channel',p->>'thumb',(select name from members where room_id=p_room and uid=auth.uid()))
  returning id into n;
  if x.current is null then update rooms set current=n,playing=true where id=p_room; end if;
 elsif p_type='remove' then
  delete from queue_items where id=(p->>'id')::uuid and room_id=p_room and id is distinct from x.current;
 elsif p_type='up' then
  select * into a from queue_items where id=(p->>'id')::uuid and room_id=p_room;
  select * into b from queue_items where room_id=p_room and pos<a.pos and id is distinct from x.current order by pos desc limit 1;
  if b.id is not null then
   update queue_items set pos=b.pos where id=a.id; update queue_items set pos=a.pos where id=b.id;
  end if;
 elsif p_type='next' then
  -- ignored if another device already skipped this song
  if x.current is distinct from (p->>'id')::uuid then return; end if;
  delete from queue_items where id=x.current;
  update rooms set current=(select id from queue_items where room_id=p_room order by pos limit 1),playing=true where id=p_room;
 elsif p_type='play' then update rooms set playing=(p->>'on')::boolean where id=p_room;
 elsif p_type='volume' then update rooms set volume=greatest(0,least(100,(p->>'v')::int)) where id=p_room;
 elsif p_type='close' and x.host=auth.uid() then update rooms set closed=true where id=p_room;
 end if;
 update rooms set rev=rev+1 where id=p_room;
end $$;
alter publication supabase_realtime add table rooms;
