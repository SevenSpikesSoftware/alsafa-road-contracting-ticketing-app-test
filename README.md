# Al-Safa Road Contracting Ticketing System

This is a [Next.js](https://nextjs.org/) project bootstrapped with [`create-next-app`](https://github.com/vercel/next.js/tree/canary/packages/create-next-app) for managing support tickets with role-based authentication.

## Features

- **Role-Based Authentication**: Admin, Engineer, and User roles with different permissions
- **Ticket Management**: Create, view, edit, and delete tickets based on user roles
- **Secure Authentication**: JWT tokens with HTTP-only cookies
- **MongoDB Integration**: Persistent data storage with Mongoose
- **Responsive Design**: Tailwind CSS for modern UI

## Getting Started

### Prerequisites

1. Node.js 18+ installed
2. MongoDB Atlas account or local MongoDB instance
3. Environment variables configured

### Installation

1. Clone the repository
2. Install dependencies:

```bash
npm install
```

3. Set up environment variables in `.env.local`:

```env
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret_key
NEXT_PUBLIC_BASE_URL=http://localhost:3000
```

4. Create an admin user:

```bash
node create-admin.js
```

5. Run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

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

Visit `/register` to create new user accounts with the following roles:

- User (default)
- Engineer
- Admin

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
