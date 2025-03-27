import React from "react";
import axios from "axios";
import { useQuery } from "@tanstack/react-query";
import { FaUser } from "react-icons/fa";

const Dashboard = () => {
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

  // Role color mapping
  const roleColors = {
    admin: {
      bg: "bg-purple-100",
      text: "text-purple-800",
    },
    teacher: {
      bg: "bg-blue-100",
      text: "text-blue-800",
    },
    student: {
      bg: "bg-green-100",
      text: "text-green-800",
    },
    default: {
      bg: "bg-gray-100",
      text: "text-gray-800",
    }
  };

  const getRoleStyles = (role) => {
    return roleColors[role?.toLowerCase()] || roleColors.default;
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-700"></div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="p-8 text-red-500">
        <p>Error: {error.message}</p>
      </div>
    );
  }

  return (
    <div className="p-5 bg-gray-50 min-h-screen">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-2xl md:text-3xl font-bold mb-6 md:mb-8 text-gray-800">
          User Dashboard
        </h1>

        {/* Mobile View - Stacked Cards */}
        <div className="space-y-4 md:hidden">
          {users?.map((user) => {
            const { bg, text } = getRoleStyles(user.role);
            return (
              <div key={user.id} className="bg-white p-4 rounded-lg shadow-md border border-gray-200">
                <div className="flex items-center space-x-4 mb-3">
                  {user.image_url ? (
                    <img
                      className="w-12 h-12 rounded-full object-cover border-2 border-white shadow-sm"
                      src={user.image_url}
                      alt={`${user.first_name} ${user.last_name}`}
                      onError={(e) => {
                        e.target.src = "https://via.placeholder.com/150";
                      }}
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-gray-200 flex items-center justify-center">
                      <FaUser className="text-gray-500" />
                    </div>
                  )}
                  <div>
                    <h3 className="font-medium text-gray-900">{`${user.first_name} ${user.last_name}`}</h3>
                    <span className={`text-xs px-2 py-1 ${bg} ${text} rounded-full`}>
                      {user.role}
                    </span>
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-gray-500 text-xs">No</p>
                      <p className="text-gray-900">{user.id}</p>
                    </div>
                    <div>
                      <p className="text-gray-500 text-xs">User ID</p>
                      <p className="text-gray-900">{user.user_id}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 text-sm">
                    <div>
                      <p className="text-gray-500 text-xs">Phone</p>
                      <p className="text-gray-900">{user.phone_number}</p>
                    </div>
                    <div>
                      <p className="text-gray-500 text-xs">Email</p>
                      <p className="text-gray-900 truncate">{user.email}</p>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop View - Table */}
        <div className="hidden md:block bg-white shadow-lg rounded-lg overflow-hidden border border-gray-200">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-teal-600">
                <tr>
                  <th className="py-3 px-4 md:px-6 text-left text-xs md:text-sm font-medium text-white uppercase tracking-wider">
                    No
                  </th>
                  <th className="py-3 px-4 md:px-6 text-left text-xs md:text-sm font-medium text-white uppercase tracking-wider">
                    Image
                  </th>
                  <th className="py-3 px-4 md:px-6 text-left text-xs md:text-sm font-medium text-white uppercase tracking-wider">
                    Name
                  </th>
                  <th className="py-3 px-4 md:px-6 text-left text-xs md:text-sm font-medium text-white uppercase tracking-wider">
                    User ID
                  </th>
                  <th className="py-3 px-4 md:px-6 text-left text-xs md:text-sm font-medium text-white uppercase tracking-wider">
                    Email
                  </th>
                  <th className="py-3 px-4 md:px-6 text-left text-xs md:text-sm font-medium text-white uppercase tracking-wider">
                    Phone
                  </th>
                  <th className="py-3 px-4 md:px-6 text-left text-xs md:text-sm font-medium text-white uppercase tracking-wider">
                    Role
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {users?.map((user, index) => {
                  const { bg, text } = getRoleStyles(user.role);
                  return (
                    <tr
                      key={user.id}
                      className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}
                    >
                      <td className="py-4 px-4 md:px-6 text-sm text-gray-700 whitespace-nowrap">
                        {index + 1}
                      </td>
                      <td className="py-4 px-4 md:px-6">
                        {user.image_url ? (
                          <img
                            className="w-10 h-10 rounded-full object-cover border-2 border-white shadow-sm"
                            src={user.image_url}
                            alt={`${user.first_name} ${user.last_name}`}
                            onError={(e) => {
                              e.target.src = "https://via.placeholder.com/150";
                            }}
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center">
                            <FaUser className="text-gray-500" />
                          </div>
                        )}
                      </td>
                      <td className="py-4 px-4 md:px-6 text-sm font-medium text-gray-900 whitespace-nowrap">
                        {`${user.first_name} ${user.last_name}`}
                      </td>
                      <td className="py-4 px-4 md:px-6 text-sm text-gray-700 whitespace-nowrap">
                        {user.user_id}
                      </td>
                      <td className="py-4 px-4 md:px-6 text-sm text-gray-700">
                        <div className="truncate max-w-xs">{user.email}</div>
                      </td>
                      <td className="py-4 px-4 md:px-6 text-sm text-gray-700 whitespace-nowrap">
                        {user.phone_number}
                      </td>
                      <td className="py-4 px-4 md:px-6 text-sm whitespace-nowrap">
                        <span
                          className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${bg} ${text} capitalize`}
                        >
                          {user.role}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;