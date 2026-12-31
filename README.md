# Oasis Meridian: Lead Intelligence & Follow-up Automation

A demonstration of how a business can stop losing enquiries. A customer writes in their own words; the system extracts the details, scores the lead by clear rules, assigns a sales rep, drafts a reply and flags it if nobody follows up.

AI reads and drafts. Business rules score, route and escalate. Nothing is sent to a customer automatically.

**Built with** React, TypeScript, Vite, Tailwind CSS, Express 5, Zod, Prisma, PostgreSQL and Gemini.

## Run it locally

You need Node.js and PostgreSQL.

```bash
cd backend
npm install
cp .env.example .env   # then fill in your values
npx prisma migrate dev
npx prisma generate
npx tsx src/scripts/seed-admin.ts
npx tsx src/scripts/seed-reps.ts   # sample reps
npm run dev
```

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

The enquiry form is at `http://localhost:5173` and the team sign-in at `/login`.

This is a demonstration. Use made-up details only.
