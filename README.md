# Smart Mentoring System (SMS)

[![Netlify Status](https://api.netlify.com/api/v1/badges/your-badge-id/deploy-status)](https://app.netlify.com/sites/smart-mentoring-system/deploys)
[![React](https://img.shields.io/badge/React-18.2.0-61DAFB?logo=react)](https://reactjs.org/)
[![Vite](https://img.shields.io/badge/Vite-5.0.0-646CFF?logo=vite)](https://vitejs.dev/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.4.0-06B6D4?logo=tailwindcss)](https://tailwindcss.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

<div align="center">
  <img height="400" src="https://drive.google.com/uc?export=view&id=1dNlYY2yVwD_p-3cKRSNlxtr7wHcPOiX2" alt="Smart Mentoring System Architecture" />
</div>

## **Enterprise Overview**

The **Smart Mentoring System (SMS)** is a mission-critical, role-based academic management platform engineered to bridge the communication gap between students and faculty. It provides a centralized ecosystem for course management, structured mentorship, and data-driven insights.

Designed with a modular architecture, SMS leverages modern web technologies to deliver a secure, scalable, and high-performance experience. It replaces fragmented communication channels (email, spreadsheets) with a unified, auditable workflow.

**Live Demo:** [https://smart-mentoring-system.netlify.app](https://smart-mentoring-system.netlify.app)

---

## **Core Business Capabilities**

*   **🔐 Granular Role-Based Access Control (RBAC):** Implements a strict hierarchical permission model (Student, Teacher, Advisor, Associate Head, Head) secured by JWT.
*   **💬 Asynchronous & Synchronous Communication:** Facilitates real-time discussions, structured counseling reports, and broadcast announcements with persistent audit trails.
*   **📊 Executive Dashboards & Analytics:** Delivers role-specific, interactive data visualizations using Recharts, enabling performance monitoring and strategic decision-making.
*   **📚 Curriculum & Course Management:** Provides a centralized repository for course materials, teacher assignments, and student enrollment tracking.
*   **📅 Structured Mentorship Workflow:** Manages the complete lifecycle of student counseling—from meeting scheduling and report generation to historical trend analysis.
*   **📢 Institutional Notification System:** Distributes critical updates via a marquee ticker and targeted announcements, integrated with EmailJS for automated communication.

---

## **Technology Stack**

| Category | Technology | Purpose |
| :--- | :--- | :--- |
| **Core** | React 18, Vite, Node.js | High-performance UI library and build toolchain. |
| **State & Data** | React Query, Axios | Server-state synchronization, caching, and HTTP client. |
| **Routing** | React Router DOM v7 | Client-side routing with lazy loading. |
| **Styling** | Tailwind CSS, DaisyUI, SCSS | Utility-first styling with a pre-built component system. |
| **UI/UX** | React Hook Form, SweetAlert2, React Toastify | Performant form handling and user feedback mechanisms. |
| **Visualization** | Recharts, react-chartjs-2 | Dynamic, responsive data visualization for dashboards. |
| **Authentication** | JWT, Cookies, LocalStorage | Stateless authentication with secure session management. |
| **Utilities** | Lodash, Match Sorter, LocalForage | Advanced data manipulation, filtering, and persistent storage. |
| **Communication** | EmailJS | Automated email notifications and alerts. |
| **DevOps** | Netlify, Git | CI/CD pipeline and version control. |

---

## **System Architecture**

The project follows a **feature-based modular architecture**, ensuring separation of concerns and maintainability.

```text
src/
├── assets/                 # Static assets (images, fonts, icons)
├── components/             # Reusable UI components organized by domain
│   ├── common/             # Shared components (Modals, Buttons, Loaders)
│   ├── dashboard/          # Role-specific dashboard views
│   ├── communication/      # Messaging, announcements, discussions
│   ├── management/         # Course, user, and meeting management
│   └── reports/            # Counseling and performance reports
├── hooks/                  # Custom React hooks for business logic
├── layouts/                # Page layout structures (Auth, Dashboard)
├── pages/                  # Top-level route components
├── providers/              # Context providers (Auth, Theme, QueryClient)
├── routes/                 # Application routing configuration
├── services/               # API service layer (Axios instances, endpoints)
├── types/                  # TypeScript type definitions and interfaces
├── utils/                  # Helper functions, constants, formatters
└── main.jsx                # Application entry point
```

---

## **Prerequisites**

*   **Node.js:** v18.0.0 or higher
*   **Package Manager:** npm v9.0+ or yarn v1.22+
*   **Git:** Latest stable version

---

## **Deployment & Setup Guide**

### **1. Clone the Repository**
```bash
git clone https://github.com/sabbirsolid/smart-mentoring-system.git
cd smart-mentoring-system
```

### **2. Install Dependencies**
```bash
npm install
# or
yarn install
```

### **3. Environment Configuration**
Create a `.env.local` file in the root directory. This project uses **Vite's environment variable system** (prefix `VITE_`).

```env
# API Configuration (Required)
VITE_API_URL=https://api.yourdomain.com/v1

# Optional: EmailJS Integration (for automated notifications)
VITE_EMAILJS_SERVICE_ID=your_service_id
VITE_EMAILJS_TEMPLATE_ID=your_template_id
VITE_EMAILJS_PUBLIC_KEY=your_public_key
```

> **Note:** Only `VITE_API_URL` is mandatory for basic functionality. EmailJS variables are optional and only required if email notifications are enabled.

### **4. Run Development Server**
```bash
npm run dev
```
The application will be served at `http://localhost:5173`.

### **5. Production Build**
```bash
npm run build
# Outputs to the 'dist' directory, optimized for production.
```

### **6. Preview Production Build**
```bash
npm run preview
```

---

## **CI/CD Pipeline (Netlify)**

This project is configured for seamless deployment to Netlify with the following settings:

*   **Build Command:** `npm run build`
*   **Publish Directory:** `dist`
*   **Environment Variables:** Configured via Netlify's UI for security.

The `public/_redirects` file ensures that all routes are handled by the React Router for single-page application (SPA) functionality.

---

## **API Integration**

The application communicates with the backend REST API through a centralized service layer. All API requests are routed through the base URL defined in `VITE_API_URL`.

### **Service Layer Structure**
```javascript
// Example API service structure
src/services/
├── api.js          # Axios instance with interceptors
├── auth.js         # Authentication endpoints
├── users.js        # User management endpoints
├── courses.js      # Course-related endpoints
├── counseling.js   # Counseling and meeting endpoints
└── announcements.js # Announcement management endpoints
```

### **Authentication Flow**
1. User credentials are sent to the authentication endpoint
2. Server validates credentials and returns a JWT
3. Token is stored in HTTP-only cookies for enhanced security
4. Subsequent requests include the token in the Authorization header
5. Token is automatically refreshed when expired

---

## **Code Quality & Standards**

To maintain a high-quality codebase, we enforce strict linting and formatting rules.

### **Linting**
Run ESLint to analyze code for potential errors and stylistic issues:
```bash
npm run lint
```
Automatically fix fixable issues:
```bash
npm run lint -- --fix
```

### **Commit Conventions**
We follow the [Conventional Commits](https://www.conventionalcommits.org/) specification for clear, machine-readable commit history.
*   `feat:` A new feature
*   `fix:` A bug fix
*   `docs:` Documentation only changes
*   `style:` Code style changes (formatting, semicolons)
*   `refactor:` Code change that neither fixes a bug nor adds a feature
*   `test:` Adding missing or correcting existing tests
*   `chore:` Changes to the build process or auxiliary tools

---

## **Security Architecture**

*   **Authentication:** JWT stored in HTTP-only cookies to mitigate XSS attacks.
*   **Authorization:** Middleware layer on all protected API routes validates role-based permissions.
*   **Input Validation:** All user inputs are sanitized both on the client (React Hook Form) and server-side.
*   **CORS:** Strictly configured to allow requests only from the designated frontend domains.
*   **Dependency Scanning:** Regular audits with `npm audit` to identify and patch vulnerabilities.

---

## **Performance Optimizations**

*   **Code Splitting:** Route-based lazy loading with `React.lazy()` and Suspense.
*   **Asset Optimization:** Vite's build process includes tree-shaking, minification, and image optimization.
*   **State Management:** React Query intelligently caches and de-duplicates API requests, reducing network overhead.
*   **CSS Efficiency:** Tailwind's JIT engine generates only the styles used in production, resulting in a minimal CSS bundle.

---

## **Troubleshooting**

| Issue | Diagnostic Steps | Solution |
| :--- | :--- | :--- |
| **Port 5173 already in use** | `lsof -i :5173` | `npm run dev -- --port 3000` |
| **Environment variables not loaded** | Check `.env.local` file exists and variables are prefixed with `VITE_`. | Restart the dev server after changes. |
| **API calls failing** | Check network tab for CORS errors or 401/403 status codes. | Verify `VITE_API_URL` and ensure API server is running. |
| **Build failing with memory errors** | Node process running out of memory. | Increase Node memory limit: `NODE_OPTIONS="--max-old-space-size=4096" npm run build` |
| **Email notifications not sending** | EmailJS configuration missing or incorrect. | Verify EmailJS variables are set in `.env.local` or Netlify environment. |

---

## **Browser Support**

We support the last two versions of the following browsers to ensure a modern, secure experience:
*   **Google Chrome** (Latest)
*   **Mozilla Firefox** (Latest)
*   **Apple Safari** (Latest)
*   **Microsoft Edge** (Latest)

---

## **Contributing**

We welcome contributions from the community. To contribute, please follow the GitHub Flow:

1.  **Fork** the repository.
2.  Create a **feature branch**: `git checkout -b feature/amazing-feature`.
3.  **Commit** your changes following the commit convention.
4.  **Push** to the branch: `git push origin feature/amazing-feature`.
5.  Open a **Pull Request** to the `main` branch.

---

## **License**

Distributed under the MIT License. See `LICENSE` for more information.

---

## **Contact & Support**

For technical support, feature requests, or bug reports:
*   **Email:** [smartmentoringsystem@gmail.com](mailto:smartmentoringsystem@gmail.com)
*   **Issue Tracker:** [GitHub Issues](https://github.com/sabbirsolid/smart-mentoring-system/issues)

---

**Last Updated:** March 2026
