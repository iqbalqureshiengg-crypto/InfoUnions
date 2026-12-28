-- =============================================================================
-- InfoUnions becomes InfoUnize: the texts saved in the database
-- -----------------------------------------------------------------------------
--   * Changes the name in the website texts (Admin -> Settings), in the author
--     name of articles, and in the sample articles, events and vendors.
--   * Leaves the social media links, email addresses and web addresses alone.
--   * Leaves consent records alone: they hold the exact words people agreed to.
--   * Leaves articles and events you wrote yourself alone, apart from the
--     author name.
--
-- Run it when the InfoUnize version of the website goes live. Running it twice
-- does no harm.
-- =============================================================================

begin;

update public.site_settings
set value = replace(value::text, 'InfoUnions', 'InfoUnize')::jsonb
where key in ('homepage', 'about', 'seo') and value::text like '%InfoUnions%';

alter table public.articles alter column author_name set default 'InfoUnize Editorial';
update public.articles
set author_name = replace(author_name, 'InfoUnions', 'InfoUnize')
where author_name like 'InfoUnions Editorial%';

update public.articles
set title = replace(title, 'InfoUnions', 'InfoUnize'),
    excerpt = replace(excerpt, 'InfoUnions', 'InfoUnize'),
    content = replace(content, 'InfoUnions', 'InfoUnize')
where is_sample;

update public.events
set title = replace(title, 'InfoUnions', 'InfoUnize'),
    summary = replace(summary, 'InfoUnions', 'InfoUnize'),
    description = replace(description, 'InfoUnions', 'InfoUnize'),
    agenda = replace(agenda::text, 'InfoUnions', 'InfoUnize')::jsonb
where is_sample;

update public.vendors
set about = replace(about, 'InfoUnions', 'InfoUnize'),
    overview = replace(overview, 'InfoUnions', 'InfoUnize')
where is_sample;

commit;
