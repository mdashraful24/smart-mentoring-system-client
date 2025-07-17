import axios from "axios";

const axiosInstance = axios.create({
    baseURL: "https://smart-mentoring-system-server-seven.vercel.app",
    withCredentials: true // This is crucial for cookies
});

// https://smart-mentoring-system-server-seven.vercel.app,
// https://smart-mentoring-system-server-seven.vercel.app

axiosInstance.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem("token");
        // Skip adding Authorization header for register/login requests
        if (token && !['/register', '/login'].some(path => config.url.includes(path))) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

axiosInstance.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem("token");
            window.location.href = "/login";
        }
        return Promise.reject(error);
    }
);

const useAxiosSecure = () => {
    return axiosInstance;
};

export default useAxiosSecure;