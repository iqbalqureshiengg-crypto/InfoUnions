-- =============================================================================
-- InfoUnions — reference data (real configuration, not sample content)
-- Article categories, marketplace technology categories and default settings.
-- Everything here can be edited later from the admin dashboard.
-- =============================================================================

insert into public.article_categories (name, slug, sort_order) values
  ('Cybersecurity', 'cybersecurity', 1),
  ('Artificial Intelligence', 'artificial-intelligence', 2),
  ('Enterprise Technology', 'enterprise-technology', 3),
  ('Cloud Computing', 'cloud-computing', 4),
  ('Digital Transformation', 'digital-transformation', 5),
  ('Data Privacy', 'data-privacy', 6),
  ('IT Leadership', 'it-leadership', 7),
  ('Technology Innovation', 'technology-innovation', 8)
on conflict (slug) do nothing;

insert into public.vendor_categories (name, slug, groups, sort_order) values
  -- Cybersecurity
  ('AI Security', 'ai-security', '{Cybersecurity,Artificial Intelligence}', 1),
  ('Application Security', 'application-security', '{Cybersecurity}', 2),
  ('Cloud Security', 'cloud-security', '{Cybersecurity}', 3),
  ('Network Security', 'network-security', '{Cybersecurity}', 4),
  ('Endpoint Security', 'endpoint-security', '{Cybersecurity}', 5),
  ('Identity & Access Management', 'identity-access-management', '{Cybersecurity}', 6),
  ('Data Protection', 'data-protection', '{Cybersecurity}', 7),
  ('Security Operations', 'security-operations', '{Cybersecurity}', 8),
  ('Threat Intelligence', 'threat-intelligence', '{Cybersecurity}', 9),
  ('Vulnerability Management', 'vulnerability-management', '{Cybersecurity}', 10),
  ('Governance, Risk & Compliance', 'governance-risk-compliance', '{Cybersecurity}', 11),
  ('Zero Trust Security', 'zero-trust-security', '{Cybersecurity}', 12),
  -- Artificial Intelligence
  ('Generative AI', 'generative-ai', '{Artificial Intelligence}', 20),
  ('AI Infrastructure', 'ai-infrastructure', '{Artificial Intelligence}', 21),
  ('Machine Learning', 'machine-learning', '{Artificial Intelligence}', 22),
  ('AI Governance', 'ai-governance', '{Artificial Intelligence}', 23),
  ('Enterprise AI', 'enterprise-ai', '{Artificial Intelligence}', 24),
  -- Cloud & Infrastructure
  ('Cloud Computing', 'cloud-computing', '{Cloud & Infrastructure}', 30),
  ('Hybrid Cloud', 'hybrid-cloud', '{Cloud & Infrastructure}', 31),
  ('Cloud Infrastructure', 'cloud-infrastructure', '{Cloud & Infrastructure}', 32),
  ('Infrastructure Management', 'infrastructure-management', '{Cloud & Infrastructure}', 33),
  ('IT Infrastructure', 'it-infrastructure', '{Cloud & Infrastructure}', 34),
  ('Backup & Disaster Recovery', 'backup-disaster-recovery', '{Cloud & Infrastructure}', 35),
  -- Enterprise Technology
  ('ERP', 'erp', '{Enterprise Technology}', 40),
  ('CRM', 'crm', '{Enterprise Technology}', 41),
  ('IT Service Management', 'it-service-management', '{Enterprise Technology}', 42),
  ('Data Analytics', 'data-analytics', '{Enterprise Technology}', 43),
  ('Business Intelligence', 'business-intelligence', '{Enterprise Technology}', 44),
  ('Digital Transformation', 'digital-transformation', '{Enterprise Technology}', 45)
on conflict (slug) do nothing;

insert into public.site_settings (key, value) values
  ('homepage', jsonb_build_object(
    'hero_eyebrow', 'Technology Leadership Ecosystem',
    'hero_title', 'Connecting Technology Leaders. Discovering What''s Next.',
    'hero_description', 'InfoUnions is a technology leadership ecosystem connecting industry decision-makers, technology innovators and solution providers through knowledge, collaboration, networking and discovery.',
    'marketplace_title', 'Find the Right Technology Solutions for Your Business.',
    'marketplace_description', 'Search technology providers across cybersecurity, artificial intelligence, cloud and enterprise technology, then connect with them through InfoUnions.',
    'newsletter_title', 'Stay ahead of the technology curve.',
    'newsletter_description', 'Industry news, insights and event updates for technology leaders. No spam, unsubscribe at any time.'
  )),
  ('about', jsonb_build_object(
    'who_we_are', 'InfoUnions is a technology leadership ecosystem that brings together CIOs, CISOs, CTOs, technology professionals, enterprise buyers and solution providers on one trusted platform.',
    'mission', 'To connect technology leaders, empower industry collaboration and simplify the discovery of innovative technology solutions.',
    'vision', 'To become a trusted global ecosystem for technology leadership, industry knowledge and enterprise solution discovery.',
    'what_we_do', 'We publish technology and cybersecurity insight, convene leaders through roundtables, summits and awards, and help enterprises discover the right technology solutions through the InfoUnions Marketplace.'
  )),
  ('contact', jsonb_build_object(
    'email', '',
    'phone', '',
    'address', '',
    'partnerships_email', '',
    'business_hours', ''
  )),
  ('social', jsonb_build_object(
    'linkedin', '', 'x', '', 'youtube', '', 'instagram', '', 'facebook', ''
  )),
  ('seo', jsonb_build_object(
    'site_title', 'InfoUnions — Unite. Innovate. Influence.',
    'site_description', 'InfoUnions is a technology leadership ecosystem: technology & cybersecurity media, an exclusive leadership community, industry events and a B2B technology solutions marketplace.',
    'keywords', 'CIO, CISO, CTO, cybersecurity, technology leadership, enterprise technology, B2B marketplace, technology events India',
    'og_image_url', ''
  ))
on conflict (key) do nothing;
