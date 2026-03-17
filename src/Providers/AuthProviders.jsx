import { createContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import useAxiosSecure from "../Hooks/useAxiosSecure";

export const AuthContext = createContext(null);

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const axiosSecure = useAxiosSecure();

  // Token verification
  const verifyToken = async () => {
    const token = sessionStorage.getItem("token"); // Changed from localStorage
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      const res = await axiosSecure.get("/profile");
      setUser(res.data.user);
    } catch (error) {
      sessionStorage.removeItem("token"); // Changed from localStorage
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  // Update useEffect
  useEffect(() => {
    verifyToken();
  }, [axiosSecure]);

  const register = async (formData) => {
    try {
      const res = await axiosSecure.post("/register", formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      return {
        success: true,
        message: "Registration successful. Please login."
      };
    } catch (error) {
      console.error("Registration error:", error);

      let errorMessage = "Registration failed";
      if (error.response?.data?.error) {
        errorMessage = error.response.data.error;
      } else if (error.code === 'ERR_NETWORK') {
        errorMessage = "Network error. Please check your connection.";
      }

      return {
        success: false,
        error: errorMessage
      };
    }
  };

  const login = async (employeeId, email, password) => {
    try {
      const res = await axiosSecure.post("/login", { employeeId, email, password });

      if (res.data.token) {
        sessionStorage.setItem("token", res.data.token); // Changed from localStorage
        setUser(res.data.user);
        await verifyToken();
        return { success: true, user: res.data.user };
      }
      return { success: false, error: res.data.error || "No token received" };
    } catch (error) {
      // console.error("Login error:", error);
      console.error("Invalid credentials");
      return {
        success: false,
        error: error.response?.data?.error || "Login failed"
      };
    }
  };

  const logout = async () => {
    try {
      await axiosSecure.post("/logout");
      sessionStorage.removeItem("token"); // Changed from localStorage
      setUser(null);

      delete axiosSecure.defaults.headers.common['Authorization'];

      return { success: true };
    } catch (error) {
      console.error("Logout error:", error);
      sessionStorage.removeItem("token"); // Changed from localStorage
      setUser(null);

      return {
        success: false,
        error: error.response?.data?.error || "Logout failed"
      };
    }
  };

  // All values
  const value = {
    user,
    loading,
    register,
    login,
    logout,
    setUser
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthProvider;





// [🚨Don't Remove] Auth Provider (Local Storage Cookies + Cookies Token)
// import { createContext, useEffect, useState } from "react";
// import { useNavigate } from "react-router-dom";
// import useAxiosSecure from "../Hooks/useAxiosSecure";

// export const AuthContext = createContext(null);

// const AuthProvider = ({ children }) => {
//   const [user, setUser] = useState(null);
//   const [loading, setLoading] = useState(true);
//   const navigate = useNavigate();
//   const axiosSecure = useAxiosSecure();


//   // Check auth state if user is logged in on initial load
//   // useEffect(() => {
//   //   const checkAuth = async () => {
//   //     const token = localStorage.getItem("token");
//   //     if (!token) {
//   //       setLoading(false);
//   //       return;
//   //     }

//   //     try {
//   //       setLoading(true);
//   //       const res = await axiosSecure.get("/profile");
//   //       setUser(res.data.user);
//   //     } catch (error) {
//   //       localStorage.removeItem("token");
//   //       setUser(null);
//   //     } finally {
//   //       setLoading(false);
//   //     }
//   //   };

//   //   checkAuth();
//   // }, [axiosSecure]);


//   // Token verification
//   const verifyToken = async () => {
//     const token = localStorage.getItem("token");
//     if (!token) {
//       setLoading(false);
//       return;
//     }

//     try {
//       const res = await axiosSecure.get("/profile");
//       setUser(res.data.user);
//     } catch (error) {
//       localStorage.removeItem("token");
//       setUser(null);
//     } finally {
//       setLoading(false);
//     }
//   };


//   // Update useEffect
//   useEffect(() => {
//     verifyToken();
//   }, [axiosSecure]);


//   // Update the register function in your AuthContext
//   const register = async (formData) => {
//     try {
//       const res = await axiosSecure.post("/register", formData, {
//         headers: {
//           'Content-Type': 'multipart/form-data'
//         }
//       });

//       return {
//         success: true,
//         message: "Registration successful. Please login."
//       };
//     } catch (error) {
//       console.error("Registration error:", error);

//       // Handle specific error cases
//       let errorMessage = "Registration failed";
//       if (error.response?.data?.error) {
//         errorMessage = error.response.data.error;
//       } else if (error.code === 'ERR_NETWORK') {
//         errorMessage = "Network error. Please check your connection.";
//       }

//       return {
//         success: false,
//         error: errorMessage
//       };
//     }
//   };


//   // Login user
//   // const login = async (email, password) => {
//   //   try {
//   //     const res = await axiosSecure.post("/login", { email, password });

//   //     // Check if token exists in response
//   //     if (res.data.token) {
//   //       localStorage.setItem("token", res.data.token);
//   //       console.log("Token saved to localStorage:", res.data.token);
//   //     }

//   //     setUser(res.data.user);
//   //     return { success: true };
//   //   } catch (error) {
//   //     console.error("Login error:", error);
//   //     return {
//   //       success: false,
//   //       error: error.response?.data?.error || "Login failed"
//   //     };
//   //   }
//   // };
//   const login = async (employeeId, email, password) => {
//     try {
//       const res = await axiosSecure.post("/login", { employeeId, email, password });

//       if (res.data.token) {
//         localStorage.setItem("token", res.data.token);
//         setUser(res.data.user);
//         await verifyToken();
//         return { success: true, user: res.data.user };
//       }
//       return { success: false, error: res.data.error || "No token received" };
//     } catch (error) {
//       console.error("Login error:", error);
//       return {
//         success: false,
//         error: error.response?.data?.error || "Login failed"
//       };
//     }
//   };


//   // In your logout function
//   const logout = async () => {
//     try {
//       await axiosSecure.post("/logout");
//       // Clear all authentication data
//       localStorage.removeItem("token");
//       setUser(null);

//       // Optional: Clear axios headers
//       delete axiosSecure.defaults.headers.common['Authorization'];

//       return { success: true };
//     } catch (error) {
//       console.error("Logout error:", error);
//       // Even if API fails, clear local state
//       localStorage.removeItem("token");
//       setUser(null);
//       return {
//         success: false,
//         error: error.response?.data?.error || "Logout failed"
//       };
//     }
//   };


//   // All values
//   const value = {
//     user,
//     loading,
//     register,
//     login,
//     logout,
//     setUser
//   };

//   return (
//     <AuthContext.Provider value={value}>
//       {children}
//     </AuthContext.Provider>
//   );
// };

// export default AuthProvider;