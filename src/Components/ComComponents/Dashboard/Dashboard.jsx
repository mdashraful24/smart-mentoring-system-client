import { useEffect, useState } from "react";
import { FaChartLine, FaHandshake, FaUserFriends, FaComments, FaUserGraduate } from "react-icons/fa";
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from 'chart.js';
import useDataFetch from "../../../Hooks/useDataFetch";
import StatCard from "./Others/StatCard";
import { Helmet } from "react-helmet-async";
import NewsMarquee from "../Announcement/NewsMarquee";
import useHiddenFeatures from "../../../Hooks/useHiddenFeatures";
import AIRecommendations from "./Others/AIRecommendations";
import HBarChart from "./Others/HBarChart";
import VBarChart from "./Others/VBarChart";
import LineChart from "./Others/LineChart";

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

const Dashboard = () => {
  const { isTeacher, isStudent, isMentor, isHead } = useHiddenFeatures();
  const [isVisible, setIsVisible] = useState(false);
  const [windowWidth, setWindowWidth] = useState(window.innerWidth);

  const {
    user, totalStudentsCount, totalMentorsCount, underMentorshipCount, lastMonthCounselledCount, lastMonthGuardianMeetingsCount,
    lastMonthOpenDiscussionMessagesSentCount, lastMonthOpenDiscussionMessagesReceivedCount, lastMonthCounselingMessagesSentCount,
    lastMonthCounselingMessagesReceivedCount, lastMonthMentorRequestsToCounselCount, lastMonthMentorResponsesFromCounselCount, lastMonthAiRecommendationsCount,
  } = useDataFetch();

  // Handle window resize
  useEffect(() => {
    const handleResize = () => {
      setWindowWidth(window.innerWidth);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const isMediumLargeScreen = windowWidth >= 768;

  // Prepare stats based on user role
  const stats = {
    // Teacher-specific stats
    ...(isTeacher && {
      totalStudents: totalStudentsCount,
      totalMentors: totalMentorsCount,
      studentsUnderMentor: underMentorshipCount,
      lastMonthCounselledStudents: lastMonthCounselledCount,
      lastMonthGuardianMeetings: lastMonthGuardianMeetingsCount,
      lastMonthRequestsToMentor: lastMonthMentorRequestsToCounselCount,
      lastMonthRequestsFromMentor: lastMonthMentorResponsesFromCounselCount,
      lastMonthAIRecommendation: lastMonthAiRecommendationsCount,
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
  const getVBarChartData = () => {
    if (isTeacher) {
      if (isMediumLargeScreen) {
        // Medium & Large screens - show all datasets
        return {
          labels: [
            'Course Counselling',
            ...(isMentor ? [
              'SMS Recommendations',
              'Request To Mentor',
              'Response From Mentor',
            ] : []),
            'Guardian Meetings',
            'Messages Sent (CC)',
            'Messages Received (CC)',
            'Messages Sent (OD)',
            'Messages Received (OD)',
          ],
          datasets: [
            {
              label: 'Monthly Activities',
              data: [
                lastMonthCounselledCount,
                ...(isMentor ? [
                  lastMonthAiRecommendationsCount,
                  lastMonthMentorRequestsToCounselCount,
                  lastMonthMentorResponsesFromCounselCount,
                ] : []),
                lastMonthGuardianMeetingsCount,
                lastMonthCounselingMessagesSentCount,
                lastMonthCounselingMessagesReceivedCount,
                lastMonthOpenDiscussionMessagesSentCount,
                lastMonthOpenDiscussionMessagesReceivedCount,
              ],
              backgroundColor: [
                '#115e59', '#115e59', '#115e59', '#115e59', '#115e59', '#115e59',
                // '#60A5FA', null, '#34D399', null, '#FBBF24', null, '#FB923C', null, '#2DD4BF', null, '#818CF8', null,
              ],
              borderRadius: 6
            }
          ]
        };
      } else {
        // Small screens - show limited datasets
        return {
          labels: [
            'Course Counselling',
            ...(isMentor ? [
              'SMS Recommendations',
              'Request To Mentor',
              'Response From Mentor',
            ] : []),
            'Guardian Meetings',
            'Messages Sent (CC)',
            'Messages Received (CC)',
            'Messages Sent (OD)',
            'Messages Received (OD)',
          ],
          datasets: [
            {
              label: 'Monthly Activities',
              data: [
                lastMonthCounselledCount,
                ...(isMentor ? [
                  lastMonthAiRecommendationsCount,
                  lastMonthMentorRequestsToCounselCount,
                  lastMonthMentorResponsesFromCounselCount,
                ] : []),
                lastMonthGuardianMeetingsCount,
                lastMonthCounselingMessagesSentCount,
                lastMonthCounselingMessagesReceivedCount,
                lastMonthOpenDiscussionMessagesSentCount,
                lastMonthOpenDiscussionMessagesReceivedCount,
              ],
              backgroundColor: [
                '#115e59', null, '#115e59', null, '#115e59', null, '#115e59', null, '#115e59', null, '#115e59', null,
                // '#60A5FA', null, '#34D399', null, '#FBBF24', null, '#FB923C', null, '#2DD4BF', null, '#818CF8', null,
              ],
              borderRadius: 6
            }
          ]
        };
      }
    } else {
      // Student data
      if (isMediumLargeScreen) {
        return {
          labels: [
            'Course Counselling',
            'Guardian Meetings',
            'Messages Sent (CC)',
            'Messages Received (CC)',
            'Messages Sent (OD)',
            'Messages Received (OD)',
          ],
          datasets: [
            {
              label: 'Monthly Activities',
              data: [
                lastMonthCounselledCount,
                lastMonthGuardianMeetingsCount,
                lastMonthCounselingMessagesSentCount,
                lastMonthCounselingMessagesReceivedCount,
                lastMonthOpenDiscussionMessagesSentCount,
                lastMonthOpenDiscussionMessagesReceivedCount,
              ],
              backgroundColor: [
                '#115e59', null, '#115e59', null, '#115e59', null, '#115e59', null, '#115e59', null, '#115e59',
                // '#60A5FA', null, '#34D399', null, '#FBBF24', null, '#818CF8', null, '#2DD4BF', null, '#FB923C',
              ],
              borderRadius: 6
            }
          ]
        };
      } else {
        return {
          labels: [
            'Course Counselling',
            'Guardian Meetings',
            'Messages Sent (CC)',
            'Messages Received (CC)',
            'Messages Sent (OD)',
            'Messages Received (OD)',
          ],
          datasets: [
            {
              label: 'Monthly Activities',
              data: [
                lastMonthCounselledCount,
                lastMonthGuardianMeetingsCount,
                lastMonthCounselingMessagesSentCount,
                lastMonthCounselingMessagesReceivedCount,
                lastMonthOpenDiscussionMessagesSentCount,
                lastMonthOpenDiscussionMessagesReceivedCount,
              ],
              backgroundColor: [
                '#115e59', null, '#115e59', null, '#115e59', null, '#115e59'
                // '#60A5FA', null, '#34D399', null, '#FBBF24', null, '#818CF8'
              ],
              borderRadius: 6
            }
          ]
        };
      }
    }
  };

  // Line chart data based on user role and screen size
  const getHBarChartData = () => {
    if (isTeacher) {
      if (isMediumLargeScreen) {
        // Medium & Large screens - show all data
        return [
          { name: '', sessions: 0 },
          { name: 'Course Counselling', sessions: [lastMonthCounselledCount] },
          ...(isMentor ? [
            { name: 'SMS Recommendations', sessions: [lastMonthAiRecommendationsCount] },
            { name: 'Request To Mentor', sessions: [lastMonthMentorRequestsToCounselCount] },
            { name: 'Response From Mentor', sessions: [lastMonthMentorResponsesFromCounselCount] },
          ] : []),
          { name: 'Guardian Meetings', sessions: [lastMonthGuardianMeetingsCount] },
          { name: 'Course Counselling Messages Sent', sessions: [lastMonthCounselingMessagesSentCount] },
          { name: 'Course Counselling Messages Received', sessions: [lastMonthCounselingMessagesReceivedCount] },
          { name: 'Open Discussion Messages Sent', sessions: [lastMonthOpenDiscussionMessagesSentCount] },
          { name: 'Open Discussion Messages Received', sessions: [lastMonthOpenDiscussionMessagesReceivedCount] },
        ];
      } else {
        // Small screens - show limited data
        return [
          { name: '', sessions: 0 },
          { name: 'Course Counselling', sessions: [lastMonthCounselledCount] },
          ...(isMentor ? [
            { name: 'SMS Recommendations', sessions: [lastMonthAiRecommendationsCount] },
            { name: 'Request To Mentor', sessions: [lastMonthMentorRequestsToCounselCount] },
            { name: 'Response From Mentor', sessions: [lastMonthMentorResponsesFromCounselCount] },
          ] : []),
          { name: 'Guardian Meetings', sessions: [lastMonthGuardianMeetingsCount] },
          { name: 'Course Counselling Messages Sent', sessions: [lastMonthCounselingMessagesSentCount] },
          { name: 'Course Counselling Messages Received', sessions: [lastMonthCounselingMessagesReceivedCount] },
          { name: 'Open Discussion Messages Sent', sessions: [lastMonthOpenDiscussionMessagesSentCount] },
          { name: 'Open Discussion Messages Received', sessions: [lastMonthOpenDiscussionMessagesReceivedCount] },
        ];
      }
    } else {
      // Student data
      if (isMediumLargeScreen) {
        return [
          { name: '', sessions: 0 },
          { name: 'Course Counselling', sessions: [lastMonthCounselledCount] },
          { name: 'Guardian Meetings', sessions: [lastMonthGuardianMeetingsCount] },
          { name: 'Course Counselling Messages Sent', sessions: [lastMonthCounselingMessagesSentCount] },
          { name: 'Course Counselling Messages Received', sessions: [lastMonthCounselingMessagesReceivedCount] },
          { name: 'Open Discussion Messages Sent', sessions: [lastMonthOpenDiscussionMessagesSentCount] },
          { name: 'Open Discussion Messages Received', sessions: [lastMonthOpenDiscussionMessagesReceivedCount] },
        ];
      } else {
        return [
          { name: '', sessions: 0 },
          { name: 'Course Counselling', sessions: [lastMonthCounselledCount] },
          { name: 'Guardian Meetings', sessions: [lastMonthGuardianMeetingsCount] },
          { name: 'Course Counselling Messages Sent', sessions: [lastMonthCounselingMessagesSentCount] },
          { name: 'Course Counselling Messages Received', sessions: [lastMonthCounselingMessagesReceivedCount] },
          { name: 'Open Discussion Messages Sent', sessions: [lastMonthOpenDiscussionMessagesSentCount] },
          { name: 'Open Discussion Messages Received', sessions: [lastMonthOpenDiscussionMessagesReceivedCount] },
        ];
      }
    }
  };

  const vBarChartData = getVBarChartData();
  const hBarChartData = getHBarChartData();

  useEffect(() => {
    setIsVisible(true);
    return () => setIsVisible(false);
  }, []);

  return (
    <div className="min-h-screen pt-32 pb-8">
      <Helmet>
        <title>Dashboard | Smart Mentoring System</title>
      </Helmet>

      {/* Marquee */}
      <div className="fixed top-16 left-0 w-full z-40 bg-white/90 backdrop-blur-xl shadow-md drop-shadow flex items-center">
        <h4 className="hidden lg:block uppercase bg-gradient-to-br from-red-600 to-gray-950 text-white font-semibold px-4 py-2.5 shadow-sm">
          Announcements:
        </h4>
        <NewsMarquee />
      </div>

      <div className="px-3.5">
        <div className={`grid grid-cols-1 md:grid-cols-2 ${isTeacher ? "lg:grid-cols-6" : "lg:grid-cols-6"} gap-5 mb-5`}>
          {/* Teacher-specific stats */}
          {isTeacher && (
            <>
              {isHead && (
                <>
                  <StatCard
                    title="Total Students"
                    value={stats.totalStudents}
                    icon={<FaUserGraduate className="w-6 h-6 text-teal-300" />}
                    isVisible={isVisible}
                  />
                  <StatCard
                    title="Total Mentors"
                    value={stats.totalMentors}
                    icon={<FaUserGraduate className="w-6 h-6 text-teal-300" />}
                    isVisible={isVisible}
                  />
                </>
              )}
              {isMentor &&
                <>
                  <StatCard
                    title="Under Mentorship"
                    value={stats.studentsUnderMentor}
                    icon={<FaUserFriends className="w-6 h-6 text-teal-300" />}
                    isVisible={isVisible}
                  />

                  <StatCard
                    title="SMS Recommendations (30d)"
                    value={stats.lastMonthAIRecommendation}
                    icon={<FaChartLine className="w-5 h-5 text-teal-300" />}
                    isVisible={isVisible}
                  />
                </>
              }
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

        {isMentor &&
          <div className="pb-5">
            <AIRecommendations />
          </div>
        }

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <VBarChart
            data={vBarChartData}
          />
          <HBarChart data={hBarChartData} />
        </div>

        <div className="mt-5">
          <LineChart data={hBarChartData} />
        </div>
      </div>
    </div>
  );
};

export default Dashboard;









// // Reserve Code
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
//   const { isTeacher, isStudent, isMentor, isHead } = useHiddenFeatures();
//   const [isVisible, setIsVisible] = useState(false);
//   const [windowWidth, setWindowWidth] = useState(window.innerWidth);

//   const {
//     user, totalStudentsCount, totalMentorsCount, underMentorshipCount, lastMonthCounselledCount, lastMonthGuardianMeetingsCount,
//     lastMonthOpenDiscussionMessagesSentCount, lastMonthOpenDiscussionMessagesReceivedCount, lastMonthCounselingMessagesSentCount,
//     lastMonthCounselingMessagesReceivedCount, lastMonthMentorRequestsToCounselCount, lastMonthMentorResponsesFromCounselCount,
//   } = useDataFetch();

//   // Handle window resize
//   useEffect(() => {
//     const handleResize = () => {
//       setWindowWidth(window.innerWidth);
//     };

//     window.addEventListener('resize', handleResize);
//     return () => window.removeEventListener('resize', handleResize);
//   }, []);

//   const isMediumLargeScreen = windowWidth >= 768;

//   // Prepare stats based on user role
//   const stats = {
//     // Teacher-specific stats
//     ...(isTeacher && {
//       totalStudents: totalStudentsCount,
//       totalMentors: totalMentorsCount,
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

//   // Prepare counseling data for chart based on user role and screen size
//   const getCounselingData = () => {
//     if (isTeacher) {
//       if (isMediumLargeScreen) {
//         // Medium & Large screens - show all datasets
//         return {
//           labels: [
//             'Course Counselling', ' ',
//             // 'Course Advising', ' ',
//             'Request To Mentor', ' ',
//             'Response From Mentor', ' ',
//             'Guardian Meetings', ' ',
//             'Messages Sent (CC)', ' ',
//             'Messages Received (CC)', ' ',
//             'Messages Sent (OD)', ' ',
//             'Messages Received (OD)',
//           ],
//           datasets: [
//             {
//               label: 'Monthly Activities',
//               data: [
//                 lastMonthCounselledCount, ' ',
//                 // lastMonthCounselledCount, ' ',
//                 lastMonthMentorRequestsToCounselCount, ' ',
//                 lastMonthMentorResponsesFromCounselCount, ' ',
//                 lastMonthGuardianMeetingsCount, ' ',
//                 lastMonthCounselingMessagesSentCount, ' ',
//                 lastMonthCounselingMessagesReceivedCount, ' ',
//                 lastMonthOpenDiscussionMessagesSentCount, ' ',
//                 lastMonthOpenDiscussionMessagesReceivedCount,
//               ],
//               backgroundColor: [
//                 '#60A5FA', null, '#34D399', null, '#FBBF24', null, '#FB923C', null, '#2DD4BF', null, '#818CF8', null,
//               ],
//               borderRadius: 6
//             }
//           ]
//         };
//       } else {
//         // Small screens - show limited datasets
//         return {
//           labels: [
//             'Course Counselling', ' ',
//             // 'Course Advising', ' ',
//             'Request To Mentor', ' ',
//             'Response From Mentor', ' ',
//             'Guardian Meetings',
//           ],
//           datasets: [
//             {
//               label: 'Monthly Activities',
//               data: [
//                 lastMonthCounselledCount, ' ',
//                 // lastMonthCounselledCount, ' ',
//                 lastMonthMentorRequestsToCounselCount, ' ',
//                 lastMonthMentorResponsesFromCounselCount, ' ',
//                 lastMonthGuardianMeetingsCount,
//               ],
//               backgroundColor: [
//                 '#60A5FA', null, '#34D399', null, '#FBBF24', null, '#FB923C', null, '#2DD4BF'
//               ],
//               borderRadius: 6
//             }
//           ]
//         };
//       }
//     } else {
//       // Student data
//       if (isMediumLargeScreen) {
//         return {
//           labels: [
//             'Course Counselling', ' ',
//             'Guardian Meetings', ' ',
//             'Messages Sent (CC)', ' ',
//             'Messages Received (CC)', ' ',
//             'Messages Sent (OD)', ' ',
//             'Messages Received (OD)',
//           ],
//           datasets: [
//             {
//               label: 'Monthly Activities',
//               data: [
//                 lastMonthCounselledCount, ' ',
//                 lastMonthGuardianMeetingsCount, ' ',
//                 lastMonthCounselingMessagesSentCount, ' ',
//                 lastMonthCounselingMessagesReceivedCount, ' ',
//                 lastMonthOpenDiscussionMessagesSentCount, ' ',
//                 lastMonthOpenDiscussionMessagesReceivedCount,
//               ],
//               backgroundColor: [
//                 '#60A5FA', null, '#34D399', null, '#FBBF24', null, '#818CF8', null, '#2DD4BF', null, '#FB923C',
//               ],
//               borderRadius: 6
//             }
//           ]
//         };
//       } else {
//         return {
//           labels: [
//             'Course Counselling', ' ',
//             'Guardian Meetings', ' ',
//             'Messages Received (CC)', ' ',
//             'Messages Received (OD)',
//           ],
//           datasets: [
//             {
//               label: 'Monthly Activities',
//               data: [
//                 lastMonthCounselledCount, ' ',
//                 lastMonthGuardianMeetingsCount, ' ',
//                 lastMonthCounselingMessagesReceivedCount, ' ',
//                 lastMonthOpenDiscussionMessagesReceivedCount,
//               ],
//               backgroundColor: [
//                 '#60A5FA', null, '#34D399', null, '#FBBF24', null, '#818CF8'
//               ],
//               borderRadius: 6
//             }
//           ]
//         };
//       }
//     }
//   };

//   // Line chart data based on user role and screen size
//   const getLineChartData = () => {
//     if (isTeacher) {
//       if (isMediumLargeScreen) {
//         // Medium & Large screens - show all data
//         return [
//           { name: '', sessions: 0 },
//           { name: 'Course Counselling', sessions: [lastMonthCounselledCount] },
//           // { name: 'Course Advising', sessions: [lastMonthCounselledCount] },
//           { name: 'Request To Mentor', sessions: [lastMonthMentorRequestsToCounselCount] },
//           { name: 'Response From Mentor', sessions: [lastMonthMentorResponsesFromCounselCount] },
//           { name: 'Guardian Meetings', sessions: [lastMonthGuardianMeetingsCount] },
//           { name: 'Course Counselling Messages Sent', sessions: [lastMonthCounselingMessagesSentCount] },
//           { name: 'Course Counselling Messages Received', sessions: [lastMonthCounselingMessagesReceivedCount] },
//           { name: 'Open Discussion Messages Sent', sessions: [lastMonthOpenDiscussionMessagesSentCount] },
//           { name: 'Open Discussion Messages Received', sessions: [lastMonthOpenDiscussionMessagesReceivedCount] },
//         ];
//       } else {
//         // Small screens - show limited data
//         return [
//           { name: '', sessions: 0 },
//           { name: 'Course Counselling', sessions: [lastMonthCounselledCount] },
//           // { name: 'Course Advising', sessions: [lastMonthCounselledCount] },
//           { name: 'Request To Mentor', sessions: [lastMonthMentorRequestsToCounselCount] },
//           { name: 'Response From Mentor', sessions: [lastMonthMentorResponsesFromCounselCount] },
//           { name: 'Guardian Meetings', sessions: [lastMonthGuardianMeetingsCount] },
//         ];
//       }
//     } else {
//       // Student data
//       if (isMediumLargeScreen) {
//         return [
//           { name: '', sessions: 0 },
//           { name: 'Course Counselling', sessions: [lastMonthCounselledCount] },
//           { name: 'Guardian Meetings', sessions: [lastMonthGuardianMeetingsCount] },
//           { name: 'Course Counselling Messages Sent', sessions: [lastMonthCounselingMessagesSentCount] },
//           { name: 'Course Counselling Messages Received', sessions: [lastMonthCounselingMessagesReceivedCount] },
//           { name: 'Open Discussion Messages Sent', sessions: [lastMonthOpenDiscussionMessagesSentCount] },
//           { name: 'Open Discussion Messages Received', sessions: [lastMonthOpenDiscussionMessagesReceivedCount] },
//         ];
//       } else {
//         return [
//           { name: '', sessions: 0 },
//           { name: 'Course Counselling', sessions: [lastMonthCounselledCount] },
//           { name: 'Guardian Meetings', sessions: [lastMonthGuardianMeetingsCount] },
//           { name: 'Course Counselling Messages Received', sessions: [lastMonthCounselingMessagesReceivedCount] },
//           { name: 'Open Discussion Messages Received', sessions: [lastMonthOpenDiscussionMessagesReceivedCount] },
//         ];
//       }
//     }
//   };

//   const counselingData = getCounselingData();
//   const lineChartData = getLineChartData();

//   useEffect(() => {
//     setIsVisible(true);
//     return () => setIsVisible(false);
//   }, []);

//   return (
//     <div className="min-h-screen pt-32 pb-8">
//       <Helmet>
//         <title>Dashboard | Smart Mentoring System</title>
//       </Helmet>

//       {/* Marquee */}
//       <div className="fixed top-16 left-0 w-full z-40 bg-white/90 backdrop-blur-xl shadow-md drop-shadow flex items-center">
//         <h4 className="hidden lg:block uppercase bg-gradient-to-br from-red-600 to-gray-950 text-white font-semibold px-4 py-2.5 shadow-sm">
//           Announcements:
//         </h4>
//         <NewsMarquee />
//       </div>

//       <div className="px-3.5">
//         <div className={`grid grid-cols-1 md:grid-cols-2 ${isTeacher ? "lg:grid-cols-5" : "lg:grid-cols-4"} gap-5 mb-8`}>
//           {/* Teacher-specific stats */}
//           {isTeacher && (
//             <>
//               {isHead && (
//                 <>
//                   <StatCard
//                     title="Total Students"
//                     value={stats.totalStudents}
//                     icon={<FaUserGraduate className="w-6 h-6 text-teal-300" />}
//                     isVisible={isVisible}
//                   />
//                   <StatCard
//                     title="Total Mentors"
//                     value={stats.totalMentors}
//                     icon={<FaUserGraduate className="w-6 h-6 text-teal-300" />}
//                     isVisible={isVisible}
//                   />
//                 </>
//               )}
//               {isMentor &&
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
//               {/* <StatCard
//                 title="Course Advising (30d)"
//                 value={stats.lastMonthCounselledStudents}
//                 icon={<FaChartLine className="w-5 h-5 text-teal-300" />}
//                 isVisible={isVisible}
//               /> */}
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

//         {isMentor &&
//           <div className="pt-5">
//             <AIRecommendations />
//           </div>
//         }
//       </div>
//     </div>
//   );
// };

// export default Dashboard;