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
import useDataFetch from "../../../Hooks/useDataFetch";

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

const Dashboard = () => {
  const [isVisible, setIsVisible] = useState(false);
  const { totalStudentsCount, underMentorshipCount, lastMonthCounselledCount, lastMonthGuardianMeetingsCount, lastMonthSentMessagesCount, lastMonthReceivedMessagesCount, lastMonthSentCounselingCount, lastMonthReceivedCounselingCount } = useDataFetch();

  // Mock data for dashboard metrics
  const mockStats = {
    totalUsers: 125,
    totalStudents: totalStudentsCount,
    totalTeachers: 25,
    totalAdmins: 11,
    studentsUnderMentor: underMentorshipCount,
    lastMonthCounselledStudents: lastMonthCounselledCount,
    lastMonthCourseCounsellingCompleted: lastMonthCounselledCount,
    lastMonthMessagesSentToMentor: lastMonthSentMessagesCount,
    lastMonthMessagesReceived: lastMonthReceivedMessagesCount,
    lastMonthGuardianMeetings: lastMonthGuardianMeetingsCount,
    lastMonthSentCounselingSms: lastMonthSentCounselingCount,
    lastMonthReceivedCounselingSms: lastMonthReceivedCounselingCount
  };

  // Counseling activity data for chart
  const counselingData = {
    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul'],
    datasets: [
      {
        label: 'Counselling Sessions',
        data: [12, 19, 15, 22, 18, 25, 28],
        backgroundColor: 'rgba(19, 78, 74, 0.9)',
        borderRadius: 6
      },
      {
        label: 'Course Advising',
        data: [8, 12, 10, 14, 12, 15, 15],
        backgroundColor: 'rgba(79, 70, 229, 0.9)',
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
        backgroundColor: 'rgba(59, 130, 246, 0.9)',
        borderRadius: 6
      },
      {
        label: 'Messages Received',
        data: [10, 8, 12, 9, 14, 3, 7],
        backgroundColor: 'rgba(15, 118, 110, 0.9)',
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
          <span className="mx-8">•</span>
          <span className="mx-8">Upcoming workshop: Effective Student Mentoring (July 15)</span>
        </Marquee>
      </div>

      <div className="px-5 py-6">
        {/* Main Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-5 mb-8">
          <StatCard
            title="Total Students"
            value={mockStats.totalStudents}
            icon={<FaUserGraduate className="w-6 h-6 text-teal-300" />}
            trend="up"
            change="12%"
            isVisible={isVisible}
          />
          <StatCard
            title="Under Mentorship"
            value={mockStats.studentsUnderMentor}
            icon={<FaUserFriends className="w-6 h-6 text-teal-300" />}
            trend="up"
            change="8%"
            isVisible={isVisible}
          />
          <StatCard
            title="Counselled (30d)"
            value={mockStats.lastMonthCounselledStudents}
            icon={<FaHandshake className="w-6 h-6 text-teal-300" />}
            trend="up"
            change="24%"
            isVisible={isVisible}
          />
          <StatCard
            title="Course Advising (30d)"
            value={mockStats.lastMonthCourseCounsellingCompleted}
            icon={<FaChartLine className="w-5 h-5 text-teal-300" />}
            isVisible={isVisible}
            description="Completed this month"
          />
          <StatCard
            title="Guardian Meeting (30d)"
            value={mockStats.lastMonthGuardianMeetings}
            icon={<FaChartLine className="w-5 h-5 text-teal-300" />}
            isVisible={isVisible}
            description="Completed this month"
          />
          <StatCard
            title="Messages Sent (30d)"
            value={mockStats.lastMonthMessagesSentToMentor}
            icon={<FaComments className="w-6 h-6 text-teal-300" />}
            trend="steady"
            change="2%"
            isVisible={isVisible}
          />
          <StatCard
            title="Messages Received (30d)"
            value={mockStats.lastMonthMessagesReceived}
            icon={<FaComments className="w-5 h-5 text-teal-300" />}
            isVisible={isVisible}
            description="From students (30d)"
          />
          <StatCard
            title="Counselling Messages Sent (30d)"
            value={mockStats.lastMonthSentCounselingSms}
            icon={<FaComments className="w-5 h-5 text-teal-300" />}
            isVisible={isVisible}
            description="From students (30d)"
          />
          <StatCard
            title="Counselling Messages Received (30d)"
            value={mockStats.lastMonthReceivedCounselingSms}
            icon={<FaComments className="w-5 h-5 text-teal-300" />}
            isVisible={isVisible}
            description="From students (30d)"
          />
          {/* <MiniStatCard
            title="Messages Received"
            value={mockStats.lastMonthMessagesReceived}
            icon={<FaComments className="w-5 h-5 text-teal-300" />}
            isVisible={isVisible}
            description="From students"
          /> */}
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white rounded-xl shadow-md p-6 border border-gray-100">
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

          <div className="bg-white rounded-xl shadow-md p-6 border border-gray-100">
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
const StatCard = ({ title, value, icon, trend, change, isVisible }) => {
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
    <div className="rounded-xl shadow-sm overflow-hidden bg-gradient-to-br from-teal-900 to-gray-950">
      <div className="p-5">
        <div className="flex justify-between">
          <div>
            <p className="font-semibold text-teal-100">{title}</p>
            <p className="text-2xl font-bold text-white mt-1">
              {isVisible ? (
                <CountUp
                  end={value}
                  duration={2}
                  separator=","
                />
              ) : value}
            </p>
          </div>
          <div className="h-12 w-12 rounded-lg bg-teal-800/30 flex items-center justify-center backdrop-blur-sm">
            {icon}
          </div>
        </div>
        {/* <div className={`mt-4 flex items-center text-sm ${trend === "up" ? "text-emerald-300" :
            trend === "down" ? "text-amber-300" :
              "text-teal-200"
          }`}>
          {trendIcon}
          <span className="ml-1">{change}</span>
          <span className="text-teal-200/80 ml-1">vs last month</span>
        </div> */}
      </div>
    </div>
  );
};

export default Dashboard;