# Smart Mentoring System (SMS)

[![React](https://img.shields.io/badge/React-18.3.1-61DAFB?logo=react)](https://reactjs.org/)
[![Vite](https://img.shields.io/badge/Vite-6.2.0-646CFF?logo=vite)](https://vitejs.dev/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.4.17-06B6D4?logo=tailwindcss)](https://tailwindcss.com/)
[![Node.js](https://img.shields.io/badge/Node.js-20.x-339933?logo=nodedotjs)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express.js-4.x-000000?logo=express)](https://expressjs.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16.x-4169E1?logo=postgresql)](https://www.postgresql.org/)
[![Netlify](https://img.shields.io/badge/Netlify-Ubuntu%2024.04-61DAFB?logo=netlify)](https://app.netlify.com/projects/smart-mentoring-system/deploys)
[![MIT License](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

<div align="center">
  <img src="https://drive.google.com/uc?export=view&id=1EOJngcAepnzqyxQON_-7TTlLfKND65mR" alt="Smart Mentoring System dashboard" />
</div>
<!-- <div align="center">
  <img src="https://drive.google.com/uc?export=view&id=1dNlYY2yVwD_p-3cKRSNlxtr7wHcPOiX2" alt="Smart Mentoring System dashboard" />
</div> -->

The **Smart Mentoring System (SMS)** is a sophisticated web platform designed to revolutionize academic mentorship and collaboration. Moving beyond simple communication, SMS leverages an intelligent recommendation system architecture to provide data-driven insights, personalized guidance, and proactive support for students and faculty. It streamlines academic management, facilitates structured counseling, and fosters a collaborative learning environment through real-time engagement and advanced analytics.

<p><strong>Live Demo:</strong> <a href="https://smart-mentoring-system.netlify.app" target="_blank" rel="noopener noreferrer">Smart Mentoring System</a></p>

## Features

- Role-based access for students and teachers
- JWT-backed authentication, session verification, login, registration, logout, and password recovery
- Personalized dashboards and user profile management
- Advisor and mentoring-group management
- Student monitoring, counseling reports, and meeting workflows
- Course-teacher and course-counseling requests
- Announcements with create, edit, list, and detail views
- Open discussions and knowledge-hub posts
- Head-of-department and management-access views
- AI recommendation and next-meeting views
- Charts, heatmaps, progress indicators, notifications, and responsive layouts
- Protected SPA routes with automatic unauthorized-user redirects

## Technology Stack

| Area | Technologies |
| --- | --- |
| UI | React 18, React DOM |
| Build tooling | Vite 6 |
| Styling | Tailwind CSS, DaisyUI, SCSS |
| Routing | React Router DOM 7 |
| State and data | TanStack React Query, Axios |
| Forms | React Hook Form, Yup resolvers |
| Feedback | React Hot Toast, React Toastify, SweetAlert2 |
| Charts | Recharts, Chart.js, React Chartjs 2 |
| Icons and animation | Lucide React, React Icons, React Feather, Lottie React |
| Utilities | date-fns, Lodash, LocalForage, sort-by, match-sorter |
| Tooling | ESLint 9, PostCSS, Autoprefixer |

## Project Structure

```text
client/
├── public/
│   └── _redirects               # Netlify SPA routing fallback
├── src/
│   ├── assets/                  # Images, logos, icons, and static media
│   ├── Components/              # Dashboards and feature components
│   │   ├── ComComponents/       # Shared platform features
│   │   ├── Students/            # Student-facing features
│   │   └── Teachers/            # Teacher, advisor, and management features
│   ├── Hooks/                   # Authentication, API, and data hooks
│   ├── Layouts/                 # Main and authenticated layouts
│   ├── Pages/                   # Authentication and password-recovery pages
│   ├── Providers/               # Authentication context provider
│   ├── Routers/                 # Route definitions and route guards
│   ├── Shared/                  # Navbar, footer, loading, notifications, and common UI
│   ├── Utilities/               # Shared client utilities
│   ├── data/                    # Local recommendation and scheduling datasets
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx                 # React, router, Helmet, and query providers
├── .env.local                   # Local environment variables
├── eslint.config.js
├── index.html
├── package.json
├── postcss.config.js
├── tailwind.config.js
└── vite.config.js
```

## Getting Started

### Prerequisites

- [Bun](https://bun.sh/) 1.x or Node.js 20+
- A running instance of the [SMS server](../server/README.md)

### Installation

From the repository root:

```bash
cd client
bun install
```

Create `client/.env.local`:

```env
VITE_API_URL=http://localhost:3000
```

Set `VITE_API_URL` to the root URL of the SMS API. Do not include a trailing `/api` unless that is part of the server's actual route base.

Start the client:

```bash
bun run dev
```

Vite will print the local URL, normally `http://localhost:5173`.

### Using npm

npm can also be used if Bun is not available:

```bash
npm install
npm run dev
```

## Available Scripts

| Command | Description |
| --- | --- |
| `bun run dev` | Start the Vite development server |
| `bun run build` | Create a production build in `dist/` |
| `bun run preview` | Preview the production build locally |
| `bun run lint` | Run ESLint across the project |

The equivalent npm commands are `npm run dev`, `npm run build`, `npm run preview`, and `npm run lint`.

## API and Authentication

The client reads the API URL from `VITE_API_URL`.

- Public API calls use `src/Hooks/useAxiosPublic.jsx`.
- Authenticated API calls use `src/Hooks/useAxiosSecure.jsx`.
- Authentication state is provided by `src/Providers/AuthProviders.jsx`.
- JWT tokens are stored in `sessionStorage` and attached to secured API requests.
- The secure Axios instance redirects users to `/login` when authentication is invalid or missing.
- Route access is enforced by private and role-based route guards in `src/Routers/`.

## Application Areas

- `/dashboard` — role-based system dashboard
- `/open-discussion` — open academic discussions
- `/knowledge-hub` — knowledge and thought sharing
- `/courses-group` — course groups
- `/counsellingReports` — student counseling reports
- `/with-mentor` and `/next` — student meeting workflows
- `/advisorAccess` — advisor, mentoring, course-teacher, proctor, meeting, and recommendation tools
- `/management-access` — management access
- `/announcements-*` — announcement management
- `/courseCounselling` — teacher counseling workflows

The complete route map is available in `src/Routers/router.jsx`.

## Production Build

Create the build:

```bash
bun run build
```

Deploy the generated `dist/` directory to a static host. The `public/_redirects` file provides the Netlify fallback required for React Router pages.

When deploying, set `VITE_API_URL` in the host environment. Vite variables are compiled into the client bundle, so set them before building; do not use them to store secrets.

## Quality Checks

Run:

```bash
bun run lint
bun run build
```

No automated test script is currently defined in `package.json`.

## Contributing

1. Create a branch from `main`.
2. Keep changes focused and follow the existing component, hook, and route structure.
3. Run lint and build checks before opening a pull request.
4. Do not commit `.env.local`, credentials, tokens, or API secrets.

## Support

- Repository: https://github.com/mdashraful24/smart-mentoring-system-client
