import React from "react";
import axios from "axios";
import { useQuery } from "@tanstack/react-query";
import { FaUser, FaChalkboardTeacher, FaUserGraduate, FaUserShield, FaChartLine, FaCalendarAlt, FaPhoneAlt } from "react-icons/fa";
import { MdEmail } from "react-icons/md";
import Marquee from "react-fast-marquee";

const Dashboard = () => {
  const { data: users, isLoading, isError, error } = useQuery({
    queryKey: ["users"],
    queryFn: async () => {
      const response = await axios.get("http://localhost:3000/users");
      return response.data;
    },
  });

  // Role color mapping
  const roleColors = {
    admin: { bg: "bg-purple-100", text: "text-purple-800", icon: <FaUserShield className="text-purple-500" /> },
    teacher: { bg: "bg-blue-100", text: "text-blue-800", icon: <FaChalkboardTeacher className="text-blue-500" /> },
    student: { bg: "bg-green-100", text: "text-green-800", icon: <FaUserGraduate className="text-green-500" /> },
    default: { bg: "bg-gray-100", text: "text-gray-800", icon: <FaUser className="text-gray-500" /> }
  };

  const getRoleStyles = (role) => {
    return roleColors[role?.toLowerCase()] || roleColors.default;
  };

  // Calculate statistics
  const stats = React.useMemo(() => {
    if (!users) return null;

    const now = new Date();
    const today = new Date(now.setHours(0, 0, 0, 0));
    const thisWeek = new Date(today);
    thisWeek.setDate(today.getDate() - today.getDay()); // Start of current week

    const recentActivities = users
      .filter(user => new Date(user.created_at) >= today)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    return {
      totalUsers: users.length,
      totalStudents: users.filter(u => u.role.toLowerCase() === 'student').length,
      totalTeachers: users.filter(u => u.role.toLowerCase() === 'teacher').length,
      totalAdmins: users.filter(u => u.role.toLowerCase() === 'admin').length,
      activeUsers: users.filter(u => u.status === 'active').length,
      todayRegistrations: users.filter(u => new Date(u.created_at) >= today).length,
      weekRegistrations: users.filter(u => new Date(u.created_at) >= thisWeek).length,
      recentActivities,
    };
  }, [users]);

  // Format date relative to now
  const formatRelativeTime = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now - date) / 1000);

    if (diffInSeconds < 60) return `${diffInSeconds} seconds ago`;
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} minutes ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`;
    return `${Math.floor(diffInSeconds / 86400)} days ago`;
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
    <div className="mt-16">
      {/* Marquee Announcement Bar */}
      <div className="font-bold text-teal-800 mb-10 bg-teal-100 py-3">
        <Marquee speed={100} gradient={false} pauseOnHover>
          Welcome to Smart Management System
          {/* <div className="flex items-center space-x-8 px-4">
            <span className="flex items-center">
              <FaUserGraduate className="mr-2" /> Total Students: {stats?.totalStudents || 0}
            </span>
            <span className="flex items-center">
              <FaChalkboardTeacher className="mr-2" /> Total Teachers: {stats?.totalTeachers || 0}
            </span>
            <span className="flex items-center">
              <FaUserShield className="mr-2" /> Total Admins: {stats?.totalAdmins || 0}
            </span>
            <span className="flex items-center">
              <FaCalendarAlt className="mr-2" /> New Today: {stats?.todayRegistrations || 0}
            </span>
            <span className="flex items-center">
              <FaChartLine className="mr-2" /> New This Week: {stats?.weekRegistrations || 0}
            </span>
          </div> */}
        </Marquee>
      </div>

      <div className="w-full mx-auto space-y-6 px-4">
        {/* Dashboard Header */}
        {/* <div className="flex flex-col md:flex-row justify-between items-start md:items-center">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-800">Dashboard Overview</h1>
            <p className="text-gray-600">Welcome to your management dashboard</p>
          </div>
          <div className="mt-4 md:mt-0">
            <div className="relative">
              <input
                type="text"
                placeholder="Search users..."
                className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
              />
              <svg
                className="absolute left-3 top-2.5 h-5 w-5 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            </div>
          </div>
        </div> */}

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Total Users Card */}
          <div className="bg-white rounded-lg shadow p-6 border-l-4 border-teal-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Total Users</p>
                <p className="text-2xl font-semibold text-gray-800">{stats?.totalUsers || 0}</p>
              </div>
              <div className="p-3 rounded-full bg-teal-100 text-teal-500">
                <FaUser className="text-xl" />
              </div>
            </div>
            <div className="mt-4">
              <div className="flex items-center text-sm text-green-600">
                <FaChartLine className="mr-1" />
                <span>10% increase from last month</span>
              </div>
            </div>
          </div>

          {/* Students Card */}
          <div className="bg-white rounded-lg shadow p-6 border-l-4 border-green-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Students</p>
                <p className="text-2xl font-semibold text-gray-800">{stats?.totalStudents || 0}</p>
              </div>
              <div className="p-3 rounded-full bg-green-100 text-green-500">
                <FaUserGraduate className="text-xl" />
              </div>
            </div>
            <div className="mt-4">
              <div className="flex items-center text-sm text-blue-600">
                <FaCalendarAlt className="mr-1" />
                <span>{stats?.todayRegistrations || 0} new today</span>
              </div>
            </div>
          </div>

          {/* Teachers Card */}
          <div className="bg-white rounded-lg shadow p-6 border-l-4 border-blue-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Teachers</p>
                <p className="text-2xl font-semibold text-gray-800">{stats?.totalTeachers || 0}</p>
              </div>
              <div className="p-3 rounded-full bg-blue-100 text-blue-500">
                <FaChalkboardTeacher className="text-xl" />
              </div>
            </div>
            <div className="mt-4">
              <div className="flex items-center text-sm text-purple-600">
                <FaChartLine className="mr-1" />
                <span>{stats?.weekRegistrations || 0} new this week</span>
              </div>
            </div>
          </div>

          {/* Active Users Card */}
          <div className="bg-white rounded-lg shadow p-6 border-l-4 border-purple-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Active Users</p>
                <p className="text-2xl font-semibold text-gray-800">{stats?.activeUsers || 0}</p>
              </div>
              <div className="p-3 rounded-full bg-purple-100 text-purple-500">
                <FaUserShield className="text-xl" />
              </div>
            </div>
            <div className="mt-4">
              <div className="flex items-center text-sm text-green-600">
                <FaChartLine className="mr-1" />
                <span>15% increase from last week</span>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Users Section */}
        <div className="bg-white shadow-lg rounded-lg overflow-hidden">
          <div className="p-6 border-b border-gray-200">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-semibold text-gray-800">Recent Users</h2>
              <button className="text-sm text-teal-600 hover:text-teal-800 font-medium">
                View All
              </button>
            </div>
          </div>

          {/* Mobile View - Stacked Cards */}
          <div className="space-y-4 p-4 md:hidden">
            {users?.slice(0, 5).map((user) => {
              const { bg, text, icon } = getRoleStyles(user.role);
              return (
                <div key={user.id} className="bg-white p-4 rounded-lg shadow-sm border border-gray-100">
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
                        {icon}
                      </div>
                    )}
                    <div>
                      <h3 className="font-medium text-gray-900">{`${user.first_name} ${user.last_name}`}</h3>
                      <span className={`text-xs px-2 py-1 ${bg} ${text} rounded-full capitalize`}>
                        {user.role}
                      </span>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <div className="flex items-center text-sm text-gray-600">
                      <MdEmail className="mr-2" />
                      <span className="truncate">{user.email}</span>
                    </div>
                    <div className="flex items-center text-sm text-gray-600">
                      <FaPhoneAlt className="mr-2" />
                      <span>{user.phone_number}</span>
                    </div>
                    <div className="text-xs text-gray-400">
                      Joined {formatRelativeTime(user.created_at)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop View - Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    User
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Contact
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    ID
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Role
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Joined
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {stats?.recentActivities?.slice(0, 7).map((user) => {
                  const { bg, text, icon } = getRoleStyles(user.role);
                  return (
                    <tr key={user.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="flex-shrink-0 h-10 w-10">
                            {user.image_url ? (
                              <img
                                className="h-10 w-10 rounded-full object-cover"
                                src={user.image_url}
                                alt={`${user.first_name} ${user.last_name}`}
                                onError={(e) => {
                                  e.target.src = "https://via.placeholder.com/150";
                                }}
                              />
                            ) : (
                              <div className="h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center">
                                {icon}
                              </div>
                            )}
                          </div>
                          <div className="ml-4">
                            <div className="text-sm font-medium text-gray-900">{`${user.first_name} ${user.last_name}`}</div>
                            <div className="text-sm text-gray-500">{user.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{user.phone_number}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{user.user_id}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${bg} ${text} capitalize`}>
                          {user.role}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {formatRelativeTime(user.created_at)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <button className="text-teal-600 hover:text-teal-900 mr-3">Edit</button>
                        <button className="text-red-600 hover:text-red-900">Delete</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Additional Dashboard Sections */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Activity Timeline */}
          <div className="bg-white shadow-lg rounded-lg p-6 lg:col-span-2">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Recent Activity</h2>
            <div className="space-y-4">
              {stats?.recentActivities?.slice(0, 5).map((user) => (
                <div key={user.id} className="flex items-start">
                  <div className="flex-shrink-0 h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-500 mr-3">
                    <FaUser className="text-lg" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900">
                      New {user.role} registered
                    </p>
                    <p className="text-sm text-gray-500">
                      {`${user.first_name} ${user.last_name}`} created an account
                    </p>
                    <p className="text-xs text-gray-400 mt-1">
                      {formatRelativeTime(user.created_at)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-white shadow-lg rounded-lg p-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Quick Actions</h2>
            <div className="space-y-3">
              <button className="w-full flex items-center justify-between px-4 py-3 bg-teal-50 text-teal-700 rounded-lg hover:bg-teal-100 transition-colors">
                <span>Add New User</span>
                <FaUser className="text-lg" />
              </button>
              <button className="w-full flex items-center justify-between px-4 py-3 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition-colors">
                <span>Generate Report</span>
                <FaChartLine className="text-lg" />
              </button>
              <button className="w-full flex items-center justify-between px-4 py-3 bg-purple-50 text-purple-700 rounded-lg hover:bg-purple-100 transition-colors">
                <span>View Analytics</span>
                <FaChartLine className="text-lg" />
              </button>
              <button className="w-full flex items-center justify-between px-4 py-3 bg-green-50 text-green-700 rounded-lg hover:bg-green-100 transition-colors">
                <span>Send Notifications</span>
                <MdEmail className="text-lg" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;