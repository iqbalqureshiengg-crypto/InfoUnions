-- Official InfoUnions social profiles. Only fills links that are still empty,
-- so anything an admin already set in Settings → Social links is kept.
update public.site_settings
set value = value
  || case when coalesce(value->>'linkedin', '') = '' then jsonb_build_object('linkedin', 'https://www.linkedin.com/company/infounions/') else '{}'::jsonb end
  || case when coalesce(value->>'facebook', '') = '' then jsonb_build_object('facebook', 'https://www.facebook.com/people/InfoUnions/61597439942395/') else '{}'::jsonb end
  || case when coalesce(value->>'instagram', '') = '' then jsonb_build_object('instagram', 'https://www.instagram.com/infounions/') else '{}'::jsonb end
where key = 'social';
