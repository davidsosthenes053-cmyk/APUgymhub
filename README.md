# APU GymHub

Gym management web app for the campus gym at Asia Pacific University (APU), Kuala Lumpur.

**Live demo:** [ap-ugymhub.vercel.app](https://ap-ugymhub.vercel.app)

## Overview

APU GymHub handles the day-to-day running of a campus gym: members, memberships, session bookings, announcements and merchandise. Students book and track their training, and gym staff manage everything from one admin panel. The app was proposed and pitched to APU management, including the Enterprise and Innovation office.

## Features

### Members

- Sign up and log in with email or Google, with password reset
- Session booking
- Workout tracker and training programs
- Gym announcements
- Merchandise store
- PowerAI fitness assistant (Gemini)
- Feedback form and help center

### Admin

- Member, membership and session management
- Announcements
- Merchandise catalogue
- Feedback and contact requests
- Dashboard overview

## Tech stack

| Layer | Tools |
|---|---|
| Frontend | React 19, Vite, React Router, Framer Motion |
| Backend | Supabase (PostgreSQL, Auth with Google OAuth, Edge Functions) |
| AI | Google Gemini 2.5 Flash |
| Hosting | Vercel |

## Getting started

### Prerequisites

- Node.js 20 or later
- A Supabase project

### Installation

1. Clone the repository and install dependencies:

   ```bash
   git clone https://github.com/davidsosthenes053-cmyk/APUgymhub.git
   cd APUgymhub
   npm install
   ```

2. Copy `.env.example` to `.env` and add your Supabase project URL and anon key.

3. Start the development server:

   ```bash
   npm run dev
   ```

### Environment variables

| Variable | Description |
|---|---|
| `VITE_SUPABASE_URL` | Your Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Your Supabase anon (public) key |

PowerAI runs as a Supabase Edge Function and needs the `GEMINI_API_KEY` secret set in Supabase.

## Future improvements

- QR code check-in at the gym entrance
- Live gym occupancy
- Trainer accounts with their own schedules and clients
- Reminders for booked sessions
- Automated tests for booking flows

## Author

David Sosthenes Nyakia ([GitHub](https://github.com/davidsosthenes053-cmyk))
