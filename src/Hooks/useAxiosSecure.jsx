import axios from "axios";

const axiosInstance = axios.create({
    baseURL: "https://smart-mentoring-system-server-sigma.vercel.app",
    withCredentials: true
});

// https://smart-mentoring-system-server-sigma.vercel.app
// https://smart-mentoring-system-server-sigma.vercel.app
// https://smart-mentoring-system-server-seven.vercel.app

// Token synchronization and validation
const validateTokens = () => {
    const localStorageToken = localStorage.getItem("token");
    const cookieToken = document.cookie.includes('token=');

    // If tokens exist in both places but don't match
    if (localStorageToken && cookieToken) {
        const cookieValue = document.cookie
            .split('; ')
            .find(row => row.startsWith('token='))
            ?.split('=')[1];

        if (localStorageToken !== cookieValue) {
            console.warn("Token mismatch between localStorage and cookie");
            localStorage.removeItem("token");
            return false;
        }
    }
    return true;
};

// Request interceptor
axiosInstance.interceptors.request.use(
    (config) => {
        // Skip token validation for auth routes
        if (['/register', '/login'].some(path => config.url.includes(path))) {
            return config;
        }

        if (!validateTokens()) {
            localStorage.removeItem("token");
            window.location.href = "/login";
            return Promise.reject(new Error("Token validation failed"));
        }

        const token = localStorage.getItem("token");
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Response interceptor to handle logout
axiosInstance.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401 || error.response?.data?.shouldLogout) {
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





// import axios from "axios";

// const axiosInstance = axios.create({
//     baseURL: "https://smart-mentoring-system-server-sigma.vercel.app",
//     withCredentials: true // This is crucial for cookies
// });

// // https://smart-mentoring-system-server-sigma.vercel.app,
// // https://smart-mentoring-system-server-sigma.vercel.app

// axiosInstance.interceptors.request.use(
//     (config) => {
//         const token = localStorage.getItem("token");
//         // Skip adding Authorization header for register/login requests
//         if (token && !['/register', '/login'].some(path => config.url.includes(path))) {
//             config.headers.Authorization = `Bearer ${token}`;
//         }
//         return config;
//     },
//     (error) => {
//         return Promise.reject(error);
//     }
// );

// axiosInstance.interceptors.response.use(
//     (response) => response,
//     (error) => {
//         if (error.response?.status === 401) {
//             localStorage.removeItem("token");
//             window.location.href = "/login";
//         }
//         return Promise.reject(error);
//     }
// );

// const useAxiosSecure = () => {
//     return axiosInstance;
// };

// export default useAxiosSecure;