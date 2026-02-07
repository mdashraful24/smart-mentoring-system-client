# Smart Mentoring System

<div align="center">
  <img height="500" src="https://drive.google.com/uc?export=view&id=1dNlYY2yVwD_p-3cKRSNlxtr7wHcPOiX2" alt="Smart Mentoring System" />
</div>

## Overview

The **Smart Mentoring System (SMS)** is a comprehensive web-based platform designed to facilitate seamless communication, mentorship, and academic collaboration between students and faculty. This modern application streamlines course management, student counseling, and real-time discussions while providing analytics and insights through interactive dashboards.

**Live Application:** [https://smart-mentoring-system.netlify.app](https://smart-mentoring-system.netlify.app)

## Key Features

- **Secure Authentication**: Role-based access control with JWT-based security
- **Real-time Communication**: Direct messaging and discussion forums for students and mentors
- **Advanced Analytics**: Dynamic dashboards with interactive charts and performance metrics
- **Course Management**: Comprehensive course tracking and teacher assignment system
- **Student Counseling**: Structured meeting scheduling and counseling report systems
- **Announcements & News**: Marquee notifications and important updates distribution
- **Thought Sharing**: Community discussion board for academic insights and peer learning
- **Email Notifications**: Automated email alerts via EmailJS integration
- **Responsive Design**: Fully responsive interface optimized for all devices
- **Persistent Storage**: Secure local data management with LocalForage integration

## Technology Stack

### Frontend Framework
- **React** 18 - UI library
- **Vite** - Modern build tool and development server

### State Management & Data Fetching
- **React Query** - Server state management
- **Axios** - HTTP client

### Form & Input Management
- **React Hook Form** - Efficient form handling
- **Custom Select Components** - Advanced selection controls

### Visualization & Analytics
- **Recharts** - Interactive React chart library
- **react-chartjs-2** - Chart.js integration for React

### UI & Styling
- **Tailwind CSS** - Utility-first CSS framework
- **DaisyUI** - Tailwind CSS component library
- **SCSS** - Advanced styling capabilities

### Notifications & Alerts
- **React Toastify** - Toast notifications
- **SweetAlert2** - Beautiful popup alerts
- **react-hot-toast** - Hot toast notifications

### Routing & Navigation
- **React Router DOM** v7 - Client-side routing

### Authentication & Storage
- **JWT (JSON Web Tokens)** - Secure authentication
- **LocalStorage** - Browser-based data persistence
- **Cookies** - Session management
- **LocalForage** - Advanced local storage

### Utilities
- **Lodash** - JavaScript utility library
- **Match Sorter** - Smart filtering and sorting
- **EmailJS** - Email service integration

## Project Structure

```
smart-mentoring-system/
├── src/
│   ├── Components/              # React components grouped by feature
│   │   ├── ComComponents/       # Common components
│   │   │   ├── Announcement/    # News and announcements
│   │   │   ├── Dashboard/       # Dashboard views
│   │   │   ├── OpenDiscussion/  # Discussion forums
│   │   │   ├── ProfileRelatedCom/ # User profile components
│   │   │   └── ThoughtShare/    # Thought sharing/blogging
│   │   ├── Students/            # Student-specific components
│   │   │   └── CounsellingReports/ # Counseling-related features
│   │   └── Teachers/            # Teacher-specific components
│   │       ├── AdvisorAccess/   # Advisor dashboard
│   │       ├── AssociateHeadAccess/ # Associate head features
│   │       ├── HeadAccess/      # Department head features
│   │       └── Counselling/     # Counseling management
│   ├── Hooks/                   # Custom React hooks
│   ├── Pages/                   # Page-level components
│   ├── Layouts/                 # Layout components
│   ├── Providers/               # Context providers
│   ├── Routers/                 # Routing configuration
│   ├── Shared/                  # Shared/common components
│   ├── Utilities/               # Helper functions and utilities
│   ├── data/                    # Static data and configurations
│   └── assets/                  # Images, icons, and media
├── public/                      # Static assets
├── package.json                 # Project dependencies
├── vite.config.js              # Vite configuration
├── tailwind.config.js          # Tailwind CSS configuration
├── postcss.config.js           # PostCSS configuration
└── eslint.config.js            # ESLint configuration
```

## Prerequisites

Before you begin, ensure you have the following installed on your system:
- **Node.js** (v16.0.0 or higher)
- **npm** (v7.0.0 or higher) or **yarn**
- **Git**

## Installation & Setup

### 1. Clone the Repository

```bash
git clone https://github.com/sabbirsolid/smart-mentoring-system.git
cd smart-mentoring-system
```

### 2. Install Dependencies

```bash
npm install
```

Or using yarn:
```bash
yarn install
```

### 3. Environment Configuration

Create a `.env.local` file in the project root and configure the following environment variables:

```env
VITE_API_BASE_URL=your_api_url_here
VITE_EMAILJS_SERVICE_ID=your_emailjs_service_id
VITE_EMAILJS_TEMPLATE_ID=your_emailjs_template_id
VITE_EMAILJS_PUBLIC_KEY=your_emailjs_public_key
```

### 4. Run the Development Server

```bash
npm run dev
```

The application will be available at `http://localhost:5173`

### 5. Build for Production

```bash
npm run build
```

### 6. Preview Production Build

```bash
npm run preview
```

## Code Quality

### Lint and Format Code

Run ESLint to check for code quality issues:

```bash
npm run lint
```

Fix linting issues automatically:

```bash
npm run lint -- --fix
```

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm run preview` | Preview production build locally |
| `npm run lint` | Run ESLint checks |

## Deployment

The project is configured for deployment on Netlify. The `public/_redirects` file is configured for single-page application routing.

### Deploy to Netlify

1. Connect your GitHub repository to Netlify
2. Set build command: `npm run build`
3. Set publish directory: `dist`
4. Deploy

For detailed deployment instructions, visit [Netlify Documentation](https://docs.netlify.com/)

## Screenshots

### Login Interface
![Login Page](https://drive.google.com/uc?export=view&id=1hje1Pp4IMCOWFKprT-F4kwOEEgKtmsQw)

### Registration Interface
![Register Page](https://drive.google.com/uc?export=view&id=1Ab1MkeLhqmk-JPW9IzbShqpPLWbZbPnW)

## Key Components

### Authentication
- Secure login and registration with JWT tokens
- Role-based access control (Student, Teacher, Advisor, Head)
- Password recovery via email

### Dashboards
- Student Dashboard: View courses, meetings, and academic progress
- Teacher Dashboard: Manage courses, students, and create announcements
- Advisor Dashboard: Monitor students and schedule counseling sessions
- Head Dashboard: Oversee department operations and reports

### Communication Features
- Real-time discussion forums
- Peer-to-peer messaging
- Announcement broadcasts
- Email notifications

### Academic Management
- Course enrollment and tracking
- Meeting scheduling and management
- Counseling report generation
- Performance analytics and charts

## Troubleshooting

### Common Issues

**Issue: Port 5173 already in use**
```bash
# Use a different port
npm run dev -- --port 3000
```

**Issue: Dependencies not installed correctly**
```bash
# Clear node_modules and reinstall
rm -rf node_modules
npm install
```

<!-- **Issue: Environment variables not loaded**
- Ensure `.env.local` file exists in project root
- Restart development server after updating `.env.local`
- Variables must start with `VITE_` prefix -->

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## Performance Optimization

- Lazy loading for route components
- Image optimization with responsive design
- Chunked bundle splitting
- CSS optimization with Tailwind CSS

## Security Considerations

- JWT-based authentication
- Secure HTTP-only cookies
- CORS configuration for API requests
- Input validation and sanitization
- Protected API routes with role-based checks

<!-- ## Contributing

We welcome contributions! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

### Code Style Guidelines

- Use functional components with hooks
- Follow React best practices
- Use meaningful variable and function names
- Add comments for complex logic
- Keep components modular and reusable -->

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support & Contact

For support, feature requests, or bug reports:

- **Email**: [smartmentoringsystem@gmail.com](mailto:smartmentoringsystem@gmail.com)
- **GitHub Issues**: [Report an issue](https://github.com/sabbirsolid/smart-mentoring-system/issues)

## Acknowledgments

- Built with [React](https://react.dev/) and [Vite](https://vitejs.dev/)
- UI components from [DaisyUI](https://daisyui.com/) and [Tailwind CSS](https://tailwindcss.com/)
- Icons and assets from various open-source libraries
- Thanks to all contributors and users

---

**Last Updated**: February 2026
