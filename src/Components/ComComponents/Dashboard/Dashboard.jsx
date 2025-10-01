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
import AIRecommendations from "./Others/AIRecommendations";

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

const Dashboard = () => {
  const { isTeacher, isStudent, isHead, isNotShow } = useHiddenFeatures();
  const [isVisible, setIsVisible] = useState(false);
  const [isLargeScreen, setIsLargeScreen] = useState(window.innerWidth >= 1024);

  const {
    user, totalStudentsCount, underMentorshipCount, lastMonthCounselledCount, lastMonthGuardianMeetingsCount,
    lastMonthOpenDiscussionMessagesSentCount, lastMonthOpenDiscussionMessagesReceivedCount, lastMonthCounselingMessagesSentCount,
    lastMonthCounselingMessagesReceivedCount, lastMonthMentorRequestsToCounselCount, lastMonthMentorResponsesFromCounselCount,
  } = useDataFetch();

  // Handle responsive screen size
  useEffect(() => {
    const handleResize = () => {
      setIsLargeScreen(window.innerWidth >= 768);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Prepare stats based on user role
  const stats = {
    // Teacher-specific stats
    ...(isTeacher && {
      totalStudents: totalStudentsCount,
      studentsUnderMentor: underMentorshipCount,
      lastMonthCounselledStudents: lastMonthCounselledCount,
      lastMonthGuardianMeetings: lastMonthGuardianMeetingsCount,
      lastMonthRequestsToMentor: lastMonthMentorRequestsToCounselCount,
      lastMonthRequestsFromMentor: lastMonthMentorResponsesFromCounselCount,
    }),
    // Student-specific stats
    ...(isStudent && {
      lastMonthCounselledStudents: lastMonthCounselledCount,
      lastMonthGuardianMeetings: lastMonthGuardianMeetingsCount,
      lastMonthMessagesSent: lastMonthOpenDiscussionMessagesSentCount,
      lastMonthMessagesReceived: lastMonthOpenDiscussionMessagesReceivedCount,
      lastMonthSentCounselingSms: lastMonthCounselingMessagesSentCount,
      lastMonthReceivedCounselingSms: lastMonthCounselingMessagesReceivedCount,
    }),
  };

  // Prepare counseling data for chart based on user role and screen size
  const counselingData = {
    labels: isTeacher
      ? (isLargeScreen
        ? [
          'Course Counselling', ' ',
          'Course Advising', ' ',
          'Request To Mentor', ' ',
          'Response From Mentor', ' ',
          'Guardian Meetings', ' ',
          'Messages Sent (CC)', ' ',
          'Messages Received (CC)', ' ',
          'Messages Sent (OD)', ' ',
          'Messages Received (OD)',
        ]
        : [
          'Course Counselling', ' ',
          'Course Advising', ' ',
          'Request To Mentor', ' ',
          'Response From Mentor', ' ',
          'Guardian Meetings', ' ',
        ])
      : [
        'Course Counselling', ' ',
        'Guardian Meetings', ' ',
        'Messages Sent (CC)', ' ',
        'Messages Received (CC)', ' ',
        'Messages Sent (OD)', ' ',
        'Messages Received (OD)',
      ],
    datasets: [
      {
        label: 'Monthly Activities',
        data: isTeacher
          ? (isLargeScreen
            ? [
              lastMonthCounselledCount, ' ',
              lastMonthCounselledCount, ' ',
              lastMonthMentorRequestsToCounselCount, ' ',
              lastMonthMentorResponsesFromCounselCount, ' ',
              lastMonthGuardianMeetingsCount, ' ',
              lastMonthCounselingMessagesSentCount, ' ',
              lastMonthCounselingMessagesReceivedCount, ' ',
              lastMonthOpenDiscussionMessagesSentCount, ' ',
              lastMonthOpenDiscussionMessagesReceivedCount,
            ]
            : [
              lastMonthCounselledCount, ' ',
              lastMonthCounselledCount, ' ',
              lastMonthMentorRequestsToCounselCount, ' ',
              lastMonthMentorResponsesFromCounselCount, ' ',
              lastMonthGuardianMeetingsCount, ' ',
            ])
          : [
            lastMonthCounselledCount, ' ',
            lastMonthGuardianMeetingsCount, ' ',
            lastMonthCounselingMessagesSentCount, ' ',
            lastMonthCounselingMessagesReceivedCount, ' ',
            lastMonthOpenDiscussionMessagesSentCount, ' ',
            lastMonthOpenDiscussionMessagesReceivedCount,
          ],
        backgroundColor: isTeacher
          ? (isLargeScreen
            ? [
              '#60A5FA', null, '#34D399', null, '#FBBF24', null, '#FB923C', null, '#2DD4BF', null, '#818CF8', null,
            ]
            : [
              '#60A5FA', null, '#34D399', null, '#FBBF24', null, '#FB923C', null, '#2DD4BF',
            ])
          : [
            '#60A5FA', null, '#34D399', null, '#FBBF24', null, '#818CF8', null, '#2DD4BF', null, '#FB923C',
          ],
        borderRadius: 6
      }
    ]
  };

  // Line chart data based on user role and screen size
  const lineChartData = isTeacher
    ? (isLargeScreen
      ? [
        { name: '', sessions: 0 },
        { name: 'Course Counselling', sessions: [lastMonthCounselledCount] },
        { name: 'Course Advising', sessions: [lastMonthCounselledCount] },
        { name: 'Request To Mentor', sessions: [lastMonthMentorRequestsToCounselCount] },
        { name: 'Response From Mentor', sessions: [lastMonthMentorResponsesFromCounselCount] },
        { name: 'Guardian Meetings', sessions: [lastMonthGuardianMeetingsCount] },
        { name: 'Course Counselling Messages Sent', sessions: [lastMonthCounselingMessagesSentCount] },
        { name: 'Course Counselling Messages Received', sessions: [lastMonthCounselingMessagesReceivedCount] },
        { name: 'Open Discussion Messages Sent', sessions: [lastMonthOpenDiscussionMessagesSentCount] },
        { name: 'Open Discussion Messages Received', sessions: [lastMonthOpenDiscussionMessagesReceivedCount] },
      ]
      : [
        { name: '', sessions: 0 },
        { name: 'Course Counselling', sessions: [lastMonthCounselledCount] },
        { name: 'Course Advising', sessions: [lastMonthCounselledCount] },
        { name: 'Request To Mentor', sessions: [lastMonthMentorRequestsToCounselCount] },
        { name: 'Response From Mentor', sessions: [lastMonthMentorResponsesFromCounselCount] },
        { name: 'Guardian Meetings', sessions: [lastMonthGuardianMeetingsCount] },
      ])
    : [
      { name: '', sessions: 0 },
      { name: 'Course Counselling', sessions: [lastMonthCounselledCount] },
      { name: 'Guardian Meetings', sessions: [lastMonthGuardianMeetingsCount] },
      { name: 'Course Counselling Messages Sent', sessions: [lastMonthCounselingMessagesSentCount] },
      { name: 'Course Counselling Messages Received', sessions: [lastMonthCounselingMessagesReceivedCount] },
      { name: 'Open Discussion Messages Sent', sessions: [lastMonthOpenDiscussionMessagesSentCount] },
      { name: 'Open Discussion Messages Received', sessions: [lastMonthOpenDiscussionMessagesReceivedCount] },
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

      <div className="px-3.5">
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
                title="Course Counselling (30d)"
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
                title="Course Counselling (30d)"
                value={stats.lastMonthCounselledStudents}
                icon={<FaHandshake className="w-6 h-6 text-teal-300" />}
                isVisible={isVisible}
              />
              <StatCard
                title="Guardian Meeting (30d)"
                value={stats.lastMonthGuardianMeetings}
                icon={<FaChartLine className="w-5 h-5 text-teal-300" />}
                isVisible={isVisible}
              />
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
            data={counselingData}
          />
          <TinyLineChart data={lineChartData} />
        </div>

        {isTeacher &&
          <div className="pt-5">
            <AIRecommendations />
          </div>
        }
      </div>
    </div>
  );
};

export default Dashboard;











// import { useEffect, useState } from "react";
// import { FaChartLine, FaHandshake, FaUserFriends, FaComments, FaUserGraduate } from "react-icons/fa";
// import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from 'chart.js';
// import useDataFetch from "../../../Hooks/useDataFetch";
// import ChartCard from "./Others/ChartCard";
// import StatCard from "./Others/StatCard";
// import TinyLineChart from "./Others/TinyLineChart";
// import { Helmet } from "react-helmet-async";
// import NewsMarquee from "../Announcement/NewsMarquee";
// import useHiddenFeatures from "../../../Hooks/useHiddenFeatures";
// import AIRecommendations from "./Others/AIRecommendations";

// ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

// const Dashboard = () => {
//   const { isTeacher, isStudent, isHead, isNotShow } = useHiddenFeatures();
//   const [isVisible, setIsVisible] = useState(false);
//   const {
//     user, totalStudentsCount, underMentorshipCount, lastMonthCounselledCount, lastMonthGuardianMeetingsCount,
//     lastMonthOpenDiscussionMessagesSentCount, lastMonthOpenDiscussionMessagesReceivedCount, lastMonthCounselingMessagesSentCount,
//     lastMonthCounselingMessagesReceivedCount, lastMonthMentorRequestsToCounselCount, lastMonthMentorResponsesFromCounselCount,
//   } = useDataFetch();

//   // Prepare stats based on user role
//   const stats = {
//     // Teacher-specific stats
//     ...(isTeacher && {
//       totalStudents: totalStudentsCount,
//       studentsUnderMentor: underMentorshipCount,
//       lastMonthCounselledStudents: lastMonthCounselledCount,
//       lastMonthGuardianMeetings: lastMonthGuardianMeetingsCount,
//       lastMonthRequestsToMentor: lastMonthMentorRequestsToCounselCount,
//       lastMonthRequestsFromMentor: lastMonthMentorResponsesFromCounselCount,
//     }),
//     // Student-specific stats
//     ...(isStudent && {
//       lastMonthCounselledStudents: lastMonthCounselledCount,
//       lastMonthGuardianMeetings: lastMonthGuardianMeetingsCount,
//       lastMonthMessagesSent: lastMonthOpenDiscussionMessagesSentCount,
//       lastMonthMessagesReceived: lastMonthOpenDiscussionMessagesReceivedCount,
//       lastMonthSentCounselingSms: lastMonthCounselingMessagesSentCount,
//       lastMonthReceivedCounselingSms: lastMonthCounselingMessagesReceivedCount,
//     }),
//   };

//   // Prepare counseling data for chart based on user role
//   const counselingData = {
//     labels: isTeacher ? [
//       'Course Counselling', ' ',
//       'Course Advising', ' ',
//       'Request To Mentor', ' ',
//       'Response From Mentor', ' ',
//       'Guardian Meetings', ' ',
//       'Messages Sent (CC)', ' ',
//       'Messages Received (CC)', ' ',
//       'Messages Sent (OD)', ' ',
//       'Messages Received (OD)',
//     ] : [
//       'Course Counselling', ' ',
//       'Guardian Meetings', ' ',
//       'Messages Sent (CC)', ' ',
//       'Messages Received (CC)', ' ',
//       'Messages Sent (OD)', ' ',
//       'Messages Received (OD)',
//     ],
//     datasets: [
//       {
//         label: 'Monthly Activities',
//         data: isTeacher ? [
//           lastMonthCounselledCount, ' ',
//           lastMonthCounselledCount, ' ',
//           lastMonthMentorRequestsToCounselCount, ' ',
//           lastMonthMentorResponsesFromCounselCount, ' ',
//           lastMonthGuardianMeetingsCount, ' ',
//           lastMonthCounselingMessagesSentCount, ' ',
//           lastMonthCounselingMessagesReceivedCount, ' ',
//           lastMonthOpenDiscussionMessagesSentCount, ' ',
//           lastMonthOpenDiscussionMessagesReceivedCount,
//         ] : [
//           lastMonthCounselledCount, ' ',
//           lastMonthGuardianMeetingsCount, ' ',
//           lastMonthCounselingMessagesSentCount, ' ',
//           lastMonthCounselingMessagesReceivedCount, ' ',
//           lastMonthOpenDiscussionMessagesSentCount, ' ',
//           lastMonthOpenDiscussionMessagesReceivedCount,
//         ],
//         backgroundColor: isTeacher ? [
//           '#60A5FA', null, '#34D399', null, '#FBBF24', null, '#FB923C', null, '#2DD4BF', null, '#818CF8', null,
//         ] : [
//           '#60A5FA', null, '#34D399', null, '#FBBF24', null, '#818CF8', null, '#2DD4BF', null, '#FB923C',
//         ],
//         borderRadius: 6
//       }
//     ]
//   };

//   // Line chart data based on user role
//   const lineChartData = isTeacher ? [
//     { name: '', sessions: 0 },
//     { name: 'Course Counselling', sessions: [lastMonthCounselledCount] },
//     { name: 'Course Advising', sessions: [lastMonthCounselledCount] },
//     { name: 'Request To Mentor', sessions: [lastMonthMentorRequestsToCounselCount] },
//     { name: 'Response From Mentor', sessions: [lastMonthMentorResponsesFromCounselCount] },
//     { name: 'Guardian Meetings', sessions: [lastMonthGuardianMeetingsCount] },
//     { name: 'Course Counselling Messages Sent', sessions: [lastMonthCounselingMessagesSentCount] },
//     { name: 'Course Counselling Messages Received', sessions: [lastMonthCounselingMessagesReceivedCount] },
//     { name: 'Open Discussion Messages Sent', sessions: [lastMonthOpenDiscussionMessagesSentCount] },
//     { name: 'Open Discussion Messages Received', sessions: [lastMonthOpenDiscussionMessagesReceivedCount] },
//   ] : [
//     { name: '', sessions: 0 },
//     { name: 'Course Counselling', sessions: [lastMonthCounselledCount] },
//     { name: 'Guardian Meetings', sessions: [lastMonthGuardianMeetingsCount] },
//     { name: 'Course Counselling Messages Sent', sessions: [lastMonthCounselingMessagesSentCount] },
//     { name: 'Course Counselling Messages Received', sessions: [lastMonthCounselingMessagesReceivedCount] },
//     { name: 'Open Discussion Messages Sent', sessions: [lastMonthOpenDiscussionMessagesSentCount] },
//     { name: 'Open Discussion Messages Received', sessions: [lastMonthOpenDiscussionMessagesReceivedCount] },
//   ];

//   useEffect(() => {
//     setIsVisible(true);
//     return () => setIsVisible(false);
//   }, []);

//   return (
//     <div className="min-h-screen pt-16 pb-8">
//       <Helmet>
//         <title>Dashboard | Smart Mentoring System</title>
//       </Helmet>

//       <div className="bg-white/80 backdrop-blur-md border-b border-gray-200 shadow-sm mb-5">
//         <NewsMarquee />
//       </div>

//       <div className="px-3.5">
//         <div className={`grid grid-cols-1 md:grid-cols-2 ${isTeacher ? "lg:grid-cols-5" : "lg:grid-cols-4"} gap-5 mb-8`}>
//           {/* Teacher-specific stats */}
//           {isTeacher && (
//             <>
//               {isHead &&
//                 <StatCard
//                   title="Total Students"
//                   value={stats.totalStudents}
//                   icon={<FaUserGraduate className="w-6 h-6 text-teal-300" />}
//                   isVisible={isVisible}
//                 />
//               }
//               {!isHead && !isNotShow &&
//                 <StatCard
//                   title="Under Mentorship"
//                   value={stats.studentsUnderMentor}
//                   icon={<FaUserFriends className="w-6 h-6 text-teal-300" />}
//                   isVisible={isVisible}
//                 />
//               }
//               <StatCard
//                 title="Course Counselling (30d)"
//                 value={stats.lastMonthCounselledStudents}
//                 icon={<FaHandshake className="w-6 h-6 text-teal-300" />}
//                 isVisible={isVisible}
//               />
//               <StatCard
//                 title="Course Advising (30d)"
//                 value={stats.lastMonthCounselledStudents}
//                 icon={<FaChartLine className="w-5 h-5 text-teal-300" />}
//                 isVisible={isVisible}
//               />
//               <StatCard
//                 title="Guardian Meeting (30d)"
//                 value={stats.lastMonthGuardianMeetings}
//                 icon={<FaChartLine className="w-5 h-5 text-teal-300" />}
//                 isVisible={isVisible}
//               />
//               <StatCard
//                 title="Request To Mentor (30d)"
//                 value={stats.lastMonthRequestsToMentor}
//                 icon={<FaComments className="w-5 h-5 text-teal-300" />}
//                 isVisible={isVisible}
//               />
//               <StatCard
//                 title="Request From Mentor (30d)"
//                 value={stats.lastMonthRequestsFromMentor}
//                 icon={<FaComments className="w-5 h-5 text-teal-300" />}
//                 isVisible={isVisible}
//               />
//             </>
//           )}

//           {/* Student-specific stats */}
//           {isStudent && (
//             <>
//               <StatCard
//                 title="Course Counselling (30d)"
//                 value={stats.lastMonthCounselledStudents}
//                 icon={<FaHandshake className="w-6 h-6 text-teal-300" />}
//                 isVisible={isVisible}
//               />
//               <StatCard
//                 title="Guardian Meeting (30d)"
//                 value={stats.lastMonthGuardianMeetings}
//                 icon={<FaChartLine className="w-5 h-5 text-teal-300" />}
//                 isVisible={isVisible}
//               />
//               <StatCard
//                 title="Messages Sent (30d)"
//                 value={stats.lastMonthMessagesSent}
//                 icon={<FaComments className="w-5 h-5 text-teal-300" />}
//                 isVisible={isVisible}
//               />
//               <StatCard
//                 title="Messages Received (30d)"
//                 value={stats.lastMonthMessagesReceived}
//                 icon={<FaComments className="w-5 h-5 text-teal-300" />}
//                 isVisible={isVisible}
//               />
//               <StatCard
//                 title="Counseling Sent (30d)"
//                 value={stats.lastMonthSentCounselingSms}
//                 icon={<FaHandshake className="w-6 h-6 text-teal-300" />}
//                 isVisible={isVisible}
//               />
//               <StatCard
//                 title="Counseling Received (30d)"
//                 value={stats.lastMonthReceivedCounselingSms}
//                 icon={<FaHandshake className="w-6 h-6 text-teal-300" />}
//                 isVisible={isVisible}
//               />
//             </>
//           )}
//         </div>

//         {/* Charts Section */}
//         <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
//           <ChartCard
//             data={counselingData}
//           />
//           <TinyLineChart data={lineChartData} />
//         </div>

//         {isTeacher &&
//           <div className="pt-5">
//             <AIRecommendations />
//           </div>
//         }
//       </div>
//     </div>
//   );
// };

// export default Dashboard;