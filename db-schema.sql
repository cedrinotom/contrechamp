-- Contrechamp · schéma relationnel PostgreSQL (Supabase compatible) · migration 001
-- PRÉPARÉ, NON ACTIF : le site fonctionne aujourd'hui avec les fichiers statiques produits par import-catalog.mjs (data/cat).
-- Ce schéma sert à passer à une base relationnelle (comptes, historiques synchronisés, recherche vectorielle) sans refonte.
-- Application : Supabase → SQL Editor → coller ce fichier → Run.  Chargement des données : voir DOCUMENTATION.md.

create extension if not exists pg_trgm;
create extension if not exists unaccent;
-- create extension if not exists vector;   -- pgvector, uniquement si un fournisseur d'embeddings est configuré

create table if not exists data_sources (id text primary key, name text not null, terms_url text, attribution text, updated_at timestamptz default now());
create table if not exists import_jobs (id bigserial primary key, source text references data_sources(id), kind text not null check (kind in ('movie','tv','person')), started_at timestamptz default now(), finished_at timestamptz, status text not null default 'running' check (status in ('running','done','partial','failed')), stats jsonb, error text);

create table if not exists movies (
  id text primary key,                       -- identifiant Contrechamp (titre-année), conservé pour les données des utilisateurs
  tmdb_id integer unique not null, imdb_id text unique,
  title text not null, title_fr text, title_original text, year smallint, runtime smallint check (runtime is null or runtime > 0),
  original_language text, countries text[] default '{}', overview_fr text, tagline_fr text, poster_path text, backdrop_path text,
  popularity real, tmdb_vote_average real, tmdb_vote_count integer, release_date date, status text, certification_fr text,
  budget bigint, revenue bigint, completeness char(1) not null check (completeness in ('A','B','C','D')),
  source_updated_at timestamptz not null default now(), created_at timestamptz default now()
);
create index if not exists movies_year on movies(year);
create index if not exists movies_completeness on movies(completeness);
create index if not exists movies_title_trgm on movies using gin (unaccent(lower(title)) gin_trgm_ops);
create index if not exists movies_fts on movies using gin (to_tsvector('french', coalesce(title_fr,'') || ' ' || coalesce(overview_fr,'')));

create table if not exists series (id text primary key, tmdb_id integer unique not null, title text not null, title_fr text, title_original text, first_year smallint, last_year smallint, seasons_count smallint, overview_fr text, poster_path text, backdrop_path text, completeness char(1) not null check (completeness in ('A','B','C','D')), source_updated_at timestamptz default now());
create table if not exists seasons (id bigserial primary key, series_id text not null references series(id) on delete cascade, number smallint not null, episode_count smallint, air_date date, unique (series_id, number));
create table if not exists episodes (id bigserial primary key, season_id bigint not null references seasons(id) on delete cascade, number smallint not null, title text, air_date date, runtime smallint, unique (season_id, number));

create table if not exists people (id integer primary key, name text not null, profile_path text, known_for text, biography_fr text, birthday date, deathday date, place_of_birth text, source_updated_at timestamptz default now());
create index if not exists people_name_trgm on people using gin (unaccent(lower(name)) gin_trgm_ops);
create table if not exists credits (id bigserial primary key, movie_id text references movies(id) on delete cascade, series_id text references series(id) on delete cascade, person_id integer not null references people(id) on delete cascade, role text not null check (role in ('cast','director','writer','dop','composer','editor','producer','creator')), character text, ord smallint, check ((movie_id is null) <> (series_id is null)));
create unique index if not exists credits_unique on credits (coalesce(movie_id,''), coalesce(series_id,''), person_id, role, coalesce(character,''));
create index if not exists credits_person on credits(person_id);

create table if not exists genres (code text primary key, name_fr text not null);
create table if not exists movie_genres (movie_id text references movies(id) on delete cascade, genre text references genres(code), primary key (movie_id, genre));
create table if not exists keywords (id serial primary key, name text unique not null);
create table if not exists movie_keywords (movie_id text references movies(id) on delete cascade, keyword_id integer references keywords(id) on delete cascade, primary key (movie_id, keyword_id));
create table if not exists alternative_titles (id bigserial primary key, movie_id text not null references movies(id) on delete cascade, title text not null, country text, unique (movie_id, title));
create table if not exists media_assets (id bigserial primary key, movie_id text references movies(id) on delete cascade, kind text not null check (kind in ('poster','backdrop','still','trailer')), path text not null, language text, source text references data_sources(id), unique (movie_id, kind, path));
create table if not exists collections (id integer primary key, name text not null, kind text not null default 'franchise' check (kind in ('franchise','editorial','universe')));
create table if not exists collection_items (collection_id integer references collections(id) on delete cascade, movie_id text references movies(id) on delete cascade, position smallint, primary key (collection_id, movie_id));
create table if not exists ratings (movie_id text references movies(id) on delete cascade, source text not null, value real not null, scale real not null, votes integer, fetched_at timestamptz not null default now(), primary key (movie_id, source));
create table if not exists providers (id serial primary key, name text unique not null, logo_path text);
create table if not exists availability (movie_id text references movies(id) on delete cascade, provider_id integer references providers(id), country char(2) not null default 'FR', offer text not null check (offer in ('subscription','free','rent','buy')), link text, fetched_at timestamptz not null default now(), primary key (movie_id, provider_id, country, offer));
create table if not exists editorial_content (movie_id text primary key references movies(id) on delete cascade, hook text, short_synopsis text, themes text[], reasons jsonb, warnings text, contrechamp_movie_id text references movies(id), after_credits jsonb, author text not null default 'contrechamp', reviewed boolean not null default false, updated_at timestamptz default now());
create table if not exists emotional_profiles (movie_id text references movies(id) on delete cascade, origin text not null check (origin in ('editorial','automatic','community')), dims smallint[] not null check (array_length(dims,1) = 12), moods text[] default '{}', aesthetics text[] default '{}', updated_at timestamptz default now(), primary key (movie_id, origin));

-- données des utilisateurs : privées, protégées par Row Level Security
create table if not exists user_profiles (user_id uuid primary key references auth.users(id) on delete cascade, display_name text, letterboxd_username text, share_with_friends boolean not null default false, created_at timestamptz default now());
create table if not exists user_preferences (user_id uuid primary key references user_profiles(user_id) on delete cascade, moods jsonb default '{}', genres jsonb default '{}', people jsonb default '{}', providers text[] default '{}', free_text text, updated_at timestamptz default now());
create table if not exists watch_history (user_id uuid references user_profiles(user_id) on delete cascade, movie_id text references movies(id) on delete cascade, rating real check (rating between 0.5 and 5), liked boolean default false, liked_aspects text[] default '{}', watched_on date, source text not null default 'manual' check (source in ('manual','letterboxd')), primary key (user_id, movie_id));
create table if not exists watchlists (user_id uuid references user_profiles(user_id) on delete cascade, movie_id text references movies(id) on delete cascade, added_at timestamptz default now(), primary key (user_id, movie_id));
create table if not exists recommendations (id bigserial primary key, user_id uuid references user_profiles(user_id) on delete cascade, request jsonb not null, results text[] not null, feedback jsonb, created_at timestamptz default now());
create table if not exists search_history (id bigserial primary key, user_id uuid references user_profiles(user_id) on delete cascade, query text not null, created_at timestamptz default now());
create table if not exists quiz_questions (id bigserial primary key, level smallint not null check (level between 1 and 4), theme text, question text not null, answers text[] not null check (array_length(answers,1) between 2 and 6), correct smallint not null default 0, explanation text, source_url text, verified boolean not null default false, movie_id text references movies(id));
create table if not exists game_sessions (id uuid primary key default gen_random_uuid(), code char(6) unique not null, host uuid references user_profiles(user_id) on delete set null, program text, state jsonb not null default '{}', created_at timestamptz default now(), expires_at timestamptz not null default now() + interval '6 hours');
create table if not exists game_players (session_id uuid references game_sessions(id) on delete cascade, player_id uuid default gen_random_uuid(), nickname text not null check (char_length(nickname) between 1 and 24), score integer not null default 0, connected boolean default true, primary key (session_id, player_id));
create table if not exists game_answers (session_id uuid references game_sessions(id) on delete cascade, player_id uuid not null, question_key text not null, answer text, correct boolean, points integer not null default 0, answered_at timestamptz default now(), primary key (session_id, player_id, question_key));

alter table user_profiles enable row level security; alter table user_preferences enable row level security; alter table watch_history enable row level security; alter table watchlists enable row level security; alter table recommendations enable row level security; alter table search_history enable row level security;
create policy own_profile on user_profiles for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy own_prefs on user_preferences for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy own_history on watch_history for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy own_watchlist on watchlists for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy own_reco on recommendations for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy own_search on search_history for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

insert into data_sources (id, name, terms_url, attribution) values
 ('tmdb', 'The Movie Database', 'https://www.themoviedb.org/api-terms-of-use', 'This product uses the TMDB API but is not endorsed or certified by TMDB.'),
 ('justwatch', 'JustWatch (via TMDB)', 'https://www.justwatch.com', 'Disponibilités fournies par JustWatch'),
 ('omdb', 'OMDb API', 'https://www.omdbapi.com/legal.htm', 'Notes IMDb, Rotten Tomatoes et Metacritic via OMDb'),
 ('contrechamp', 'Rédaction Contrechamp', null, 'Contenus éditoriaux originaux')
on conflict (id) do nothing;
