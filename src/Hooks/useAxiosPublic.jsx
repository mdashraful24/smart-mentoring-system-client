import axios from "axios";

const axiosInstance = axios.create({
  baseURL: "https://smart-mentoring-system-server.vercel.app",
});

const useAxiosPublic = () => {
  return axiosInstance;
};

export default useAxiosPublic;
