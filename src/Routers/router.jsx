import { createBrowserRouter } from "react-router-dom";
import MainLayout from "../Layouts/MainLayout";
import Login from "../Pages/Login";
import Register from "../Pages/Register";
import PrivateRoute from "./PrivateRoute";
import AuthProvider from "../Providers/AuthProviders";
import DemoForm from "../WorkNeeds/DemoForm";
import ErrorPage from "../Shared/ErrorPage/ErrorPage";
import Dashboard from "../Components/ComComponents/Dashboard/Dashboard";
import OpenDiscussion from "../Components/ComComponents/OpenDiscussion/OpenDiscussion";
import MyProfile from "../Components/ComComponents/ProfileRelatedCom/MyProfile";
import MyProfileEdit from "../Components/ComComponents/ProfileRelatedCom/MyProfileEdit";
import MyProfileForm from "../Components/ComComponents/ProfileRelatedCom/MyProfileForm";
import CounsellingReports from "../Components/Students/CounsellingReports/CounsellingReports";
import CourseCounselling from "../Components/Teachers/Counselling/CourseCounselling";
import CounselingHistory from "../Components/Teachers/Counselling/CounselingHistory";
import HeadAccess from "../Components/Teachers/HeadAccess/HeadAccess";
import AdvisorAccess from "../Components/Teachers/AdvisorAccess/AdvisorAccess";
import StudentMonitoring from "../Components/Teachers/AdvisorAccess/StudentsMonitor/StudentMonitoring";
import MeetingWithGuardian from "../Components/Teachers/AdvisorAccess/StudentsMonitor/Meeting/MeetingWithGuardian";
import MeetingWithStudent from "../Components/Teachers/AdvisorAccess/StudentsMonitor/Meeting/MeetingWithStudent";
import AssociateHeadAccess from "../Components/Teachers/AssociateHeadAccess/AssociateHeadAccess";
import MeetingWithCourseTeacher from "../Components/Teachers/AdvisorAccess/StudentsMonitor/Meeting/MeetingWithCourseTeacher";
import CounsellingRequestToMentor from "../Components/Teachers/Counselling/RequestMentor/ToMentor/CounsellingRequestToMentor";
import HistoryToMentor from "../Components/Teachers/Counselling/RequestMentor/ToMentor/HistoryToMentor";
import CounsellingRequestFromMentor from "../Components/Teachers/Counselling/RequestMentor/FromMentor/CounsellingRequestFromMentor";
import HistoryFromMentor from "../Components/Teachers/Counselling/RequestMentor/FromMentor/HistoryFromMentor";
import RequestForm from "../Components/Teachers/Counselling/RequestMentor/FromMentor/RequestForm";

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
        path: "courseCounselling/requestToMentor",
        element: <PrivateRoute><CounsellingRequestToMentor /></PrivateRoute>
      },
      {
        path: "courseCounselling/requestToMentor/historyToMentor",
        element: <PrivateRoute><HistoryToMentor /></PrivateRoute>
      },
      {
        path: "courseCounselling/requestFromMentor",
        element: <PrivateRoute><CounsellingRequestFromMentor /></PrivateRoute>
      },
      // {
      //   path: "courseCounselling/requestFromMentor/requestForm",
      //   element: <PrivateRoute><RequestForm /></PrivateRoute>
      // },
      // {
      //   path: "courseCounselling/requestFromMentor/requestForm/historyFromMentor",
      //   element: <PrivateRoute><HistoryFromMentor /></PrivateRoute>
      // },
      {
        path: "headAccess",
        element: <PrivateRoute><HeadAccess /></PrivateRoute>
      },
      {
        path: "associateHeadAccess",
        element: <PrivateRoute><AssociateHeadAccess /></PrivateRoute>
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
        path: "advisorAccess/student-monitoring/meeting-course-teacher/:studentId",
        element: <PrivateRoute><MeetingWithCourseTeacher /></PrivateRoute>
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