# InfoUnions website

**UNITE. INNOVATE. INFLUENCE.**

The official InfoUnions platform: technology & cybersecurity media, a technology leadership community, industry events, and a B2B technology solutions marketplace with a full vendor-inquiry (lead management) workflow.

| | |
|---|---|
| Framework | Next.js 16 (App Router) + TypeScript |
| Styling | Tailwind CSS 4, official InfoUnions brand tokens |
| Database, logins, file storage | Supabase (PostgreSQL + Row Level Security) |
| Email | Resend |
| Hosting (recommended) | Vercel |

## Documentation

1. **[docs/SETUP.md](docs/SETUP.md)** — connect Supabase and Resend, create your first admin. Start here.
2. **[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)** — put the site live on Vercel and connect your domain.
3. **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)** — how the code is organised, the security model and the future roadmap.
4. **[docs/ADMIN-GUIDE.md](docs/ADMIN-GUIDE.md)** — day-to-day use of the admin dashboard.
5. **[docs/REWARDS.md](docs/REWARDS.md)** — switching on and running the rewards programme

## Quick start (local)

```bash
npm install
cp .env.example .env.local   # then fill in the values (see docs/SETUP.md)
npm run dev                  # open http://localhost:3000
```

Without any keys, the site runs in **preview mode**: it shows clearly labelled sample content and forms explain that they are not connected yet.

## Useful commands

| Command | What it does |
|---|---|
| `npm run dev` | Run the site on your computer |
| `npm run build` | Production build (also checks for errors) |
| `npm run lint` / `npm run typecheck` | Code quality checks |
| `npm run create-admin -- email "Name" "password"` | Create an administrator login |
| `npm run seed:generate` | Rebuild `supabase/seed.sql` from the sample content |
