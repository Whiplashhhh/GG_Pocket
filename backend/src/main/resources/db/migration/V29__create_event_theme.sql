-- Seasonal themes (D-132): the board switches one on, between two optional dates, and picks the
-- effects the members see (falling snow, hats on the profile pictures, lights in the header, a
-- banner in the feed, a festive "session saved"). One row per theme the app knows, created here.
create table event_theme (
    id           uuid         primary key,
    code         varchar(20)  not null unique,
    enabled      boolean      not null default false,
    starts_on    date,
    ends_on      date,
    snow         boolean      not null default true,
    hats         boolean      not null default true,
    lights       boolean      not null default true,
    banner       boolean      not null default true,
    celebration  boolean      not null default true,
    message      varchar(140),
    created_at   timestamptz  not null,
    updated_at   timestamptz  not null,
    version      bigint       not null,
    constraint event_theme_dates_check check (ends_on is null or starts_on is null or ends_on >= starts_on)
);

insert into event_theme (id, code, created_at, updated_at, version)
values (gen_random_uuid(), 'CHRISTMAS', now(), now(), 0);
