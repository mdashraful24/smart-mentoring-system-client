import React from "react";
import axios from "axios";
import { useQuery } from "@tanstack/react-query";

const Dashboard = () => {
  // Fetch users data using TanStack Query
  const {
    data: users,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["users"],
    queryFn: async () => {
      const response = await axios.get(
        "https://smart-mentoring-system-server.vercel.app/users"
      );
      return response.data;
    },
  });

  // Loading state
  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  // Error state
  if (isError) {
    return (
      <div className="p-8 text-red-500">
        <p>Error: {error.message}</p>
      </div>
    );
  }

  return (
    <div className="p-8 bg-gray-100 min-h-screen">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-800 mb-8">
          User Dashboard
        </h1>
        <div className="bg-white shadow-md rounded-lg overflow-hidden">
          <table className="min-w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="py-4 px-6 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">
                  ID
                </th>
                <th className="py-4 px-6 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">
                  Image
                </th>
                <th className="py-4 px-6 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">
                  Name
                </th>

                <th className="py-4 px-6 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">
                  User ID
                </th>
                <th className="py-4 px-6 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">
                  Email
                </th>
                <th className="py-4 px-6 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">
                  Phone Number
                </th>
                <th className="py-4 px-6 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">
                  Role
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {users?.map((user) => (
                <tr
                  key={user.id}
                  className="hover:bg-gray-50 transition-colors"
                >
                  <td className="py-4 px-6 text-sm text-gray-900">{user.id}</td>
                  <td className="py-4 px-6">
                    <img
                      className="w-10 h-10 rounded-full object-cover"
                      src={user.image_url || "https://via.placeholder.com/150"}
                      alt="User"
                      onError={(e) => {
                        e.target.src = "https://via.placeholder.com/150"; // Fallback image
                      }}
                    />
                  </td>
                  <td className="py-4 px-6 text-sm text-gray-900">{`${user.first_name}  ${user.last_name}`}</td>
                  <td className="py-4 px-6 text-sm text-gray-900">
                    {user.user_id}
                  </td>
                  <td className="py-4 px-6 text-sm text-gray-900">
                    {user.email}
                  </td>
                  <td className="py-4 px-6 text-sm text-gray-900">
                    {user.phone_number}
                  </td>
                  <td className="py-4 px-6 text-sm text-gray-900">
                    <span
                      className={`px-2 py-1 text-xs font-semibold rounded-full ${
                        user.role === "admin"
                          ? "bg-blue-100 text-blue-800"
                          : "bg-green-100 text-green-800"
                      }`}
                    >
                      {user.role}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
