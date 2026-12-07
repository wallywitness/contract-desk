# Contract Desk

An operations app for an IT staffing firm. It covers the sales pipeline, quotes, engagements and scheduling, timesheets, expenses and invoicing.

Built with Next.js, Supabase (database) and Vercel (hosting). The public demo needs no login. A nightly job resets the sample data.

## What it automates

- Sending a quote moves its lead to Proposal.
- Approving a quote creates one engagement per role and moves the lead to Won.
- "Generate invoices" bundles approved, unbilled hours and billable expenses into one draft invoice per engagement, net 30.
- Deleting a draft invoice makes its hours and expenses unbilled again.
- Invoices that are sent and past due are flagged overdue.
- The Overview lists what needs attention: approvals, overdue invoices, consultants rolling off within 30 days, consultants on the bench and quotes awaiting a decision.

## Run it on your computer

```
npm install
npm run dev
```

Open http://localhost:3000. With no Supabase settings it runs in demo mode with sample data held in memory.

## Deploy it (about 20 minutes, free tiers)

### 1. Create the database

1. Sign up at https://supabase.com and create a new project.
2. Open **SQL Editor**, click **New query**, paste all of `supabase/schema.sql` and click **Run**.
3. Open **Project Settings > API** (newer dashboards: **API Keys**). Copy the **Project URL** and the **anon public** key. Newer projects call it the **publishable** key.

### 2. Put the code on GitHub

1. Create a new empty repository at https://github.com/new, for example `contract-desk`.
2. Upload these files to it. Leave out `node_modules` and `.next` if they exist.

### 3. Host it on Vercel

1. Sign up at https://vercel.com with your GitHub account.
2. Click **Add New > Project** and import the `contract-desk` repository.
3. Before deploying, open **Environment Variables** and add:

| Name | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL from step 1 |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon or publishable key from step 1 |
| `CRON_SECRET` | any long random string you make up |

4. Click **Deploy**. Vercel gives you an address like `contract-desk.vercel.app`.

### 4. Load the sample data

Visit this address once, with your own secret in place of the placeholder:

```
https://contract-desk.vercel.app/api/reset?key=YOUR_CRON_SECRET
```

It answers `{"ok":true,...}`. After that, Vercel runs the same reset every night at 2 a.m. Pacific (see `vercel.json`).

### 5. Optional: your own domain

In Vercel, open the project, then **Settings > Domains**, and add a subdomain such as `desk.qepapp.com`. Vercel shows the DNS record to add at your domain registrar.

## Before using it for a real company

The demo lets anyone read and change data, which is fine for a portfolio piece because it resets nightly. For real use:

- Turn on Supabase Auth (email sign-in) and replace the "public demo access" policies in `schema.sql` with policies that require a signed-in user.
- Remove the nightly reset (delete `vercel.json` and `app/api/reset`).

## Files

- `lib/core.js` – screens, automations, data layer and sample data
- `app/api/reset/route.js` – nightly reset of the demo data
- `supabase/schema.sql` – tables, access rules and live updates
