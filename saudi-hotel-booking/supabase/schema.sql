-- ============================================================
-- StaySaudi - Final Functional Requirements Migration
-- Non-destructive migration for the existing Supabase project.
-- Run once in: Supabase Dashboard -> SQL Editor -> New query -> Run
-- ============================================================

-- ------------------------------------------------------------
-- 1) Ensure RLS is enabled on EVERY current public table.
-- Tables without policies remain deny-by-default.
-- ------------------------------------------------------------
do $$
declare
  r record;
begin
  for r in
    select tablename
    from pg_tables
    where schemaname = 'public'
  loop
    execute format(
      'alter table public.%I enable row level security',
      r.tablename
    );
  end loop;
end;
$$;

-- ------------------------------------------------------------
-- 2) Public visibility rule from the specification.
-- Approved hotels are public/bookable. Active is also retained
-- because it is the next state in the required status flow.
-- ------------------------------------------------------------
drop policy if exists "staysaudi_public_approved_hotels" on public.hotels;
create policy "staysaudi_public_approved_hotels"
on public.hotels
for select
to anon, authenticated
using (
  status in ('approved', 'active')
  and is_verified = true
);

drop policy if exists "staysaudi_public_approved_rooms" on public.rooms;
create policy "staysaudi_public_approved_rooms"
on public.rooms
for select
to anon, authenticated
using (
  is_active = true
  and exists (
    select 1
    from public.hotels h
    where h.id = rooms.hotel_id
      and h.status in ('approved', 'active')
      and h.is_verified = true
  )
);

drop policy if exists "staysaudi_public_approved_gallery" on public.hotel_gallery;
create policy "staysaudi_public_approved_gallery"
on public.hotel_gallery
for select
to anon, authenticated
using (
  exists (
    select 1
    from public.hotels h
    where h.id = hotel_gallery.hotel_id
      and h.status in ('approved', 'active')
      and h.is_verified = true
  )
);

drop policy if exists "staysaudi_public_approved_room_images" on public.room_images;
create policy "staysaudi_public_approved_room_images"
on public.room_images
for select
to anon, authenticated
using (
  exists (
    select 1
    from public.hotels h
    where h.id = room_images.hotel_id
      and h.status in ('approved', 'active')
      and h.is_verified = true
  )
);

drop policy if exists "staysaudi_public_visible_reviews" on public.reviews;
create policy "staysaudi_public_visible_reviews"
on public.reviews
for select
to anon, authenticated
using (
  is_visible = true
  and exists (
    select 1
    from public.hotels h
    where h.id = reviews.hotel_id
      and h.status in ('approved', 'active')
      and h.is_verified = true
  )
);

-- ------------------------------------------------------------
-- 3) Public availability RPC for approved/active verified hotels.
-- It honours default room inventory, daily overrides, closures,
-- existing non-cancelled bookings, and overlapping date ranges.
-- ------------------------------------------------------------
create or replace function public.get_approved_room_availability(
  p_hotel_id uuid,
  p_check_in date,
  p_check_out date
)
returns table (
  room_id uuid,
  remaining_rooms integer
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_hotel_id is null then
    raise exception 'Hotel is required';
  end if;

  if p_check_in is null or p_check_out is null then
    raise exception 'Check-in and check-out are required';
  end if;

  if p_check_out <= p_check_in then
    raise exception 'Check-out must be after check-in';
  end if;

  if not exists (
    select 1
    from public.hotels h
    where h.id = p_hotel_id
      and h.status in ('approved', 'active')
      and h.is_verified = true
  ) then
    return;
  end if;

  return query
  with stay_days as (
    select
      generate_series(
        p_check_in,
        p_check_out - 1,
        interval '1 day'
      )::date as stay_date
  ),
  room_days as (
    select
      r.id as room_id,
      d.stay_date,
      case
        when ra.is_closed = true then 0
        else coalesce(
          ra.available_rooms,
          r.available_rooms,
          r.total_rooms,
          0
        )
      end as inventory,
      coalesce((
        select sum(b.rooms_booked)
        from public.bookings b
        where b.room_id = r.id
          and b.status <> 'cancelled'
          and b.check_in <= d.stay_date
          and b.check_out > d.stay_date
      ), 0) as booked
    from public.rooms r
    cross join stay_days d
    left join public.room_availability ra
      on ra.room_id = r.id
     and ra.availability_date = d.stay_date
    where r.hotel_id = p_hotel_id
      and r.is_active = true
  )
  select
    rd.room_id,
    greatest(
      min(rd.inventory - rd.booked),
      0
    )::integer as remaining_rooms
  from room_days rd
  group by rd.room_id;
end;
$$;

revoke all on function public.get_approved_room_availability(uuid, date, date) from public;
grant execute on function public.get_approved_room_availability(uuid, date, date) to anon, authenticated;

-- ------------------------------------------------------------
-- 4) Booking RPC aligned with the specification.
-- Only signed-in customers/admin testers can create reservations.
-- Only approved/active + verified hotels can receive bookings.
-- Concurrency is protected with an advisory transaction lock.
-- ------------------------------------------------------------
create or replace function public.create_approved_hotel_booking(
  p_room_id uuid,
  p_guest_name text,
  p_guest_email text,
  p_guest_phone text,
  p_check_in date,
  p_check_out date,
  p_guests integer,
  p_rooms_booked integer,
  p_special_requests text
)
returns public.bookings
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_room public.rooms%rowtype;
  v_hotel public.hotels%rowtype;
  v_role text;
  v_min_remaining integer;
  v_nights integer;
  v_total numeric;
  v_reference text;
  v_booking public.bookings%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Please sign in before booking';
  end if;

  select p.role::text
  into v_role
  from public.profiles p
  where p.id = auth.uid()
    and coalesce(p.is_active, true) = true;

  if v_role is null then
    raise exception 'Active user profile is required';
  end if;

  if v_role not in ('customer', 'admin') then
    raise exception 'Customer account is required to create a booking';
  end if;

  if nullif(trim(p_guest_name), '') is null then
    raise exception 'Guest name is required';
  end if;

  if nullif(trim(p_guest_email), '') is null then
    raise exception 'Guest email is required';
  end if;

  if p_check_in is null or p_check_out is null then
    raise exception 'Check-in and check-out are required';
  end if;

  if p_check_out <= p_check_in then
    raise exception 'Check-out must be after check-in';
  end if;

  if p_guests is null or p_guests < 1 then
    raise exception 'At least one guest is required';
  end if;

  if p_rooms_booked is null or p_rooms_booked < 1 then
    raise exception 'At least one room is required';
  end if;

  -- Prevent two simultaneous requests from overbooking the same room type.
  perform pg_advisory_xact_lock(
    hashtext(p_room_id::text)
  );

  select *
  into v_room
  from public.rooms r
  where r.id = p_room_id
    and r.is_active = true;

  if not found then
    raise exception 'Room is not available';
  end if;

  select *
  into v_hotel
  from public.hotels h
  where h.id = v_room.hotel_id;

  if not found
     or v_hotel.status not in ('approved', 'active')
     or v_hotel.is_verified is distinct from true then
    raise exception 'Hotel is not approved for reservations';
  end if;

  if p_guests > (
    coalesce(v_room.max_guests, 1)
    * p_rooms_booked
  ) then
    raise exception 'Guest count exceeds room capacity';
  end if;

  select min(
    greatest(
      (
        case
          when ra.is_closed = true then 0
          else coalesce(
            ra.available_rooms,
            v_room.available_rooms,
            v_room.total_rooms,
            0
          )
        end
      )
      - coalesce((
          select sum(b.rooms_booked)
          from public.bookings b
          where b.room_id = v_room.id
            and b.status <> 'cancelled'
            and b.check_in <= d.stay_date
            and b.check_out > d.stay_date
        ), 0),
      0
    )::integer
  )
  into v_min_remaining
  from (
    select
      generate_series(
        p_check_in,
        p_check_out - 1,
        interval '1 day'
      )::date as stay_date
  ) d
  left join public.room_availability ra
    on ra.room_id = v_room.id
   and ra.availability_date = d.stay_date;

  if coalesce(v_min_remaining, 0) < p_rooms_booked then
    raise exception 'Requested rooms are not available for the selected dates';
  end if;

  v_nights := p_check_out - p_check_in;

  v_total :=
    coalesce(v_room.price_per_night, 0)
    * v_nights
    * p_rooms_booked;

  v_reference :=
    'SS-'
    || to_char(current_date, 'YYYY')
    || '-'
    || upper(
      substr(
        md5(
          clock_timestamp()::text
          || random()::text
          || auth.uid()::text
        ),
        1,
        8
      )
    );

  insert into public.bookings (
    hotel_id,
    room_id,
    customer_id,
    booking_reference,
    guest_name,
    guest_email,
    guest_phone,
    check_in,
    check_out,
    guests,
    rooms_booked,
    price_per_night,
    total_amount,
    status,
    payment_status,
    special_requests
  )
  values (
    v_room.hotel_id,
    v_room.id,
    auth.uid(),
    v_reference,
    trim(p_guest_name),
    trim(p_guest_email),
    nullif(trim(coalesce(p_guest_phone, '')), ''),
    p_check_in,
    p_check_out,
    p_guests,
    p_rooms_booked,
    v_room.price_per_night,
    v_total,
    'pending',
    'unpaid',
    nullif(trim(coalesce(p_special_requests, '')), '')
  )
  returning *
  into v_booking;

  return v_booking;
end;
$$;

revoke all on function public.create_approved_hotel_booking(
  uuid, text, text, text, date, date, integer, integer, text
) from public;

grant execute on function public.create_approved_hotel_booking(
  uuid, text, text, text, date, date, integer, integer, text
) to authenticated;

-- ------------------------------------------------------------
-- 5) Manual admin -> hotel owner in-app notification RPC.
-- Re-created here so the final project source is reproducible.
-- ------------------------------------------------------------
create or replace function public.admin_send_hotel_notification(
  p_hotel_id uuid,
  p_title text,
  p_message text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner_id uuid;
  v_notification_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  if not exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role::text = 'admin'
      and coalesce(p.is_active, true) = true
  ) then
    raise exception 'Admin access required';
  end if;

  if nullif(trim(p_title), '') is null then
    raise exception 'Notification title is required';
  end if;

  if nullif(trim(p_message), '') is null then
    raise exception 'Notification message is required';
  end if;

  select h.owner_id
  into v_owner_id
  from public.hotels h
  where h.id = p_hotel_id;

  if not found then
    raise exception 'Hotel not found';
  end if;

  if v_owner_id is null then
    raise exception 'Hotel owner is not linked';
  end if;

  insert into public.notifications (
    user_id,
    title,
    message,
    type,
    is_read,
    entity_type,
    entity_id,
    created_at
  )
  values (
    v_owner_id,
    trim(p_title),
    trim(p_message),
    'admin_message',
    false,
    'hotel',
    p_hotel_id,
    now()
  )
  returning id
  into v_notification_id;

  return v_notification_id;
end;
$$;

revoke all on function public.admin_send_hotel_notification(uuid, text, text) from public;
grant execute on function public.admin_send_hotel_notification(uuid, text, text) to authenticated;

-- ------------------------------------------------------------
-- 6) Final audit query.
-- Expected result: 0 rows.
-- ------------------------------------------------------------
select
  t.tablename,
  case
    when t.rowsecurity then 'ENABLED'
    else 'DISABLED'
  end as rls_status
from pg_tables t
where t.schemaname = 'public'
  and t.rowsecurity = false
order by t.tablename;
