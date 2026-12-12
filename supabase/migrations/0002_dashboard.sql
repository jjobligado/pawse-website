-- The dashboard: failed sign-ins and the report it reads. Run once, after 0001.

create table login_attempts (
    ip_hash text not null,
    at timestamptz not null default now()
);
create index login_attempts_ip on login_attempts (ip_hash, at);
alter table login_attempts enable row level security;

-- Everything the dashboard shows for one environment and date range, in one call.
create function stats_report(p_env text, p_from date, p_to date) returns jsonb
language sql stable set search_path = public as $$
with v as (
    select * from visits where env = p_env and day between p_from and p_to
),
e as (
    select ev.visit_id, ev.name, ev.props from events ev join v on v.id = ev.visit_id
),
clicked as (select distinct visit_id from e where name = 'download_click'),
days as (select d::date as day from generate_series(p_from, p_to, interval '1 day') d),
-- One row per visit and dimension, so every traffic table is built the same way.
traffic as (
    select t.kind, coalesce(t.label, t.fallback) as label,
           count(*) as value, count(c.visit_id) as clicked
    from v
    cross join lateral (values
        ('referrer', v.referrer, 'Direct or unknown'),
        ('campaign', nullif(concat_ws(' / ', v.utm_source, v.utm_campaign), ''), 'No tag'),
        ('country', v.country, 'Unknown'),
        ('device', v.device, 'Unknown'),
        ('os', v.os, 'Unknown')
    ) as t (kind, label, fallback)
    left join clicked c on c.visit_id = v.id
    group by 1, 2
),
actions as (
    select t.kind, t.label, count(distinct e.visit_id) as value
    from e
    cross join lateral (values
        ('section', case when e.name = 'section_view' then e.props ->> 'section' end),
        ('nav', case when e.name = 'nav_click' then concat(e.props ->> 'label', ' (', e.props ->> 'area', ')') end),
        ('faq', case when e.name = 'faq_open' then e.props ->> 'question' end),
        ('build', case when e.name = 'download_click' then e.props ->> 'build' end),
        ('placement', case when e.name = 'download_click' then e.props ->> 'placement' end),
        ('not_found', case when e.name = 'not_found' then e.props ->> 'path' end),
        ('page_error', case when e.name = 'page_error' then e.props ->> 'path' end),
        ('contact_failed', case when e.name = 'contact_failed' then e.props ->> 'reason' end),
        ('other', case
            when e.name in ('skip_intro', 'other_platforms_open', 'send_to_desktop') then e.name
            when e.name = 'motion_toggle' and e.props ->> 'to' = 'lite' then 'reduced_animations'
        end)
    ) as t (kind, label)
    where t.label is not null
    group by 1, 2
),
latest_downloads as (
    select distinct on (release, asset) asset, downloads
    from download_snapshots order by release, asset, day desc
)
select jsonb_build_object(
    'totals', jsonb_build_object(
        'visits', (select count(*) from v),
        'lite_visits', (select count(*) from v where lite),
        'page_views', (select count(*) from e where name = 'page_view'),
        'clicking_visits', (select count(*) from clicked),
        'download_clicks', (select count(*) from e where name = 'download_click'),
        'reached_download', (select count(distinct visit_id) from e where name = 'section_view' and props ->> 'section' = 'download'),
        'contact_sent', (select count(*) from e where name = 'contact_sent'),
        'contact_failed', (select count(*) from e where name = 'contact_failed')
    ),
    'daily', (
        select coalesce(jsonb_agg(jsonb_build_object('day', days.day,
            'visits', (select count(*) from v where v.day = days.day),
            'clicks', (select count(*) from v join clicked c on c.visit_id = v.id where v.day = days.day)
        ) order by days.day), '[]') from days
    ),
    'traffic', (select coalesce(jsonb_agg(to_jsonb(t) order by t.value desc), '[]') from traffic t),
    'actions', (select coalesce(jsonb_agg(to_jsonb(a) order by a.value desc), '[]') from actions a),
    'vitals', (
        select coalesce(jsonb_agg(to_jsonb(q) order by q.metric, q.device), '[]') from (
            select vi.metric, v.device, count(*) as samples,
                   percentile_cont(0.75) within group (order by vi.value) as p75
            from vitals vi join v on v.id = vi.visit_id group by 1, 2
        ) q
    ),
    -- GitHub's counts are running totals: these are to date, not limited to the range.
    'assets', (
        select coalesce(jsonb_agg(to_jsonb(q) order by q.asset), '[]') from (
            select asset, sum(downloads) as value from latest_downloads group by asset
        ) q
    ),
    'download_history', (
        select coalesce(jsonb_agg(to_jsonb(q) order by q.day), '[]') from (
            select day, sum(downloads) as value from download_snapshots
            where day between p_from and p_to group by day
        ) q
    ),
    'links', (
        select coalesce(jsonb_agg(to_jsonb(q) order by q.asset), '[]') from (
            select distinct on (asset) asset, status, day from link_checks order by asset, day desc
        ) q
    ),
    'notes', (
        select coalesce(jsonb_agg(to_jsonb(n) order by n.day desc, n.id desc), '[]')
        from notes n where n.day between p_from and p_to
    )
);
$$;

revoke all on login_attempts from anon, authenticated;
revoke execute on function stats_report(text, date, date) from public, anon, authenticated;
grant all on login_attempts to service_role;
grant execute on function stats_report(text, date, date) to service_role;
