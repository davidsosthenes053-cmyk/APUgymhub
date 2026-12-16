# APU GymHub

A gym management web app for the campus gym at Asia Pacific University (APU), Kuala Lumpur.

**Live:** [ap-ugymhub.vercel.app](https://ap-ugymhub.vercel.app)

## The problem

Running a campus gym means handling members, memberships, session bookings, announcements and merchandise. Students need an easy way to book and keep track of their training, and gym staff need one place to manage it all.

## What it does

**For members**
- Sign up and log in with email or Google, with password reset
- Book gym sessions
- Track workouts and follow training programs
- Read gym announcements
- Buy gym merchandise
- Pay for memberships online through Billplz, a Malaysian payment gateway
- Ask PowerAI, a built-in fitness assistant powered by Gemini
- Send feedback and use the help center

**For gym staff (admin panel)**
- Manage members, memberships and sessions
- Post announcements
- Manage the merchandise catalogue
- Review feedback and contact requests
- See an overview of the gym on the admin dashboard

## Tech stack

| Layer | Tools |
|---|---|
| Frontend | React 19, Vite, React Router, Framer Motion |
| Backend | Supabase (PostgreSQL, Auth with Google OAuth, Edge Functions) |
| Payments | Billplz (create-bill and payment callback Edge Functions) |
| Email | Resend (SMTP) |
| AI | Google Gemini 2.5 Flash |
| Hosting | Vercel |

## Run it locally

```bash
npm install
# create a .env file with your own Supabase project values:
# VITE_SUPABASE_URL=...
# VITE_SUPABASE_ANON_KEY=...
npm run dev
```

## Background

I wrote a formal proposal for the app and pitched it to APU management, including the Enterprise and Innovation office.

## Room for further development

- QR code check-in at the gym entrance
- Live gym occupancy so students can see how busy it is before they go
- Trainer accounts with their own schedules and client lists
- Push or email reminders for booked sessions
- Automated tests for booking and payment flows

## Author

Built by David Sosthenes Nyakia: design, development and deployment.
