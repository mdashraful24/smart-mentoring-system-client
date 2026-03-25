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
  <img height="500" src="https://drive.google.com/uc?export=view&id=1dNlYY2yVwD_p-3cKRSNlxtr7wHcPOiX2" alt="Smart Mentoring System" />
</div>

## Project Title
**Developing An Ai-Integrated Smart Mentoring System (SMS) With A Recommendation System Architecture.**

## Overview

The **Smart Mentoring System (SMS)** is a sophisticated web platform designed to revolutionize academic mentorship and collaboration. Moving beyond simple communication, SMS leverages an intelligent recommendation system architecture to provide data-driven insights, personalized guidance, and proactive support for students and faculty. It streamlines academic management, facilitates structured counseling, and fosters a collaborative learning environment through real-time engagement and advanced analytics.

<p><strong>Live Demo:</strong> <a href="https://smart-mentoring-system.netlify.app" target="_blank" rel="noopener noreferrer">Smart Mentoring System</a></p>

## Key Features

- **🧠 Intelligent Recommendation System**: Core architecture providing personalized suggestions for courses, mentors, and academic resources.
- **🔐 Granular Authentication**: Secure, role-based access control (Student, Teacher, Advisor, Head of Department) powered by JWT.
- **💬 Real-time Communication**: Direct messaging and structured discussion forums for effective student-mentor interaction.
- **📊 Advanced Analytics & Dashboards**: Interactive dashboards with dynamic charts (Recharts, Chart.js) for tracking performance, engagement, and counseling outcomes.
- **📚 Comprehensive Academic Management**: Tools for course enrollment, teacher assignment, and tracking academic progress.
- **📝 Structured Counseling System**: Integrated meeting scheduling, report generation, and history tracking for systematic student guidance.
- **📢 Centralized Announcements**: A marquee notification system for broadcasting important updates and news.
- **💡 Collaborative Thought Sharing**: A community board for sharing academic insights, resources, and fostering peer learning.
- **✉️ Automated Notifications**: Proactive email alerts using EmailJS to keep users informed about meetings, announcements, and updates.
- **💾 Persistent & Resilient Storage**: Combines secure API communication with local data management via LocalForage for offline capabilities and performance.
- **📱 Fully Responsive Interface**: Optimized for seamless use across desktops, tablets, and mobile devices.

## Technology Stack

### Core Frontend
- **React 18**: Modern UI library for building a component-based, reactive interface.
- **Vite**: Next-generation frontend tooling for rapid development and optimized builds.

### State Management & Data Fetching
- **TanStack Query (React Query)**: Powerful server-state management for caching, synchronization, and background updates.
- **Axios**: Promise-based HTTP client for making robust API requests.

### Form Handling & Validation
- **React Hook Form**: Performant and flexible form management.
- **Yup**: Schema-based validation for robust data integrity.

### Visualization & Analytics
- **Recharts**: Composable charting library built on React components.
- **react-chartjs-2**: React wrapper for Chart.js, offering a wide range of chart types.
- **Chart.js Plugins**: Extended capabilities like matrix charts and data labels for complex data representation.

### UI & Styling
- **Tailwind CSS**: Utility-first CSS framework for rapid, custom UI development.
- **DaisyUI**: Popular component library for Tailwind CSS, providing accessible and themeable UI components.
- **SCSS**: Advanced CSS preprocessor for complex styling needs.

### User Experience
- **React Toastify & react-hot-toast**: For non-intrusive, real-time notifications.
- **SweetAlert2**: For beautiful, customizable modal dialogs and alerts.
- **Lottie-react**: Seamless integration of high-quality animations.
- **Lucide-react & React Icons**: Comprehensive icon libraries.
- **React Fast Marquee**: For smooth announcement tickers.

### Routing & Navigation
- **React Router DOM v7**: Declarative routing for a single-page application (SPA) experience.

### Authentication & Security
- **JWT (JSON Web Tokens)**: Secure, stateless authentication.
- **HTTP-only Cookies**: For enhanced security, storing tokens to prevent XSS attacks.
- **Axios Interceptors**: For automatic token injection and refresh token handling.

### Utilities & Helpers
- **date-fns**: Modern JavaScript date utility library.
- **lodash**: Utility library for common programming tasks.
- **match-sorter**: Simple but powerful sorting and filtering.
- **localforage**: Offline storage API for better persistence and performance.
- **sort-by**: Utility for sorting collections by property.

## System Architecture

The system employs a modern, modular architecture based on the principles of the **Recommendation System Architecture**. The frontend is structured to consume RESTful APIs, with the AI/recommendation logic residing on a separate backend service. Key architectural layers include:

1.  **Presentation Layer**: React components, layouts, and pages, styled with Tailwind CSS/DaisyUI.
2.  **State Management Layer**: Combines server-state (TanStack Query) with client-state (React hooks) and persistent local storage (LocalForage).
3.  **Data Fetching & Authentication Layer**: Axios interceptors manage JWT tokens and API communication, ensuring secure data flow.
4.  **Routing & Authorization Layer**: React Router v7, integrated with role-based checks to guard routes and render specific components based on user privileges.
5.  **External Services Integration**: EmailJS for transactional emails, with hooks for future AI model integration.

## Project Structure

```
smart-mentoring-system/
├── public/                      # Static assets
├── src/
│   ├── assets/                  # Images, icons, and media
│   ├── Components/              # Feature-based components
│   │   ├── common/              # Reusable UI elements (buttons, modals, forms)
│   │   ├── dashboard/           # Role-specific dashboard components
│   │   ├── discussion/          # Forums and messaging
│   │   ├── announcements/       # Notification and news components
│   │   ├── counselling/         # Meeting scheduling and reports
│   │   ├── courses/             # Course and enrollment management
│   │   └── profile/             # User profile and settings
│   ├── hooks/                   # Custom React hooks for logic reuse
│   ├── layouts/                 # Layout components (e.g., MainLayout, AuthLayout)
│   ├── pages/                   # Route-level components
│   ├── providers/               # Context providers (Auth, Theme, etc.)
│   ├── routers/                 # Route definitions and guards
│   ├── services/                # API service layers (axios instances)
│   ├── store/                   # Client-side state (if any)
│   ├── utils/                   # Helper functions, constants, formatters
│   ├── App.jsx                  # Main application component
│   └── main.jsx                 # Application entry point
├── .env.local                   # Environment variables (not committed)
├── index.html                   # Main HTML file
├── package.json                 # Project dependencies
├── vite.config.js               # Vite configuration
├── tailwind.config.js           # Tailwind CSS configuration
├── postcss.config.js            # PostCSS configuration
└── eslint.config.js             # ESLint configuration
```

## Getting Started

### Prerequisites

- **Node.js** (v18.0 or higher)
- **npm** or **yarn**

### Installation & Setup

1.  **Clone the repository**
    ```bash
    git clone https://github.com/sabbirsolid/smart-mentoring-system.git
    cd smart-mentoring-system
    ```

2.  **Install dependencies**
    ```bash
    npm install
    # or
    yarn install
    ```

3.  **Configure Environment Variables**
    Create a `.env.local` file in the project root and add the required variable:
    ```env
    VITE_API_URL=https://your-api-backend-url.com
    ```
    *Note: The application relies on this variable to communicate with your backend API, which houses the AI recommendation engine and core business logic.*

4.  **Start the development server**
    ```bash
    npm run dev
    # or
    yarn dev
    ```
    The application will be available at `http://localhost:5173`.

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Starts the Vite development server. |
| `npm run build` | Bundles the app for production into the `dist` folder. |
| `npm run preview` | Locally previews the production build. |
| `npm run lint` | Runs ESLint to identify problematic patterns in the code. |

## Deployment

The application is configured for deployment on static hosting platforms like Netlify or Vercel.

**Deploy to Netlify:**
1.  Connect your GitHub repository to Netlify.
2.  Set the build command to `npm run build`.
3.  Set the publish directory to `dist`.
4.  Add the environment variable `VITE_API_URL` in Netlify's dashboard.
5.  Deploy.

The `public/_redirects` file is included to handle client-side routing on Netlify.

## Security & Performance

- **JWT Authentication**: Stateless and secure user verification.
- **Route Guards**: Role-based access control at the router level.
- **Environment Variables**: Sensitive configuration is kept outside the codebase.
- **Code Splitting**: Lazy loading is implemented at the route level for optimal performance.
- **Optimized Assets**: Images are optimized, and fonts are loaded efficiently.

## Future Roadmap

- **AI Recommendation Engine Deep Integration**: Fully implement and refine the recommendation algorithms for courses and mentors based on user data.
- **Natural Language Processing (NLP)**: Integrate NLP for sentiment analysis in counseling reports and discussion forums.
- **Advanced Analytics**: Provide predictive analytics for student performance and retention risks.
- **Mobile Application**: Develop a dedicated mobile app using React Native for enhanced accessibility.

## Support & Contact

For issues, feature requests, or contributions, please reach out:

- **Email**: [smartmentoringsystem@gmail.com](mailto:smartmentoringsystem@gmail.com)
- **GitHub Issues**: [Report an issue](https://github.com/sabbirsolid/smart-mentoring-system/issues)

---

**Version:** 1.0.0  
**Last Updated:** March 2026  
**License:** MIT