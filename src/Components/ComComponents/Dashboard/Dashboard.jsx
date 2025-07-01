import { useEffect, useState } from "react";
import {
  FaChartLine,
  FaHandshake,
  FaUserFriends,
  FaComments,
  FaUserGraduate
} from "react-icons/fa";
import Marquee from "react-fast-marquee";
import CountUp from "react-countup";
import { Bar } from "react-chartjs-2";
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

const Dashboard = () => {
  const [isVisible, setIsVisible] = useState(false);

  // Mock data for dashboard metrics
  const mockStats = {
    totalUsers: 125,
    totalStudents: 89,
    totalTeachers: 25,
    totalAdmins: 11,
    studentsUnderMentor: 42,
    lastMonthCounselledStudents: 28,
    lastMonthCourseCounsellingCompleted: 15,
    lastMonthMessagesSentToMentor: 63,
    lastMonthMessagesReceived: 37,
    activeUsers: 118,
    todayRegistrations: 5,
    weekRegistrations: 18
  };

  // Counseling activity data for chart
  const counselingData = {
    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul'],
    datasets: [
      {
        label: 'Counselling Sessions',
        data: [12, 19, 15, 22, 18, 25, 28],
        backgroundColor: 'rgba(79, 70, 229, 0.7)',
        borderRadius: 6
      },
      {
        label: 'Course Advising',
        data: [8, 12, 10, 14, 12, 15, 15],
        backgroundColor: 'rgba(16, 185, 129, 0.7)',
        borderRadius: 6
      }
    ]
  };

  // Message activity data for chart
  const messageData = {
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    datasets: [
      {
        label: 'Messages Sent',
        data: [15, 12, 8, 14, 16, 5, 10],
        backgroundColor: 'rgba(59, 130, 246, 0.7)',
        borderRadius: 6
      },
      {
        label: 'Messages Received',
        data: [10, 8, 12, 9, 14, 3, 7],
        backgroundColor: 'rgba(6, 182, 212, 0.7)',
        borderRadius: 6
      }
    ]
  };

  useEffect(() => {
    setIsVisible(true);
    return () => setIsVisible(false);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 pt-16 pb-10">
      {/* Glassmorphism Announcement Bar */}
      <div className="bg-white/80 backdrop-blur-md border-b border-gray-200 shadow-sm">
        <Marquee speed={80} gradient={false} pauseOnHover className="py-3 font-medium text-gray-700">
          <span className="mx-8">Welcome to DIU Smart Management System</span>
          <span className="mx-8">•</span>
          <span className="mx-8">New counseling features now available</span>
          <span className="mx-8">•</span>
          <span className="mx-8">Upcoming workshop: Effective Student Mentoring (July 15)</span>
        </Marquee>
      </div>

      <div className="px-4 sm:px-6 lg:px-8 py-6">
        {/* Main Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
          <StatCard
            title="Total Students"
            value={mockStats.totalStudents}
            icon={<FaUserGraduate className="w-6 h-6" />}
            trend="up"
            change="12%"
            color="indigo"
            isVisible={isVisible}
          />
          <StatCard
            title="Under Mentorship"
            value={mockStats.studentsUnderMentor}
            icon={<FaUserFriends className="w-6 h-6" />}
            trend="up"
            change="8%"
            color="blue"
            isVisible={isVisible}
          />
          <StatCard
            title="Counselled (30d)"
            value={mockStats.lastMonthCounselledStudents}
            icon={<FaHandshake className="w-6 h-6" />}
            trend="up"
            change="24%"
            color="emerald"
            isVisible={isVisible}
          />
          <StatCard
            title="Messages Sent"
            value={mockStats.lastMonthMessagesSentToMentor}
            icon={<FaComments className="w-6 h-6" />}
            trend="steady"
            change="2%"
            color="pink"
            isVisible={isVisible}
          />
          <MiniStatCard
            title="Course Advising"
            value={mockStats.lastMonthCourseCounsellingCompleted}
            icon={<FaChartLine />}
            color="emerald"
            isVisible={isVisible}
            description="Completed this month"
          />
          <MiniStatCard
            title="Messages Received"
            value={mockStats.lastMonthMessagesReceived}
            icon={<FaComments />}
            color="cyan"
            isVisible={isVisible}
            description="From students"
          />
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-semibold text-gray-800">Counseling Activity</h3>
              <select className="text-sm border border-gray-200 rounded-lg px-3 py-1 bg-white">
                <option>Last 7 Months</option>
                <option>Last 12 Months</option>
                <option>This Year</option>
              </select>
            </div>
            <div className="h-64">
              <Bar
                data={counselingData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: {
                      position: 'top',
                    },
                  },
                  scales: {
                    y: {
                      beginAtZero: true,
                      grid: {
                        drawBorder: false
                      }
                    },
                    x: {
                      grid: {
                        display: false
                      }
                    }
                  }
                }}
              />
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-semibold text-gray-800">Message Activity</h3>
              <select className="text-sm border border-gray-200 rounded-lg px-3 py-1 bg-white">
                <option>Last 7 Days</option>
                <option>Last 30 Days</option>
                <option>This Month</option>
              </select>
            </div>
            <div className="h-64">
              <Bar
                data={messageData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: {
                      position: 'top',
                    },
                  },
                  scales: {
                    y: {
                      beginAtZero: true,
                      grid: {
                        drawBorder: false
                      }
                    },
                    x: {
                      grid: {
                        display: false
                      }
                    }
                  }
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Enhanced Stat Card Component
const StatCard = ({ title, value, icon, trend, change, color, isVisible }) => {
  const colorClasses = {
    indigo: {
      bg: "bg-indigo-50",
      text: "text-indigo-600",
      iconBg: "bg-indigo-100",
      iconColor: "text-indigo-600",
      trendUp: "text-emerald-500",
      trendDown: "text-red-500"
    },
    blue: {
      bg: "bg-blue-50",
      text: "text-blue-600",
      iconBg: "bg-blue-100",
      iconColor: "text-blue-600",
      trendUp: "text-emerald-500",
      trendDown: "text-red-500"
    },
    emerald: {
      bg: "bg-emerald-50",
      text: "text-emerald-600",
      iconBg: "bg-emerald-100",
      iconColor: "text-emerald-600",
      trendUp: "text-emerald-500",
      trendDown: "text-red-500"
    },
    pink: {
      bg: "bg-cyan-50",
      text: "text-cyan-600",
      iconBg: "bg-cyan-100",
      iconColor: "text-cyan-600",
      trendUp: "text-emerald-600",
      trendDown: "text-amber-600"
    },
  }[color];

  const trendIcon = trend === "up" ? (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
    </svg>
  ) : trend === "down" ? (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
    </svg>
  ) : (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14" />
    </svg>
  );

  return (
    <div className={`rounded-xl shadow-sm overflow-hidden border border-gray-100 ${colorClasses.bg}`}>
      <div className="p-5">
        <div className="flex justify-between">
          <div>
            <p className="text-sm font-medium text-gray-500">{title}</p>
            <p className={`text-2xl font-bold ${colorClasses.text} mt-1`}>
              {isVisible ? (
                <CountUp
                  end={value}
                  duration={2}
                  separator=","
                />
              ) : value}
            </p>
          </div>
          <div className={`h-12 w-12 rounded-lg ${colorClasses.iconBg} flex items-center justify-center ${colorClasses.iconColor}`}>
            {icon}
          </div>
        </div>
        <div className={`mt-4 flex items-center text-sm ${trend === "up" ? colorClasses.trendUp : trend === "down" ? colorClasses.trendDown : "text-gray-500"}`}>
          {trendIcon}
          <span className="ml-1">{change}</span>
          <span className="text-gray-500 ml-1">vs last month</span>
        </div>
      </div>
    </div>
  );
};

// Mini Stat Card Component
const MiniStatCard = ({ title, value, icon, color, isVisible, description }) => {
  const colorClasses = {
    indigo: {
      bg: "bg-indigo-50",
      text: "text-indigo-600",
      iconBg: "bg-indigo-100",
      iconColor: "text-indigo-600"
    },
    emerald: {
      bg: "bg-emerald-50",
      text: "text-emerald-600",
      iconBg: "bg-emerald-100",
      iconColor: "text-emerald-600"
    },
    cyan: {
      bg: "bg-cyan-50",
      text: "text-cyan-600",
      iconBg: "bg-cyan-100",
      iconColor: "text-cyan-600"
    },
  }[color];

  return (
    <div className={`rounded-lg shadow-sm p-4 border border-gray-100 ${colorClasses.bg}`}>
      <div className="flex items-center">
        <div className={`h-10 w-10 rounded-lg ${colorClasses.iconBg} flex items-center justify-center ${colorClasses.iconColor} mr-3`}>
          {icon}
        </div>
        <div>
          <p className="text-sm font-medium text-gray-500">{title}</p>
          <p className={`text-xl font-bold ${colorClasses.text}`}>
            {isVisible ? (
              <CountUp
                end={value}
                duration={2}
                separator=","
              />
            ) : value}
          </p>
          {description && <p className="text-xs text-gray-500 mt-1">{description}</p>}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;