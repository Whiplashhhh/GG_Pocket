-- Climbed metres (DECISIONS D-134). A route is as high as its cord: 8 m or 12 m, set by the admin
-- cord by cord. The default covers the cords whose height the club has not given yet, and an older
-- version of the app still adding cords.
alter table cord add column height_m integer not null default 12;
alter table cord add constraint cord_height_m_check check (height_m between 1 and 50);

update cord set height_m = 8
where sector_id in (select id from sector where lower(name) = 'neutre 8 m');

-- Every month now freezes three rankings: days, routes and metres. The months already frozen keep
-- the two they have.
alter table monthly_ranking_snapshot drop constraint monthly_ranking_snapshot_kind_check;
alter table monthly_ranking_snapshot
    add constraint monthly_ranking_snapshot_kind_check
        check (kind in ('SESSIONS', 'ASCENTS', 'METERS'));

-- What the board chose to show next to the days: the routes or the metres. A single row.
create table ranking_settings (
    id           uuid         primary key,
    singleton    boolean      not null default true unique check (singleton),
    climb_score  varchar(16)  not null check (climb_score in ('ASCENTS', 'METERS')),
    created_at   timestamptz  not null,
    updated_at   timestamptz  not null,
    version      bigint       not null
);

insert into ranking_settings (id, climb_score, created_at, updated_at, version)
values (gen_random_uuid(), 'ASCENTS', now(), now(), 0);
