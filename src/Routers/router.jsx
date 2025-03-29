import { createBrowserRouter } from "react-router-dom";
import MainLayout from "../Layouts/MainLayout";
import Login from "../Pages/Login";
import Register from "../Pages/Register";
import Dashboard from "../Pages/Dashboard";
import PrivateRoute from "./PrivateRoute";
import StudentsForm from "../Dashboard/Students/StudentsForm";
import StudentsProfile from "../Dashboard/Students/StudentsProfile";

const router = createBrowserRouter([
  {
    path: "/",
    element: <MainLayout></MainLayout>,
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
      }
    ],
  },
]);

export default router;