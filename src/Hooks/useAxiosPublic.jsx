import axios from "axios";
import React from "react";

const axiosInstance = axios.create({
  baseURL: "https://smart-mentoring-system-server.vercel.app",
});

const useAxiosPublic = () => {
  return axiosInstance;
};

export default useAxiosPublic;
