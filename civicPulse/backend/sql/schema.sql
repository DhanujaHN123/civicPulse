-- Run this file once in the Supabase SQL Editor.
create extension if not exists pgcrypto;

create sequence if not exists public.complaint_ticket_seq start with 1;

create table if not exists public.complaints (
  id uuid primary key default gen_random_uuid(),
  ticket_id text not null unique default (
    'CP-' || to_char(current_date, 'YYYY') || '-' || lpad(nextval('public.complaint_ticket_seq')::text, 5, '0')
  ),
  title text not null check (char_length(title) between 1 and 160),
  description text not null check (char_length(description) between 1 and 3000),
  category text not null check (category in ('Road', 'Sanitation', 'Water', 'Electricity', 'Other')),
  severity text not null check (severity in ('Low', 'Medium', 'High')),
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  image_url text not null,
  resolution_image_url text,
  status text not null default 'Reported' check (status in ('Reported', 'In Progress', 'Resolved')),
  upvotes integer not null default 1 check (upvotes >= 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists complaints_created_at_idx on public.complaints (created_at desc);
create index if not exists complaints_category_status_idx on public.complaints (category, status);
create index if not exists complaints_location_idx on public.complaints (lat, lng);

create or replace function public.increment_complaint_upvotes(complaint_uuid uuid)
returns void language sql security definer set search_path = public as $$
  update complaints set upvotes = upvotes + 1, updated_at = now() where id = complaint_uuid;
$$;

-- Sample records for local/demo use; rerunning the schema does not duplicate these.
insert into public.complaints (title, description, category, severity, lat, lng, image_url)
select * from (values
  ('Deep pothole near school', 'A deep pothole creates a safety risk near the school entrance.', 'Road', 'High', 12.9716::double precision, 77.5946::double precision, 'https://images.unsplash.com/photo-1519608487953-e999c86e7455'),
  ('Overflowing public bin', 'Garbage has overflowed from the public bin for two days.', 'Sanitation', 'Medium', 12.9750::double precision, 77.6000::double precision, 'https://images.unsplash.com/photo-1532996122724-e3c354a0b15b'),
  ('Streetlight not working', 'The streetlight at the junction is not working at night.', 'Electricity', 'Medium', 12.9680::double precision, 77.5900::double precision, 'https://images.unsplash.com/photo-1519501025264-65ba15a82390')
) as sample(title, description, category, severity, lat, lng, image_url)
where not exists (select 1 from public.complaints);

-- Enable Row Level Security. The API uses the server-only service role key.
alter table public.complaints enable row level security;

-- The backend uses Supabase's Data API with its server-only service role key.
grant usage on schema public to service_role;
grant select, insert, update, delete on table public.complaints to service_role;
grant usage, select on sequence public.complaint_ticket_seq to service_role;
grant execute on function public.increment_complaint_upvotes(uuid) to service_role;
