// useAxiosSecure.js
import axios from "axios";

const axiosInstance = axios.create({
    baseURL: "http://localhost:3000",
    withCredentials: true // This enables sending cookies
});

// Add request interceptor
// Add this to your axios interceptor
axiosInstance.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem("token");
        console.log("Interceptor token check:", token, "for URL:", config.url);

        // Skip adding Authorization header for register/login requests
        if (token && !config.url.includes("/register") && !config.url.includes("/login")) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

const useAxiosSecure = () => {
    return axiosInstance;
};

export default useAxiosSecure;