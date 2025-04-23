import { createBrowserRouter } from "react-router-dom";
import MainLayout from "../Layouts/MainLayout";
import Login from "../Pages/Login";
import Register from "../Pages/Register";
import Dashboard from "../Pages/Dashboard";
import PrivateRoute from "./PrivateRoute";
import StudentsForm from "../Dashboard/Students/StudentsForm";
import StudentsProfile from "../Dashboard/Students/StudentsProfile";
import StudentsProfileEdit from "../Dashboard/Students/StudentsProfileEdit";
import AuthProvider from "../Providers/AuthProviders";

const router = createBrowserRouter([
  {
    path: "/",
    element: <AuthProvider>
      <MainLayout></MainLayout>
    </AuthProvider>,
    children: [
      {
        path: "/",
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

      // Student Panel
      {
        path:"studentForm",
        element: <StudentsForm></StudentsForm>
      },
      {
        path: "studentsProfile",
        element: <StudentsProfile></StudentsProfile>
      },
      {
        path: "studentProfileEdit",
        element: <StudentsProfileEdit></StudentsProfileEdit>
      }
    ],
  },
]);

export default router;