# Al-Safa Road Contracting Ticketing System

This is a [Next.js](https://nextjs.org/) project bootstrapped with [`create-next-app`](https://github.com/vercel/next.js/tree/canary/packages/create-next-app) for managing support tickets with role-based authentication.

## Features

- **Role-Based Authentication**: Admin, Engineer, and User roles with different permissions
- **Ticket Management**: Create, view, edit, and delete tickets based on user roles
- **Secure Authentication**: Supabase Auth with session cookies
- **Supabase (Postgres) Database**: Migrations, demo seed data and row-level security in `supabase/`
- **Responsive Design**: Tailwind CSS for modern UI

## Getting Started

### Prerequisites

1. Node.js 18+ installed
2. Docker Desktop (for the local Supabase stack) or a hosted Supabase project
3. Environment variables configured

### Installation

1. Clone the repository
2. Install dependencies:

```bash
npm install
```

3. Start Supabase locally and load the schema and demo data:

```bash
npx supabase start
npx supabase db reset
```

4. Set up environment variables in `.env.local` (see `.env.example`; `npx supabase status` prints the values):

```env
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

Demo accounts (password `password123`) are listed in [supabase/README.md](supabase/README.md).

5. Run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## IT Bot Assistant

After someone logs in, a chat sidebar opens on the right: the **IT Bot Assistant**, an animated hard-hat robot that answers questions about tickets, assets and requisitions from live data. Try "Number of tickets pending", "High Priority Tickets today", "Long Outstanding Ticket" or "How to create ticket?". Close it and it waits as a button in the bottom-right corner.

The bot reads data as the signed-in user, so it only sees what that person's role allows, and it can't change anything.

| File | What it does |
| --- | --- |
| `app/(component)/Avatar.tsx` (`@/components/Avatar`) | Animated character: breathes, blinks, tilts while thinking, smiles after replying |
| `app/(component)/chat/ChatSidebar.tsx` | The sidebar: greeting, suggestion chips, streaming replies, typing indicator |
| `app/api/chat/route.ts` | Streaming chat endpoint (Vercel AI SDK) |
| `app/libs/prompt.ts` (`@/libs/prompt`) | `SYSTEM_PROMPT`: the bot's knowledge and personality |
| `app/libs/chatTools.ts` | Read-only tools the bot uses to look up tickets, assets and requisitions |

### Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Add one AI key to `.env.local`:

   ```env
   GROQ_API_KEY=your-groq-key        # https://console.groq.com/keys
   # or
   OPENAI_API_KEY=your-openai-key    # https://platform.openai.com/api-keys
   ```

   Groq is used when both are set. The defaults are `openai/gpt-oss-120b` on Groq and `gpt-4o-mini` on OpenAI; set `AI_MODEL` to use another model.

3. Start the app and log in:

   ```bash
   npm run dev
   ```

### Deploy to Render

1. Push the repository to GitHub and create a **Web Service** on Render from it.
2. Runtime **Node**, build command `npm install && npm run build`, start command `npm start`.
3. Under **Environment**, add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (your hosted Supabase project) and `GROQ_API_KEY` or `OPENAI_API_KEY`.
4. Deploy. Render sets `PORT`, and `next start` uses it.

The app also deploys to Vercel as it is, with no `vercel.json` needed: the chat route sets its own 30-second time limit.

## Authentication

### Default Admin Account

- **Email**: admin@alsafa.com
- **Password**: password123
- **Role**: Admin (full access)

### User Roles

- **Admin**: Can view and manage all tickets, delete any ticket, manage users
- **Engineer**: Can view all tickets and update ticket status
- **User**: Can only view and manage their own tickets

### Registration

Visit `/register` to create an account. New accounts always start as **User**; an admin promotes them by changing `role` in the `profiles` table (Supabase Studio, or SQL: `update profiles set role = 'engineer' where email = '...';`).

## API Endpoints

### Authentication

- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration
- `POST /api/auth/logout` - User logout
- `GET /api/auth/me` - Get current user info

### Tickets

- `GET /api/Tickets` - Get tickets (role-based filtering)
- `POST /api/Tickets` - Create new ticket
- `GET /api/Tickets/[id]` - Get specific ticket
- `PUT /api/Tickets/[id]` - Update ticket
- `DELETE /api/Tickets/[id]` - Delete ticket

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js/) - your feedback and contributions are welcome!

## Deploy on Vercel App

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/deployment) for more details.
