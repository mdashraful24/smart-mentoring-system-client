import { createBrowserRouter } from "react-router-dom";
import MainLayout from "../Layouts/MainLayout";
import Login from "../Pages/Login";
import Register from "../Pages/Register";
import Dashboard from "../Pages/Dashboard";
import PrivateRoute from "./PrivateRoute";
import MyProfileEdit from "../Dashboard/Students/MyProfileEdit";
import AuthProvider from "../Providers/AuthProviders";
import MyProfile from "../Dashboard/Students/MyProfile";
import MyProfileForm from "../Dashboard/Students/MyProfileForm";
import CourseCounselling from "../Dashboard/Teachers/Counselling/CourseCounselling";
import CounselingHistory from "../Dashboard/Teachers/Counselling/CounselingHistory";
import CounsellingReports from "../Dashboard/Students/CounsellingReports";
import AdvisorAccess from "../Dashboard/Teachers/AdvisorAccess";
import HeadAccess from "../Dashboard/Teachers/HeadAccess";
import StudentMonitoring from "../Dashboard/Teachers/StudentMonitoring";
import DemoForm from "../WorkNeeds/DemoForm";
import MeetingWithGuardian from "../Dashboard/Teachers/Meeting/MeetingWithGuardian";
import MeetingWithStudent from "../Dashboard/Teachers/Meeting/MeetingWithStudent";
import OpenDiscussion from "../Dashboard/Components/OpenDiscussion";
import ErrorPage from "../Shared/ErrorPage/ErrorPage";

const router = createBrowserRouter([
  {
    path: "/",
    element: (
      <AuthProvider>
        <MainLayout />
      </AuthProvider>
    ),
    children: [
      {
        path: "/",
        element: <PrivateRoute><MyProfile /></PrivateRoute>
      },
      {
        path: "login",
        element: <Login />
      },
      {
        path: "register",
        element: <Register />
      },
      {
        path: "dashboard",
        element: <PrivateRoute><Dashboard /></PrivateRoute>
      },
      {
        path: "open-discussion",
        element: <PrivateRoute><OpenDiscussion /></PrivateRoute>
      },

      // Student routes
      {
        path: "studentForm",
        element: <PrivateRoute><MyProfileForm /></PrivateRoute>
      },
      {
        path: "studentProfileEdit",
        element: <PrivateRoute><MyProfileEdit /></PrivateRoute>
      },
      {
        path: "counsellingReports",
        element: <PrivateRoute><CounsellingReports /></PrivateRoute>
      },

      // Others Officials
      {
        path: "courseCounselling",
        element: <PrivateRoute><CourseCounselling /></PrivateRoute>
      },
      {
        path: "courseCounselling/counselingHistory",
        element: <PrivateRoute><CounselingHistory /></PrivateRoute>
      },
      {
        path: "headAccess",
        element: <PrivateRoute><HeadAccess /></PrivateRoute>
      },
      {
        path: "advisorAccess",
        element: <PrivateRoute><AdvisorAccess /></PrivateRoute>
      },
      {
        path: "advisorAccess/student-monitoring/:studentId",
        element: <PrivateRoute><StudentMonitoring /></PrivateRoute>
      },
      {
        path: "advisorAccess/student-monitoring/meeting-guardian/:studentId",
        element: <PrivateRoute><MeetingWithGuardian /></PrivateRoute>
      },
      {
        path: "advisorAccess/student-monitoring/meeting-student/:studentId",
        element: <PrivateRoute><MeetingWithStudent /></PrivateRoute>
      },
      {
        path: "demo",
        element: <PrivateRoute><DemoForm /></PrivateRoute>
      }
    ],
  },
  {
    path: "*",
    element: <ErrorPage />
  }
]);

export default router;