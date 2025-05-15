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

const router = createBrowserRouter([
  {
    path: "/",
    element: <AuthProvider>
      <MainLayout></MainLayout>
    </AuthProvider>,
    children: [
      {
        path: "/",
        element: <MyProfile></MyProfile>
      },
      {
        path: "login",
        element: <Login></Login>,
      },
      {
        path: "register",
        element: <Register></Register>,
      },
      {
        path: "dashboard",
        element: <PrivateRoute><Dashboard></Dashboard></PrivateRoute>
      },

      // Student
      {
        path: "studentForm",
        element: <MyProfileForm></MyProfileForm>
      },
      {
        path: "studentProfileEdit",
        element: <MyProfileEdit></MyProfileEdit>
      },
      {
        path: "counsellingReports",
        element: <CounsellingReports></CounsellingReports>
      },

      // Others Officials
      {
        path: "courseCounselling",
        element: <CourseCounselling></CourseCounselling>
      },
      {
        path: "courseCounselling/counselingHistory",
        element: <CounselingHistory></CounselingHistory>
      },
      {
        path: "headAccess",
        element: <HeadAccess />
      },
      {
        path: "advisorAccess",
        element: <AdvisorAccess />
      },
      {
        path: "advisorAccess/student-monitoring/:studentId",
        element: <StudentMonitoring />
      },
      {
        path: "advisorAccess/student-monitoring/meeting-guardian/:studentId",
        element: <MeetingWithGuardian />
      },
      {
        path: "advisorAccess/student-monitoring/meeting-student/:studentId",
        element: <MeetingWithStudent />
      },
      {
        path: "demo",
        element: <DemoForm />
      }
    ],
  },
]);

export default router;