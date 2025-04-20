import React, { createContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import useAxiosSecure from "../Hooks/useAxiosSecure";

export const AuthContext = createContext(null);

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const axiosSecure = useAxiosSecure();

  // Check if user is logged in on initial load
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      axiosSecure.get("/profile")
        .then(res => {
          setUser(res.data.user);
        })
        .catch(() => {
          localStorage.removeItem("token");
        })
        .finally(() => {
          setLoading(false);
        });
    } else {
      setLoading(false);
    }
  }, [axiosSecure]);

  // Register user
  const register = async (userData) => {
    try {
      const res = await axiosSecure.post("/register", userData);
      localStorage.setItem("token", res.data.token);
      setUser(res.data.user);
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.error || "Registration failed"
      };
    }
  };

  // Login user
  const login = async (email, password) => {
    try {
      const res = await axiosSecure.post("/login", { email, password });

      // Check if token exists in response
      if (res.data.token) {
        localStorage.setItem("token", res.data.token);
        console.log("Token saved to localStorage:", res.data.token);
      }

      setUser(res.data.user);
      return { success: true };
    } catch (error) {
      console.error("Login error:", error);
      return {
        success: false,
        error: error.response?.data?.error || "Login failed"
      };
    }
  };

  // In your logout function
  const logout = async () => {
    try {
      await axiosSecure.post("/logout"); // Add this endpoint in backend
      localStorage.removeItem("token");
      setUser(null);
      navigate("/login");
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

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