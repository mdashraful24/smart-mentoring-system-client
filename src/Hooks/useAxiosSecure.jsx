import axios from "axios";

const axiosInstance = axios.create({
    baseURL: import.meta.env.VITE_API_URL,
    withCredentials: true
});

// Token synchronization and validation
const validateTokens = () => {
    const sessionToken = sessionStorage.getItem("token"); // Changed from localStorage
    const cookieToken = document.cookie.includes('token=');

    // If tokens exist in both places but don't match
    if (sessionToken && cookieToken) {
        const cookieValue = document.cookie
            .split('; ')
            .find(row => row.startsWith('token='))
            ?.split('=')[1];

        if (sessionToken !== cookieValue) {
            console.warn("Token mismatch between sessionStorage and cookie");
            sessionStorage.removeItem("token"); // Changed from localStorage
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
            sessionStorage.removeItem("token"); // Changed from localStorage
            window.location.href = "/login";
            return Promise.reject(new Error("Token validation failed"));
        }

        const token = sessionStorage.getItem("token"); // Changed from localStorage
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
        // Don't redirect for login requests
        const isLoginRequest = error.config?.url?.includes('/login');

        if (!isLoginRequest && (error.response?.status === 401 || error.response?.data?.shouldLogout)) {
            sessionStorage.removeItem("token"); // Changed from localStorage
            window.location.href = "/login";
        }

        // Always reject the error so it can be handled by the component
        return Promise.reject(error);
    }
);

const useAxiosSecure = () => {
    return axiosInstance;
};

export default useAxiosSecure;




// Final (After submit login then reload page when error occur)
// import axios from "axios";

// const axiosInstance = axios.create({
//     baseURL: import.meta.env.VITE_API_URL,
//     withCredentials: true
// });

// // Token synchronization and validation
// const validateTokens = () => {
//     const sessionToken = sessionStorage.getItem("token"); // Changed from localStorage
//     const cookieToken = document.cookie.includes('token=');

//     // If tokens exist in both places but don't match
//     if (sessionToken && cookieToken) {
//         const cookieValue = document.cookie
//             .split('; ')
//             .find(row => row.startsWith('token='))
//             ?.split('=')[1];

//         if (sessionToken !== cookieValue) {
//             console.warn("Token mismatch between sessionStorage and cookie");
//             sessionStorage.removeItem("token"); // Changed from localStorage
//             return false;
//         }
//     }
//     return true;
// };

// // Request interceptor
// axiosInstance.interceptors.request.use(
//     (config) => {
//         // Skip token validation for auth routes
//         if (['/register', '/login'].some(path => config.url.includes(path))) {
//             return config;
//         }

//         if (!validateTokens()) {
//             sessionStorage.removeItem("token"); // Changed from localStorage
//             window.location.href = "/login";
//             return Promise.reject(new Error("Token validation failed"));
//         }

//         const token = sessionStorage.getItem("token"); // Changed from localStorage
//         if (token) {
//             config.headers.Authorization = `Bearer ${token}`;
//         }
//         return config;
//     },
//     (error) => {
//         return Promise.reject(error);
//     }
// );

// // Response interceptor to handle logout
// axiosInstance.interceptors.response.use(
//     (response) => response,
//     (error) => {
//         if (error.response?.status === 401 || error.response?.data?.shouldLogout) {
//             sessionStorage.removeItem("token"); // Changed from localStorage
//             window.location.href = "/login";
//         }
//         return Promise.reject(error);
//     }
// );

// const useAxiosSecure = () => {
//     return axiosInstance;
// };

// export default useAxiosSecure;




// [🚨Don't Remove] Auth Provider (Local Storage Cookies + Cookies Token)
// import axios from "axios";

// const axiosInstance = axios.create({
//     baseURL: import.meta.env.VITE_API_URL,
//     withCredentials: true
// });

// // Token synchronization and validation
// const validateTokens = () => {
//     const localStorageToken = localStorage.getItem("token");
//     const cookieToken = document.cookie.includes('token=');

//     // If tokens exist in both places but don't match
//     if (localStorageToken && cookieToken) {
//         const cookieValue = document.cookie
//             .split('; ')
//             .find(row => row.startsWith('token='))
//             ?.split('=')[1];

//         if (localStorageToken !== cookieValue) {
//             console.warn("Token mismatch between localStorage and cookie");
//             localStorage.removeItem("token");
//             return false;
//         }
//     }
//     return true;
// };

// // Request interceptor
// axiosInstance.interceptors.request.use(
//     (config) => {
//         // Skip token validation for auth routes
//         if (['/register', '/login'].some(path => config.url.includes(path))) {
//             return config;
//         }

//         if (!validateTokens()) {
//             localStorage.removeItem("token");
//             window.location.href = "/login";
//             return Promise.reject(new Error("Token validation failed"));
//         }

//         const token = localStorage.getItem("token");
//         if (token) {
//             config.headers.Authorization = `Bearer ${token}`;
//         }
//         return config;
//     },
//     (error) => {
//         return Promise.reject(error);
//     }
// );

// // Response interceptor to handle logout
// axiosInstance.interceptors.response.use(
//     (response) => response,
//     (error) => {
//         if (error.response?.status === 401 || error.response?.data?.shouldLogout) {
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





// import axios from "axios";

// const axiosInstance = axios.create({
//     baseURL: import.meta.env.VITE_API_URL,
//     withCredentials: true // This is crucial for cookies
// });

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