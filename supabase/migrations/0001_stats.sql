-- Website statistics. Run once in the Supabase SQL editor.
-- Only the site's server (secret key, role service_role) can read or write:
-- row level security is on with no policies, and the public roles have no grants.

create table daily_salt (
    day date primary key,
    salt text not null
);

-- One row per visitor per day (Philippine time). visitor_hash is cleared the next day.
create table visits (
    id bigint generated always as identity primary key,
    day date not null,
    env text not null,
    visitor_hash text,
    referrer text,
    utm_source text,
    utm_campaign text,
    country text,
    device text,
    os text,
    lite boolean not null default false,
    created_at timestamptz not null default now(),
    unique (env, day, visitor_hash)
);
create index visits_day on visits (env, day);

create table events (
    id bigint generated always as identity primary key,
    visit_id bigint not null references visits (id) on delete cascade,
    name text not null,
    props jsonb not null default '{}',
    created_at timestamptz not null default now()
);
create index events_visit on events (visit_id);
create index events_name on events (name, created_at);

create table vitals (
    id bigint generated always as identity primary key,
    visit_id bigint not null references visits (id) on delete cascade,
    metric text not null,
    value double precision not null,
    path text,
    created_at timestamptz not null default now()
);
create index vitals_visit on vitals (visit_id);

-- GitHub's running total for each release file, saved once a day.
create table download_snapshots (
    day date not null,
    release text not null,
    asset text not null,
    downloads integer not null,
    primary key (day, release, asset)
);

create table link_checks (
    day date not null,
    asset text not null,
    status integer not null,
    primary key (day, asset)
);

-- Release and post markers for the charts.
create table notes (
    id bigint generated always as identity primary key,
    day date not null,
    text text not null
);

alter table daily_salt enable row level security;
alter table visits enable row level security;
alter table events enable row level security;
alter table vitals enable row level security;
alter table download_snapshots enable row level security;
alter table link_checks enable row level security;
alter table notes enable row level security;

create function get_daily_salt(p_day date) returns text
language sql set search_path = public as $$
    insert into daily_salt (day, salt)
    values (p_day, gen_random_uuid()::text || gen_random_uuid()::text)
    on conflict (day) do nothing;
    select salt from daily_salt where day = p_day;
$$;

create function record_batch(
    p_day date, p_env text, p_hash text, p_visit jsonb, p_events jsonb, p_vitals jsonb
) returns void
language plpgsql set search_path = public as $$
declare
    v_id bigint;
begin
    insert into visits (day, env, visitor_hash, referrer, utm_source, utm_campaign, country, device, os, lite)
    values (
        p_day, p_env, p_hash,
        p_visit ->> 'referrer', p_visit ->> 'utm_source', p_visit ->> 'utm_campaign',
        p_visit ->> 'country', p_visit ->> 'device', p_visit ->> 'os',
        coalesce((p_visit ->> 'lite')::boolean, false)
    )
    on conflict (env, day, visitor_hash) do nothing;

    select id into v_id from visits where env = p_env and day = p_day and visitor_hash = p_hash;

    -- A ceiling per visit, so one visitor (or a script) cannot fill the database.
    if (select count(*) from events where visit_id = v_id) < 300 then
        insert into events (visit_id, name, props)
        select v_id, e ->> 'name', coalesce(e -> 'props', '{}'::jsonb)
        from jsonb_array_elements(p_events) e;
    end if;

    if (select count(*) from vitals where visit_id = v_id) < 100 then
        insert into vitals (visit_id, metric, value, path)
        select v_id, v ->> 'metric', (v ->> 'value')::double precision, v ->> 'path'
        from jsonb_array_elements(p_vitals) v;
    end if;
end;
$$;

-- Run daily: unlink past days from people, and drop data older than 13 months.
create function cleanup_stats(p_today date) returns void
language sql set search_path = public as $$
    delete from daily_salt where day < p_today;
    update visits set visitor_hash = null where day < p_today and visitor_hash is not null;
    delete from visits where day < p_today - interval '13 months';
$$;

revoke all on all tables in schema public from anon, authenticated;
revoke execute on function get_daily_salt(date) from public, anon, authenticated;
revoke execute on function record_batch(date, text, text, jsonb, jsonb, jsonb) from public, anon, authenticated;
revoke execute on function cleanup_stats(date) from public, anon, authenticated;

grant all on daily_salt, visits, events, vitals, download_snapshots, link_checks, notes to service_role;
grant execute on function get_daily_salt(date) to service_role;
grant execute on function record_batch(date, text, text, jsonb, jsonb, jsonb) to service_role;
grant execute on function cleanup_stats(date) to service_role;
