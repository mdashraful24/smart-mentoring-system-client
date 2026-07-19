# Smart Mentoring System (SMS)

<div align="center">
  <img height="500" src="https://drive.google.com/uc?export=view&id=1dNlYY2yVwD_p-3cKRSNlxtr7wHcPOiX2" alt="Smart Mentoring System" />
</div>

> 🎓 **Developing An AI-Integrated Smart Mentoring System (SMS) With A Recommendation System Architecture** is an **Engineering Final Year Capstone Project** that demonstrates collaborative software engineering practices, system design, academic research, and modern web application development. This team-based project involved contributions across analysis, architecture design, implementation, testing, and documentation.

## Overview

The **Smart Mentoring System (SMS)** is an AI-integrated mentoring platform designed to enhance academic collaboration through real-time communication and intelligent recommendations. It provides secure user registration and login with JWT authentication, real-time messaging for mentor groups, course groups, and discussions, automated email and SMS notifications for scheduled meetings, dynamic role-based dashboards with data visualization and analytics, and an AI-powered heatmap-based mentor recommendation system.

## 🔗 Live & Other Links

| Resource | URL |
|----------|-----|
| 🌐 **Live Demo** | [smart-mentoring-system.netlify.app](https://smart-mentoring-system.netlify.app) |
| 🐛 **Report an Issue** | [GitHub Issues](https://github.com/sabbirsolid/smart-mentoring-system/issues) |

## 👥 Project Team

This project was developed as a **Engineering Final Year Capstone Project** by a collaborative team.

| Name | Role | GitHub |
|--------|--------|--------|
| Ashraful Islam Ratul | Team Lead / Full Stack Development | [@mdashraful24](https://github.com/mdashraful24) |
| Piash Islam | Full Stack Development | [@Piash2K](https://github.com/Piash2K) |
| Sabbir Ahmed | Full Stack Developer | [@sabbirsolid](https://github.com/sabbirsolid) |

### Contributions

The project was completed through collaborative efforts involving:

- System Analysis & Requirements Engineering
- UI/UX Design
- Frontend Development (React)
- Backend API Development
- Recommendation System Research & Design
- Database Design & Management
- Testing & Quality Assurance
- Documentation & Project Reporting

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

## Dependencies

### Runtime Dependencies

| Package | Version | Description |
|---------|---------|-------------|
| `react` | ^18.3.1 | Core UI library |
| `react-dom` | ^18.3.1 | React DOM rendering |
| `react-router-dom` | ^7.2.0 | Client-side routing |
| `@tanstack/react-query` | ^5.67.1 | Server-state management & caching |
| `axios` | ^1.8.4 | HTTP client for API requests |
| `react-hook-form` | ^7.56.0 | Performant form management |
| `@hookform/resolvers` | ^5.2.1 | Validation resolvers for React Hook Form |
| `yup` | ^1.7.0 | Schema-based form validation |
| `recharts` | ^3.2.1 | Composable charting library |
| `react-chartjs-2` | ^5.3.0 | React wrapper for Chart.js |
| `chartjs-chart-matrix` | ^3.0.0 | Matrix chart type for Chart.js |
| `chartjs-plugin-datalabels` | ^2.2.0 | Data label plugin for Chart.js |
| `react-calendar-heatmap` | ^1.10.0 | GitHub-style calendar heatmap |
| `react-countup` | ^6.5.3 | Animated number counter |
| `sweetalert2` | ^11.19.1 | Customizable modal dialogs |
| `react-toastify` | ^11.0.5 | Toast notifications |
| `react-hot-toast` | ^2.5.2 | Lightweight toast notifications |
| `lottie-react` | ^2.4.1 | Lottie animation integration |
| `lucide-react` | ^0.540.0 | Icon library |
| `react-icons` | ^5.5.0 | Comprehensive icon library |
| `react-feather` | ^2.0.10 | Feather icon set for React |
| `react-fast-marquee` | ^1.6.5 | Smooth marquee/ticker component |
| `react-tooltip` | ^5.28.0 | Tooltip component |
| `react-helmet-async` | ^2.0.5 | Document `<head>` manager |
| `motion` | ^12.9.2 | Animation library |
| `@emailjs/browser` | ^4.4.1 | Client-side email sending via EmailJS |
| `date-fns` | ^4.1.0 | Date utility library |
| `lodash` | ^4.17.21 | General-purpose utility library |
| `match-sorter` | ^8.0.0 | Sorting and filtering utility |
| `sort-by` | ^1.2.0 | Collection sorting helper |
| `localforage` | ^1.10.0 | Offline/local storage API |

### Dev Dependencies

| Package | Version | Description |
|---------|---------|-------------|
| `vite` | ^6.2.0 | Frontend build tool & dev server |
| `@vitejs/plugin-react` | ^4.3.4 | Vite plugin for React Fast Refresh |
| `tailwindcss` | ^3.4.17 | Utility-first CSS framework |
| `daisyui` | ^5.0.0 | Tailwind CSS component library |
| `sass-embedded` | ^1.87.0 | SCSS preprocessor |
| `postcss` | ^8.5.3 | CSS transformation tool |
| `autoprefixer` | ^10.4.20 | CSS vendor prefix automation |
| `@tailwindcss/typography` | ^0.5.16 | Typography plugin for Tailwind |
| `eslint` | ^9.21.0 | JavaScript linter |
| `eslint-plugin-react-hooks` | ^5.1.0 | ESLint rules for React Hooks |
| `eslint-plugin-react-refresh` | ^0.4.19 | ESLint plugin for React Refresh |
| `@eslint/js` | ^9.21.0 | ESLint core JS rules |
| `globals` | ^15.15.0 | Global variable definitions for ESLint |
| `@types/react` | ^19.0.10 | TypeScript types for React |
| `@types/react-dom` | ^19.0.4 | TypeScript types for React DOM |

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
│   ├── hooks/                   # Custom React hooks for logic reuse
│   ├── layouts/                 # Layout components (e.g., MainLayout, AuthLayout)
│   ├── pages/                   # Route-level components
│   ├── providers/               # Context providers (Auth, Theme, etc.)
│   ├── routers/                 # Route definitions and guards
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

## Sample Testing Credentials

| User ID     | Email           | Password    |
|-------------|-----------------|-------------|
| 111-111-111 | test@diu.edu.bd | test@User12 |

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

## 📄 License

This project is licensed under the MIT License.

---

**Version:** 1.0.0  
**Last Updated:** March 2026  
**License:** MIT
