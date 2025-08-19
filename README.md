# Smart Mentoring System

<div align="center">
  <img height="500" src="https://drive.google.com/uc?export=view&id=1M4Xmv416pRNd3lf3oyrrImC4hbijzZVe" />
</div>

###

A modern web application designed to streamline mentoring and communication between students and mentors. Built with React, Vite and powerful libraries like React Query, ChartJS, and SweetAlert2.

🚀 **Live Demo:** [SMS](https://smart-mentoring-system.netlify.app)

## 🚀 Features

- 🔒 Secure authentication
- 💬 Real-time messaging and communication
- 📊 Dynamic analytics with charts (Recharts & ChartJS)
- 📧 Email notifications with EmailJS
- 📁 Persistent storage using LocalForage
- 🔍 Smart filtering & sorting using Match Sorter and Lodash
- 🧠 Form handling with React Hook Form
- ☁️ Toast and SweetAlert notifications
- 📈 Interactive dashboards for mentors and students

## 🛠️ Tech Stack

- **Frontend**: React 18, Vite
- **State Management**: React Query
- **Form Management**: React Hook Form
- **Charts**: Recharts, react-chartjs-2
- **Notifications**: react-toastify, SweetAlert2, react-hot-toast
- **Routing**: React Router DOM v7
- **Styling**: Tailwind CSS, DaisyUI, SCSS
- **Auth/Storage**: JWT, LocalStorage, Cookies
- **Other Utilities**: EmailJS, Axios, Lodash, Match Sorter

## 🗃️ Project Structure: smart-mentoring-system

   ```bash
   ├── .firebase/
   │   └── hosting.ZGlzdA.cache 🚫 (auto-hidden)
   ├── .git/ 🚫 (auto-hidden)
   ├── .vscode/ 🚫 (auto-hidden)
   ├── dist/ 🚫 (auto-hidden)
   ├── node_modules/ 🚫 (auto-hidden)
   ├── public/
   │   ├── _redirects
   │   ├── index.html
   │   └── vite.svg
   ├── src/
   │   ├── Components/
   │   │   ├── ComComponents/
   │   │   │   ├── Dashboard/
   │   │   │   │   ├── Others/
   │   │   │   │   │   ├── Announcement/
   │   │   │   │   │   │   ├── AnnounceForm.jsx
   │   │   │   │   │   │   ├── AnnouncementDetails.jsx
   │   │   │   │   │   │   ├── AnnouncementEdit.jsx
   │   │   │   │   │   │   ├── AnnouncementsList.jsx
   │   │   │   │   │   │   └── NewsMarquee.jsx
   │   │   │   │   │   ├── ChartCard.jsx
   │   │   │   │   │   ├── StatCard.jsx
   │   │   │   │   │   └── TinyLineChart.jsx
   │   │   │   │   └── Dashboard.jsx
   │   │   │   ├── OpenDiscussion/
   │   │   │   │   ├── MessageSkeleton.jsx
   │   │   │   │   └── OpenDiscussion.jsx
   │   │   │   └── ProfileRelatedCom/
   │   │   │       ├── CustomSelect/
   │   │   │       │   └── CustomSelect.jsx
   │   │   │       ├── EditMyProfile/
   │   │   │       │   ├── EditUserInfo/
   │   │   │       │   │   ├── EditStudentInfo.jsx
   │   │   │       │   │   └── TeacherInfoEdit.jsx
   │   │   │       │   └── MyProfileEdit.jsx
   │   │   │       ├── MyProfile/
   │   │   │       │   ├── UserRole/
   │   │   │       │   │   ├── StudentProfile.jsx
   │   │   │       │   │   └── TeachersProfile.jsx
   │   │   │       │   └── MyProfile.jsx
   │   │   │       └── MyProfileForm/
   │   │   │           ├── UserInfoForm/
   │   │   │           │   ├── StudentForm.jsx
   │   │   │           │   └── TeacherForm.jsx
   │   │   │           └── MyProfileForm.jsx
   │   │   ├── Students/
   │   │   │   └── CounsellingReports/
   │   │   │       └── CounsellingReports.jsx
   │   │   └── Teachers/
   │   │       ├── AdvisorAccess/
   │   │       │   ├── CourseTeacher/
   │   │       │   │   └── CourseTeacher.jsx
   │   │       │   ├── NextMeetings/
   │   │       │   │   └── NextMeetings.jsx
   │   │       │   ├── ProctorOffice/
   │   │       │   │   ├── SendRequest/
   │   │       │   │   │   ├── DeptHead.jsx
   │   │       │   │   │   └── Mentor.jsx
   │   │       │   │   └── ProctorOffice.jsx
   │   │       │   ├── StudentsMonitor/
   │   │       │   │   ├── Meeting/
   │   │       │   │   │   ├── MeetingWithCourseTeacher.jsx
   │   │       │   │   │   ├── MeetingWithGuardian.jsx
   │   │       │   │   │   └── MeetingWithStudent.jsx
   │   │       │   │   └── StudentMonitoring.jsx
   │   │       │   ├── AdvisorAccess.jsx
   │   │       │   └── SummaryDropdown.jsx
   │   │       ├── AssociateHeadAccess/
   │   │       │   └── AssociateHeadAccess.jsx
   │   │       ├── Counselling/
   │   │       │   ├── RequestMentor/
   │   │       │   │   ├── FromMentor/
   │   │       │   │   │   └── CounsellingRequestFromMentor.jsx
   │   │       │   │   └── ToMentor/
   │   │       │   │       ├── CounsellingRequestToMentor.jsx
   │   │       │   │       └── HistoryToMentor.jsx
   │   │       │   ├── CounselingHistory.jsx
   │   │       │   ├── CourseCounselling.jsx
   │   │       │   ├── DropdownButton.jsx
   │   │       │   └── DropdownList.jsx
   │   │       └── HeadAccess/
   │   │           └── HeadAccess.jsx
   │   ├── Hooks/
   │   │   ├── useAuth.jsx
   │   │   ├── useAxiosPublic.jsx
   │   │   ├── useAxiosSecure.jsx
   │   │   ├── useDataFetch.jsx
   │   │   ├── useStudent.jsx
   │   │   └── useTeacher.jsx
   │   ├── Layouts/
   │   │   ├── MainLayout.jsx
   │   │   └── UsersLayout.jsx
   │   ├── Pages/
   │   │   ├── Login.jsx
   │   │   ├── Register.jsx
   │   │   └── ResetPassword.jsx
   │   ├── Providers/
   │   │   └── AuthProviders.jsx
   │   ├── Routers/
   │   │   ├── LoginRouter.jsx
   │   │   ├── PrivateRoute.jsx
   │   │   ├── RegisterRoute.jsx
   │   │   ├── StudentRoute.jsx
   │   │   ├── TeacherRoute.jsx
   │   │   └── router.jsx
   │   ├── Shared/
   │   │   ├── ErrorPage/
   │   │   │   └── ErrorPage.jsx
   │   │   ├── Footer/
   │   │   │   └── Footer.jsx
   │   │   ├── Loading/
   │   │   │   └── Loading.jsx
   │   │   ├── MessageCom/
   │   │   │   └── MessageComponent.jsx
   │   │   └── Navbar/
   │   │       └── Navbar.jsx
   │   ├── WorkNeeds/
   │   │   ├── CounsellingMessage.jsx
   │   │   └── DemoForm.jsx
   │   ├── assets/
   │   │   ├── Others/
   │   │   │   ├── 2.jpg
   │   │   │   ├── Screenshot (91).png
   │   │   │   ├── Screenshot 2025-05-03 214005.png
   │   │   │   └── blood.png
   │   │   ├── Users/
   │   │   │   └── default-avatar.jpg
   │   │   └── diuLogo/
   │   │       └── diuLogo.png
   │   ├── data/
   │   │   ├── departments.json
   │   │   ├── fromDepartment.json
   │   │   └── tfDepart.json
   │   ├── App.css
   │   ├── App.jsx
   │   ├── index.css
   │   └── main.jsx
   ├── .env.local 🚫 (auto-hidden)
   ├── .firebaserc
   ├── .gitignore
   ├── README.md
   ├── eslint.config.js
   ├── firebase.json
   ├── index.html
   ├── package-lock.json
   ├── package.json
   ├── postcss.config.js
   ├── tailwind.config.js
   └── vite.config.js
   ```

## 🔧 Installation & Setup

1. **Clone the repository:**

   ```bash
   git clone https://github.com/sabbirsolid/smart-mentoring-system.git
   cd smart-mentoring-system
   ```

2. **Install dependencies:**

   ```bash
   npm install
   ```

3. **Run the development server:**

   ```bash
   npm run dev
   ```

4. **Build for production:**

   ```bash
   npm run build
   ```

5. **Preview the production build:**

   ```bash
   npm run preview
   ```

## ✅ Linting

Run ESLint to check for lint errors:

```bash
npm run lint
```

## 📫 Contact

For suggestions or feedback, feel free to reach out:

* 📧 Email: [smartmentoringsystem@gmail.com](smartmentoringsystem@gmail.com)