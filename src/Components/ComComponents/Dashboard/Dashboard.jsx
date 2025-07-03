import { useEffect, useState } from "react";
import { FaChartLine, FaHandshake, FaUserFriends, FaComments, FaUserGraduate } from "react-icons/fa";
import Marquee from "react-fast-marquee";
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from 'chart.js';
import useDataFetch from "../../../Hooks/useDataFetch";
import ChartCard from "./Others/ChartCard";
import StatCard from "./Others/StatCard";
import TinyLineChart from "./Others/TinyLineChart";

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

const Dashboard = () => {
  const [isVisible, setIsVisible] = useState(false);
  const {
    totalStudentsCount,
    underMentorshipCount,
    lastMonthCounselledCount,
    lastMonthGuardianMeetingsCount,
    lastMonthSentMessagesCount,
    lastMonthReceivedMessagesCount,
    lastMonthSentCounselingCount,
    lastMonthReceivedCounselingCount
  } = useDataFetch();

  const stats = {
    totalStudents: totalStudentsCount,
    studentsUnderMentor: underMentorshipCount,
    lastMonthCounselledStudents: lastMonthCounselledCount,
    lastMonthGuardianMeetings: lastMonthGuardianMeetingsCount,
    lastMonthMessagesSent: lastMonthSentMessagesCount,
    lastMonthMessagesReceived: lastMonthReceivedMessagesCount,
    lastMonthSentCounselingSms: lastMonthSentCounselingCount,
    lastMonthReceivedCounselingSms: lastMonthReceivedCounselingCount
  };

  // Prepare counseling data for chart
  const counselingData = {
    labels: ['Counseling Sessions', 'Course Advising', 'Guardian Meetings', 'Counseling Sent', 'Counseling Received', 'Messages Sent', 'Messages Received'],
    datasets: [
      {
        label: 'Monthly Activities',
        data: [
          lastMonthCounselledCount || 0,
          lastMonthCounselledCount || 0,
          lastMonthGuardianMeetingsCount || 0,
          lastMonthSentCounselingCount || 0,
          lastMonthReceivedCounselingCount || 0,
          lastMonthSentMessagesCount || 0,
          lastMonthReceivedMessagesCount || 0
        ],
        backgroundColor: ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', 'rgba(19, 78, 74, 0.9)', 'rgba(79, 70, 229, 0.9)'],
        borderRadius: 6
      }
    ]
  };

  // Another style
  // const counselingData = {
  //   labels: ['Activities'], // X-axis label
  //   datasets: [
  //     {
  //       label: 'Counseling Sessions',
  //       data: [lastMonthCounselledCount || 0],
  //       backgroundColor: 'rgba(19, 78, 74, 0.9)',
  //       borderRadius: 6
  //     },
  //     {
  //       label: 'Course Advising',
  //       data: [lastMonthCounselledCount || 0],
  //       backgroundColor: 'rgba(79, 70, 229, 0.9)',
  //       borderRadius: 6
  //     },
  //     {
  //       label: 'Guardian Meetings',
  //       data: [lastMonthGuardianMeetingsCount || 0],
  //       backgroundColor: 'rgba(15, 118, 110, 0.9)',
  //       borderRadius: 6
  //     }
  //   ]
  // };

  // In Dashboard component
  const lineChartData = [
    { name: '', sessions: 0 },
    { name: 'Counseling Sessions', sessions: [lastMonthCounselledCount || 0] },
    { name: 'Course Advising', sessions: [lastMonthCounselledCount || 0] },
    { name: 'Guardian Meetings', sessions: [lastMonthGuardianMeetingsCount || 0] },
    { name: 'Counseling Sent', sessions: [lastMonthSentCounselingCount || 0] },
    { name: 'Counseling Received', sessions: [lastMonthReceivedCounselingCount || 0] },
    { name: 'Messages Sent', sessions: [lastMonthSentMessagesCount || 0] },
    { name: 'Messages Received', sessions: [lastMonthReceivedMessagesCount || 0] },
  ];

  useEffect(() => {
    setIsVisible(true);
    return () => setIsVisible(false);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 pt-16 pb-10">
      <div className="bg-white/80 backdrop-blur-md border-b border-gray-200 shadow-sm">
        <Marquee speed={80} gradient={false} pauseOnHover className="py-3 font-medium text-gray-700">
          <span className="mx-8">Welcome to DIU Smart Management System</span>
          <span className="mx-8">•</span>
          <span className="mx-8">New counseling features now available</span>
          <span className="mx-8">•</span>
          <span className="mx-8">Upcoming workshop: Effective Student Mentoring (July 15)</span>
        </Marquee>
      </div>

      <div className="px-5 py-6">
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-5 mb-8">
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
            title="Counselling Sent (30d)"
            value={stats.lastMonthSentCounselingSms}
            icon={<FaComments className="w-5 h-5 text-teal-300" />}
            isVisible={isVisible}
          />
          <StatCard
            title="Counselling Received (30d)"
            value={stats.lastMonthReceivedCounselingSms}
            icon={<FaComments className="w-5 h-5 text-teal-300" />}
            isVisible={isVisible}
          />
          <StatCard
            title="Messages Sent (30d)"
            value={stats.lastMonthMessagesSent}
            icon={<FaComments className="w-6 h-6 text-teal-300" />}
            isVisible={isVisible}
          />
          <StatCard
            title="Messages Received (30d)"
            value={stats.lastMonthMessagesReceived}
            icon={<FaComments className="w-5 h-5 text-teal-300" />}
            isVisible={isVisible}
          />
        </div>

        <div className="container mx-auto grid grid-cols-1 lg:grid-cols-2 gap-5">
          <ChartCard
            title="Monthly Activity"
            data={counselingData}
          />
          <TinyLineChart data={lineChartData} />
        </div>
      </div>
    </div>
  );
};

export default Dashboard;