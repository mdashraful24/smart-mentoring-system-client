import { createBrowserRouter } from "react-router-dom";
import MainLayout from "../Layouts/MainLayout";
import Login from "../Pages/Login";
import Register from "../Pages/Register";
import ResetPassword from "../Pages/ResetPassword";
import PrivateRoute from "./PrivateRoute";
import AuthProvider from "../Providers/AuthProviders";
import ErrorPage from "../Shared/ErrorPage/ErrorPage";
import Dashboard from "../Components/ComComponents/Dashboard/Dashboard";
import OpenDiscussion from "../Components/ComComponents/OpenDiscussion/OpenDiscussion";
import MyProfile from "../Components/ComComponents/ProfileRelatedCom/MyProfile/MyProfile";
import MyProfileForm from "../Components/ComComponents/ProfileRelatedCom/MyProfileForm/MyProfileForm";
import MyProfileEdit from "../Components/ComComponents/ProfileRelatedCom/EditMyProfile/MyProfileEdit";
import CounsellingReports from "../Components/Students/CounsellingReports/CounsellingReports";
import CourseCounselling from "../Components/Teachers/Counselling/CourseCounselling";
import CounselingHistory from "../Components/Teachers/Counselling/CounselingHistory";
import HeadAccess from "../Components/Teachers/HeadAccess/HeadAccess";
import StudentMonitoring from "../Components/Teachers/AdvisorAccess/StudentsMonitor/StudentMonitoring";
import MeetingWithGuardian from "../Components/Teachers/AdvisorAccess/StudentsMonitor/Meeting/MeetingWithGuardian";
import MeetingWithStudent from "../Components/Teachers/AdvisorAccess/StudentsMonitor/Meeting/MeetingWithStudent";
import AssociateHeadAccess from "../Components/Teachers/AssociateHeadAccess/AssociateHeadAccess";
import MeetingWithCourseTeacher from "../Components/Teachers/AdvisorAccess/StudentsMonitor/Meeting/MeetingWithCourseTeacher";
import CounsellingRequestToMentor from "../Components/Teachers/Counselling/RequestMentor/ToMentor/CounsellingRequestToMentor";
import HistoryToMentor from "../Components/Teachers/Counselling/RequestMentor/ToMentor/HistoryToMentor";
import CounsellingRequestFromMentor from "../Components/Teachers/Counselling/RequestMentor/FromMentor/CounsellingRequestFromMentor";
import StudentRoute from "./StudentRoute";
import TeacherRoute from "./TeacherRoute";
import LoginRouter from "./LoginRouter";
import RegisterRoute from "./RegisterRoute";
import AnnounceForm from "../Components/ComComponents/Announcement/AnnounceForm";
import AnnouncementDetails from "../Components/ComComponents/Announcement/AnnouncementDetails";
import AnnouncementsList from "../Components/ComComponents/Announcement/AnnouncementsList";
import AnnouncementEdit from "../Components/ComComponents/Announcement/AnnouncementEdit";
import ResetPassRouter from "./ResetPassRouter";
import ThoughtShare from "../Components/ComComponents/ThoughtShare/ThoughtShare";
import PostThought from "../Components/ComComponents/ThoughtShare/PostThought";
import EditThought from "../Components/ComComponents/ThoughtShare/EditThought";
import RoleBasedRoute from "./RoleBasedRoute";
import MentorGroup from "../Components/Teachers/AdvisorAccess/MentorGroup/MentorGroup";
import CoursesGroup from "../Components/ComComponents/CoursesGroup/CoursesGroup";
import AllStudents from "../Components/Teachers/AllStudents/AllStudents";
import MentoringStudents from "../Components/Teachers/AdvisorAccess/MentoringStudents/MentoringStudents";
import AdvisorAccessWrapper from "../Components/Teachers/AdvisorAccess/AdvisorAccessWrapper";
import CourseTeacher from "../Components/Teachers/AdvisorAccess/CourseTeacher/CourseTeacher";
import ProctorOffice from "../Components/Teachers/AdvisorAccess/ProctorOffice/ProctorOffice";
import NextMeetings from "../Components/Teachers/AdvisorAccess/NextMeetings/NextMeetings";
import AIRecommendationsTable from "../Components/Teachers/AdvisorAccess/AIRecommendations/AIRecommendations";
import WithMentor from "../Components/Students/Meetings/WithMentor/WithMentor";
import MyNextMeeting from "../Components/Students/Meetings/MyNextMeeting/MyNextMeeting";
import RTCourseTeacher from "../Components/Teachers/RTCourseTeacher/RTCourseTeacher";
import CourseTeachersMeetings from "../Components/Teachers/CourseTeachersMeetings/CourseTeachersMeetings";
import RTCourseTeacherTable from "../Components/Teachers/RTCourseTeacher/RTCourseTeacherTable";
import ForgotPassword from "../Pages/ForgotPassword";
import ForgotPassRouter from "./ForgotPassRouter";
// import DemoForm from "../WorkNeeds/DemoForm";
// import SmartMentoringSystem from "../WorkNeeds/SmartMentoringSystem";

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
        element: <LoginRouter><Login /></LoginRouter>
      },
      {
        path: "register",
        element: <RegisterRoute><Register /></RegisterRoute>
      },
      {
        path: "forgot-password",
        element: <ForgotPassRouter><ForgotPassword /></ForgotPassRouter>
      },
      {
        path: "/reset-password/:resetId",
        element: <ResetPassRouter><ResetPassword /></ResetPassRouter>
      },
      {
        path: "dashboard",
        element: <PrivateRoute><RoleBasedRoute><Dashboard /></RoleBasedRoute></PrivateRoute>
      },
      {
        path: "userInfoForm",
        element: <PrivateRoute><MyProfileForm /></PrivateRoute>
      },
      {
        path: "userProfileEdit",
        element: <PrivateRoute><MyProfileEdit /></PrivateRoute>
      },
      {
        path: "open-discussion",
        element: <PrivateRoute><RoleBasedRoute><OpenDiscussion /></RoleBasedRoute></PrivateRoute>
      },
      {
        path: "thought-share",
        element: <PrivateRoute><RoleBasedRoute><ThoughtShare /></RoleBasedRoute></PrivateRoute>
      },
      {
        path: "thought-share/post-thought",
        element: <PrivateRoute><RoleBasedRoute><PostThought /></RoleBasedRoute></PrivateRoute>
      },
      {
        path: "thought-share/edit-thought/:id",
        element: <PrivateRoute><RoleBasedRoute><EditThought /></RoleBasedRoute></PrivateRoute>
      },
      {
        path: "courses-group",
        element: <PrivateRoute><RoleBasedRoute><CoursesGroup /></RoleBasedRoute></PrivateRoute>
      },

      // Student routes
      {
        path: "mentorGroup",
        element: <PrivateRoute><RoleBasedRoute><MentorGroup /></RoleBasedRoute></PrivateRoute>
      },
      {
        path: "counsellingReports",
        element: <PrivateRoute><StudentRoute><CounsellingReports /></StudentRoute></PrivateRoute>
      },
      {
        path: "with-mentor",
        element: <PrivateRoute><StudentRoute><WithMentor /></StudentRoute></PrivateRoute>
      },
      {
        path: "next",
        element: <PrivateRoute><StudentRoute><MyNextMeeting /></StudentRoute></PrivateRoute>
      },

      // Others Officials
      {
        path: "announcements-form",
        element: <PrivateRoute><TeacherRoute><AnnounceForm /></TeacherRoute></PrivateRoute>
      },
      {
        path: "dashboard/announcements-details/:id",
        element: <PrivateRoute><RoleBasedRoute><AnnouncementDetails /></RoleBasedRoute></PrivateRoute>
      },
      {
        path: "announcements-list",
        element: <PrivateRoute><TeacherRoute><AnnouncementsList /></TeacherRoute></PrivateRoute>
      },
      {
        path: "announcements-list/announcements/:id",
        element: <PrivateRoute><TeacherRoute><AnnouncementEdit /></TeacherRoute></PrivateRoute>
      },
      {
        path: "courseCounselling",
        element: <PrivateRoute><TeacherRoute><CourseCounselling /></TeacherRoute></PrivateRoute>
      },
      {
        path: "courseCounselling/counselingHistory",
        element: <PrivateRoute><TeacherRoute><CounselingHistory /></TeacherRoute></PrivateRoute>
      },
      {
        path: "courseCounselling/requestToMentor",
        element: <PrivateRoute><TeacherRoute><CounsellingRequestToMentor /></TeacherRoute></PrivateRoute>
      },
      {
        path: "courseCounselling/requestToMentor/historyToMentor",
        element: <PrivateRoute><TeacherRoute><HistoryToMentor /></TeacherRoute></PrivateRoute>
      },
      {
        path: "courseCounselling/requestFromMentor",
        element: <PrivateRoute><TeacherRoute><CounsellingRequestFromMentor /></TeacherRoute></PrivateRoute>
      },
      {
        path: "headAccess",
        element: <PrivateRoute><TeacherRoute><HeadAccess /></TeacherRoute></PrivateRoute>
      },
      {
        path: "associateHeadAccess",
        element: <PrivateRoute><TeacherRoute><AssociateHeadAccess /></TeacherRoute></PrivateRoute>
      },
      {
        path: "allStudents",
        element: <PrivateRoute><TeacherRoute><AllStudents /></TeacherRoute></PrivateRoute>
      },
      {
        path: "allStudents/student-monitoring/:studentId",
        element: <PrivateRoute><TeacherRoute><StudentMonitoring /></TeacherRoute></PrivateRoute>
      },
      {
        path: "advisorAccess",
        element: <PrivateRoute><TeacherRoute><AdvisorAccessWrapper /></TeacherRoute></PrivateRoute>,
        children: [
          {
            path: "",
            element: <MentoringStudents />
          },
          {
            path: "course-teacher",
            element: <CourseTeacher />
          },
          {
            path: "proctor-office",
            element: <ProctorOffice />
          },
          {
            path: "next-meetings",
            element: <NextMeetings />
          },
          {
            path: "ai-recommendations",
            element: <AIRecommendationsTable />
          },
        ]
      },
      {
        path: "advisorAccess/my-mentoring-group",
        element: <PrivateRoute><RoleBasedRoute><MentorGroup /></RoleBasedRoute></PrivateRoute>
      },
      {
        path: "advisorAccess/student-monitoring/:studentId",
        element: <PrivateRoute><TeacherRoute><StudentMonitoring /></TeacherRoute></PrivateRoute>
      },
      {
        path: "advisorAccess/student-monitoring/meeting-guardian/:studentId",
        element: <PrivateRoute><TeacherRoute><MeetingWithGuardian /></TeacherRoute></PrivateRoute>
      },
      {
        path: "advisorAccess/student-monitoring/meeting-student/:studentId",
        element: <PrivateRoute><TeacherRoute><MeetingWithStudent /></TeacherRoute></PrivateRoute>
      },
      {
        path: "advisorAccess/student-monitoring/meeting-course-teacher/:studentId",
        element: <PrivateRoute><TeacherRoute><MeetingWithCourseTeacher /></TeacherRoute></PrivateRoute>
      },
      {
        path: "course-teacher",
        children: [
          {
            path: "request-to-mentor",
            element: <PrivateRoute><TeacherRoute><RTCourseTeacher /></TeacherRoute></PrivateRoute>
          },
          {
            path: "request-to-mentor/all-requests-list",
            element: <PrivateRoute><TeacherRoute><RTCourseTeacherTable /></TeacherRoute></PrivateRoute>
          },
        ]
      },
      {
        path: "meetings-with-course-teachers",
        element: <PrivateRoute><TeacherRoute><CourseTeachersMeetings /></TeacherRoute></PrivateRoute>
      },
      // {
      //   path: "demo",
      //   element: <PrivateRoute><DemoForm /></PrivateRoute>
      // },
      // {
      //   path: "sms",
      //   element: <SmartMentoringSystem></SmartMentoringSystem>
      // }
    ],
  },
  {
    path: "*",
    element: <ErrorPage />
  }
]);

export default router;
