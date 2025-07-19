import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaChartLine, FaHandshake, FaUserFriends, FaComments, FaUserGraduate, FaCalendarAlt, FaBook, FaQuestionCircle, FaBolt, FaArrowRight } from "react-icons/fa";
import Marquee from "react-fast-marquee";
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from 'chart.js';
import useDataFetch from "../../../Hooks/useDataFetch";
import ChartCard from "./Others/ChartCard";
import StatCard from "./Others/StatCard";
import TinyLineChart from "./Others/TinyLineChart";
import { HiArrowLongRight } from "react-icons/hi2";

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

const Dashboard = () => {
  const navigate = useNavigate();
  window.scrollTo(0, 0);
  const [isVisible, setIsVisible] = useState(false);
  const {
    user,
    student,
    totalStudentsCount,
    underMentorshipCount,
    lastMonthCounselledCount,
    lastMonthGuardianMeetingsCount,
    lastMonthSentMessagesCount,
    lastMonthReceivedMessagesCount,
    lastMonthSentCounselingCount,
    lastMonthReceivedCounselingCount,
    lastMonthRequestsCount,
    lastMonthMentorResponsesCount,
  } = useDataFetch();

  const isTeacher = user?.role === 'teacher';
  const isStudent = user?.role === 'student';

  const stats = {
    ...(isTeacher && {
      totalStudents: totalStudentsCount,
      studentsUnderMentor: underMentorshipCount,
    }),
    lastMonthCounselledStudents: lastMonthCounselledCount,
    lastMonthGuardianMeetings: lastMonthGuardianMeetingsCount,
    lastMonthMessagesSent: lastMonthSentMessagesCount,
    lastMonthMessagesReceived: lastMonthReceivedMessagesCount,
    lastMonthSentCounselingSms: lastMonthSentCounselingCount,
    lastMonthReceivedCounselingSms: lastMonthReceivedCounselingCount,
    lastMonthRequestsToMentor: lastMonthRequestsCount,
    lastMonthRequestsFromMentor: lastMonthMentorResponsesCount,
  };

  // Prepare counseling data for chart
  const counselingData = {
    labels: [
      'Counseling Sessions', ' ',
      'Course Advising', ' ',
      'Guardian Meetings', ' ',
      'Counseling Sent', ' ',
      'Counseling Received', ' ',
      'Messages Sent', ' ',
      'Messages Received', ' ',
      'Request To Mentor', ' ',
      'Request From Mentor',
    ],
    datasets: [
      {
        label: 'Monthly Activities',
        data: [
          lastMonthCounselledCount || 0, ' ',
          lastMonthCounselledCount || 0, ' ',
          lastMonthGuardianMeetingsCount || 0, ' ',
          lastMonthSentCounselingCount || 0, ' ',
          lastMonthReceivedCounselingCount || 0, ' ',
          lastMonthSentMessagesCount || 0, ' ',
          lastMonthReceivedMessagesCount || 0, ' ',
          lastMonthRequestsCount || 0, ' ',
          lastMonthMentorResponsesCount || 0,
        ],
        backgroundColor: ['#0088FE', ' ', '#00C49F', ' ', '#FFBB28', ' ', '#FF8042', ' ', 'rgba(19, 78, 74, 0.9)', ' ', 'rgba(79, 70, 229, 0.9)', ' '],
        borderRadius: 6
      }
    ]
  };

  // Line chart data
  const lineChartData = [
    { name: '', sessions: 0 },
    { name: 'Counseling', sessions: [lastMonthCounselledCount || 0] },
    { name: 'Course Advising', sessions: [lastMonthCounselledCount || 0] },
    { name: 'Guardian Meetings', sessions: [lastMonthGuardianMeetingsCount || 0] },
    { name: 'Counseling Sent', sessions: [lastMonthSentCounselingCount || 0] },
    { name: 'Counseling Received', sessions: [lastMonthReceivedCounselingCount || 0] },
    { name: 'Messages Sent', sessions: [lastMonthSentMessagesCount || 0] },
    { name: 'Messages Received', sessions: [lastMonthReceivedMessagesCount || 0] },
    { name: 'Request To Mentor', sessions: [lastMonthRequestsCount || 0] },
    { name: 'Request From Mentor', sessions: [lastMonthMentorResponsesCount || 0] },
  ];

  // Quick access links with navigation
  const quickLinks = [
    {
      title: "Course Counselling History",
      icon: <FaCalendarAlt className="w-4 h-4" />,
      path: "/courseCounselling/counselingHistory",
      color: "bg-blue-100 border-blue-100 text-blue-600"
    },
    {
      title: "Request To Mentor",
      icon: <FaBook className="w-4 h-4" />,
      path: "/courseCounselling/requestToMentor",
      color: "bg-purple-100 border-purple-100 text-purple-600"
    },
    {
      title: "Request From Mentor",
      icon: <FaHandshake className="w-4 h-4" />,
      path: "/courseCounselling/requestFromMentor",
      color: "bg-teal-100 border-teal-100 text-teal-600"
    }
  ];

  const handleQuickLinkClick = (path) => {
    navigate(path);
  };

  useEffect(() => {
    setIsVisible(true);
    return () => setIsVisible(false);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 pt-16 pb-5">
      <div className="bg-white/80 backdrop-blur-md border-b border-gray-200 shadow-sm">
        <Marquee speed={80} gradient={false} pauseOnHover className="py-2 font-medium text-gray-700">
          <span className="mx-8">Welcome to DIU Smart Management System</span>
          <span className="mx-8">•</span>
          <span className="mx-8">New counseling features now available</span>
          <span className="mx-8">•</span>
          <span className="mx-8">Upcoming workshop: Effective Student Mentoring (July 15)</span>
        </Marquee>
      </div>

      <div className="px-4 py-6">
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-5 mb-8">
          {/* Common stats for all roles */}
          <StatCard
            title="Total Students"
            value={stats.totalStudents}
            icon={<FaUserGraduate className="w-6 h-6 text-teal-300" />}
            isVisible={isVisible}
          />
          <StatCard
            title="Under Mentorship"
            value={stats.studentsUnderMentor}
            icon={<FaUserFriends className="w-6 h-6 text-teal-300" />}
            isVisible={isVisible}
          />
          <StatCard
            title="Counselled (30d)"
            value={stats.lastMonthCounselledStudents}
            icon={<FaHandshake className="w-6 h-6 text-teal-300" />}
            isVisible={isVisible}
          />
          <StatCard
            title="Course Advising (30d)"
            value={stats.lastMonthCounselledStudents}
            icon={<FaChartLine className="w-5 h-5 text-teal-300" />}
            isVisible={isVisible}
          />
          <StatCard
            title="Guardian Meeting (30d)"
            value={stats.lastMonthGuardianMeetings}
            icon={<FaChartLine className="w-5 h-5 text-teal-300" />}
            isVisible={isVisible}
          />
          <StatCard
            title="Request To Mentor (30d)"
            value={stats.lastMonthRequestsToMentor}
            icon={<FaComments className="w-5 h-5 text-teal-300" />}
            isVisible={isVisible}
          />
          <StatCard
            title="Request From Mentor (30d)"
            value={stats.lastMonthRequestsFromMentor}
            icon={<FaComments className="w-5 h-5 text-teal-300" />}
            isVisible={isVisible}
          />
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <ChartCard
            title="Monthly Activity"
            data={counselingData}
          />
          <TinyLineChart data={lineChartData} />
        </div>

        {/* Quick Access Section */}
        <div className="mt-8">
          <div className="flex flex-col lg:items-end">
            <div className="w-full md:w-96 bg-white rounded-lg shadow-md p-5 border border-gray-100">
              <h2 className="text-lg font-semibold text-gray-800 mb-3 flex items-center">
                <span className="mr-2">Quick Actions</span>
                {/* <FaBolt className="text-yellow-500 w-4 h-4" /> */}
              </h2>
              <div className="space-y-3">
                {quickLinks.map((link, index) => (
                  <div
                    key={index}
                    onClick={() => handleQuickLinkClick(link.path)}
                    className={`group flex items-center px-3 py-2 rounded-md cursor-pointer transition-all duration-200 ${link.color} hover:shadow-xs border-l-4 ${link.color.replace('bg-', 'border-')}`}
                  >
                    <div className={`p-2 rounded-full ${link.color.replace('100', '50')} mr-3`}>
                      {link.icon}
                    </div>
                    <span className="font-medium text-gray-700 flex-grow">{link.title}</span>
                    <HiArrowLongRight className="text-3xl transition-transform duration-300 transform group-hover:translate-x-1" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;