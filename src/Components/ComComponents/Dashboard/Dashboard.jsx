import { useEffect, useState } from "react";
import { FaChartLine, FaHandshake, FaUserFriends, FaComments, FaUserGraduate } from "react-icons/fa";
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from 'chart.js';
import useDataFetch from "../../../Hooks/useDataFetch";
import ChartCard from "./Others/ChartCard";
import StatCard from "./Others/StatCard";
import TinyLineChart from "./Others/TinyLineChart";
import { Helmet } from "react-helmet-async";
import NewsMarquee from "../Announcement/NewsMarquee";
import useHiddenFeatures from "../../../Hooks/useHiddenFeatures";

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

const Dashboard = () => {
  const { isTeacher, isStudent, isHead, isNotShow } = useHiddenFeatures();
  const [isVisible, setIsVisible] = useState(false);
  const {
    user,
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

  // Prepare stats based on user role
  const stats = {
    // Teacher-specific stats
    ...(isTeacher && {
      totalStudents: totalStudentsCount,
      studentsUnderMentor: underMentorshipCount,
      lastMonthCounselledStudents: lastMonthCounselledCount,
      lastMonthGuardianMeetings: lastMonthGuardianMeetingsCount,
      lastMonthRequestsToMentor: lastMonthRequestsCount,
      lastMonthRequestsFromMentor: lastMonthMentorResponsesCount,
    }),
    // Student-specific stats
    ...(isStudent && {
      lastMonthMessagesSent: lastMonthSentMessagesCount,
      lastMonthMessagesReceived: lastMonthReceivedMessagesCount,
      lastMonthSentCounselingSms: lastMonthSentCounselingCount,
      lastMonthReceivedCounselingSms: lastMonthReceivedCounselingCount,
    }),
  };

  // Prepare counseling data for chart based on user role
  const counselingData = {
    labels: isTeacher ? [
      'Counseling Sessions', ' ',
      'Course Advising', ' ',
      'Guardian Meetings', ' ',
      'Counseling Sent', ' ',
      'Counseling Received', ' ',
      'Messages Sent', ' ',
      'Messages Received', ' ',
      'Request To Mentor', ' ',
      'Request From Mentor',
    ] : [
      'Messages Sent', ' ',
      'Messages Received', ' ',
      'Counseling Sent', ' ',
      'Counseling Received',
    ],
    datasets: [
      {
        label: 'Monthly Activities',
        data: isTeacher ? [
          lastMonthCounselledCount || 0, ' ',
          lastMonthCounselledCount || 0, ' ',
          lastMonthGuardianMeetingsCount || 0, ' ',
          lastMonthSentCounselingCount || 0, ' ',
          lastMonthReceivedCounselingCount || 0, ' ',
          lastMonthSentMessagesCount || 0, ' ',
          lastMonthReceivedMessagesCount || 0, ' ',
          lastMonthRequestsCount || 0, ' ',
          lastMonthMentorResponsesCount || 0,
        ] : [
          lastMonthSentMessagesCount || 0, ' ',
          lastMonthReceivedMessagesCount || 0, ' ',
          lastMonthSentCounselingCount || 0, ' ',
          lastMonthReceivedCounselingCount || 0, ' ',
        ],
        backgroundColor: isTeacher ? [
          '#0088FE', ' ', '#00C49F', ' ', '#FFBB28', ' ', '#FF8042', ' ', 'rgba(19, 78, 74, 0.9)', ' ', 'rgba(79, 70, 229, 0.9)', ' ',
        ] : [
          '#0088FE', ' ', '#00C49F', ' ', '#FFBB28', ' ', '#FF8042'
        ],
        borderRadius: 6
      }
    ]
  };

  // Line chart data based on user role
  const lineChartData = isTeacher ? [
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
  ] : [
    { name: '', sessions: 0 },
    { name: 'Messages Sent', sessions: [lastMonthSentMessagesCount || 0] },
    { name: 'Messages Received', sessions: [lastMonthReceivedMessagesCount || 0] },
    { name: 'Counseling Sent', sessions: [lastMonthSentCounselingCount || 0] },
    { name: 'Counseling Received', sessions: [lastMonthReceivedCounselingCount || 0] },
  ];

  useEffect(() => {
    setIsVisible(true);
    return () => setIsVisible(false);
  }, []);

  return (
    <div className="min-h-screen pt-16 pb-8">
      <Helmet>
        <title>Dashboard | Smart Mentoring System</title>
      </Helmet>

      <div className="bg-white/80 backdrop-blur-md border-b border-gray-200 shadow-sm mb-5">
        <NewsMarquee />
      </div>

      <div className="px-3">
        <div className={`grid grid-cols-1 md:grid-cols-2 ${isTeacher ? "lg:grid-cols-5" : "lg:grid-cols-4"} gap-5 mb-8`}>
          {/* Teacher-specific stats */}
          {isTeacher && (
            <>
              {isHead &&
                <StatCard
                  title="Total Students"
                  value={stats.totalStudents}
                  icon={<FaUserGraduate className="w-6 h-6 text-teal-300" />}
                  isVisible={isVisible}
                />
              }
              {!isHead && !isNotShow &&
                <StatCard
                  title="Under Mentorship"
                  value={stats.studentsUnderMentor}
                  icon={<FaUserFriends className="w-6 h-6 text-teal-300" />}
                  isVisible={isVisible}
                />
              }
              <StatCard
                title="Counseling (30d)"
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
            </>
          )}

          {/* Student-specific stats */}
          {isStudent && (
            <>
              <StatCard
                title="Messages Sent (30d)"
                value={stats.lastMonthMessagesSent}
                icon={<FaComments className="w-5 h-5 text-teal-300" />}
                isVisible={isVisible}
              />
              <StatCard
                title="Messages Received (30d)"
                value={stats.lastMonthMessagesReceived}
                icon={<FaComments className="w-5 h-5 text-teal-300" />}
                isVisible={isVisible}
              />
              <StatCard
                title="Counseling Sent (30d)"
                value={stats.lastMonthSentCounselingSms}
                icon={<FaHandshake className="w-6 h-6 text-teal-300" />}
                isVisible={isVisible}
              />
              <StatCard
                title="Counseling Received (30d)"
                value={stats.lastMonthReceivedCounselingSms}
                icon={<FaHandshake className="w-6 h-6 text-teal-300" />}
                isVisible={isVisible}
              />
            </>
          )}
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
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