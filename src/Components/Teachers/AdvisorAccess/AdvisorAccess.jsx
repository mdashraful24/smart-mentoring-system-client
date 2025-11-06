import { useNavigate, useLocation, Outlet } from 'react-router-dom';
import { FaChalkboardTeacher, FaUserShield, FaCalendarAlt, FaRobot } from 'react-icons/fa';
import { FaUserGroup } from "react-icons/fa6";
import useDataFetch from '../../../Hooks/useDataFetch';

const AdvisorAccess = ({ allStudents = [], isLoading, isError }) => {
    const { unreadGroupMessagesCount, totalPendingCourseTeacherRequestsCount } = useDataFetch();
    const navigate = useNavigate();
    const location = useLocation();

    // Determine active tab based on current route
    const getActiveTab = () => {
        const path = location.pathname;
        if (path.includes('course-teacher')) return 'courseTeacher';
        if (path.includes('proctor-office')) return 'proctorOffice';
        if (path.includes('next-meetings')) return 'nextMeeting';
        if (path.includes('ai-recommendations')) return 'aiRecommendations';
        if (path.includes('my-mentoring-group')) return 'mentorGroup';
        if (path.includes('student-monitoring')) return 'mentoring';
        return 'mentoring'; // Default tab
    };

    const activeTab = getActiveTab();

    const handleNavigation = (path, tab) => {
        navigate(path);
    };

    return (
        <div className='pt-16 pb-8 min-h-screen'>
            {/* Title */}
            <h2 className="text-xl md:text-2xl font-bold text-teal-800 mb-5 text-center bg-teal-50 p-1 shadow-md">
                Advisor Access
            </h2>

            <div className='px-3 lg:px-4'>
                {isLoading ? (
                    <div className="flex flex-col items-center justify-center py-64 lg:py-80">
                        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-700"></div>
                    </div>
                ) : isError ? (
                    <div className="flex justify-center items-center py-20">
                        <div className="text-red-500">Error loading student data. Please try again.</div>
                    </div>
                ) : (
                    <>
                        {/* Navigation Buttons */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 mb-6">
                            <button
                                onClick={() => handleNavigation('', 'mentoring')}
                                className={`flex items-center justify-center p-2.5 font-medium shadow rounded-md transition-all duration-300 
                                    ${activeTab === 'mentoring'
                                        ? 'bg-teal-100 border border-teal-500 customized-shadow'
                                        : 'bg-white hover:bg-teal-50 shadow-hover border hover:border-teal-100'}`}
                            >
                                <FaCalendarAlt className="mr-2" />
                                <span>Mentoring Students</span>
                            </button>

                            <button
                                onClick={() => handleNavigation('course-teacher', 'courseTeacher')}
                                className={`relative flex items-center justify-center p-2.5 font-medium shadow rounded-md transition-all duration-300 
                                    ${activeTab === 'courseTeacher'
                                        ? 'bg-teal-100 border border-teal-500 customized-shadow'
                                        : 'bg-white hover:bg-teal-50 shadow-hover border hover:border-teal-100'}`}
                            >
                                <FaUserShield className="mr-2" />
                                <span>Requests From Course Teacher</span>
                                {totalPendingCourseTeacherRequestsCount > 0 && (
                                    <span className="absolute -top-0.5 -right-0.5">
                                        <div className="w-4 h-4 bg-gradient-to-r from-red-500 to-red-600 rounded-full shadow-lg"></div>
                                        <div className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-gradient-to-r from-red-500 to-red-600 rounded-full opacity-75 animate-ping"></div>
                                        {/* {totalPendingCourseTeacherRequestsCount > 9 ? "9+" : totalPendingCourseTeacherRequestsCount} */}
                                    </span>
                                )}
                            </button>

                            <button
                                onClick={() => handleNavigation('proctor-office', 'proctorOffice')}
                                className={`flex items-center justify-center p-2.5 font-medium shadow rounded-md transition-all duration-300 
                                    ${activeTab === 'proctorOffice'
                                        ? 'bg-teal-100 border border-teal-500 customized-shadow'
                                        : 'bg-white hover:bg-teal-50 shadow-hover border hover:border-teal-100'}`}
                            >
                                <FaChalkboardTeacher className="mr-2" />
                                <span>Requests From Proctor Office</span>
                            </button>

                            <button
                                onClick={() => handleNavigation('next-meetings', 'nextMeeting')}
                                className={`flex items-center justify-center p-2.5 font-medium shadow rounded-md transition-all duration-300 
                                    ${activeTab === 'nextMeeting'
                                        ? 'bg-teal-100 border border-teal-500 customized-shadow'
                                        : 'bg-white hover:bg-teal-50 shadow-hover border hover:border-teal-100'}`}
                            >
                                <FaCalendarAlt className="mr-2" />
                                <span>Student Next Meetings</span>
                            </button>

                            <button
                                onClick={() => handleNavigation('ai-recommendations', 'aiRecommendations')}
                                className={`relative flex items-center justify-center p-2.5 font-medium shadow rounded-md transition-all duration-300 
                                    ${activeTab === 'aiRecommendations'
                                        ? 'bg-teal-100 border border-teal-500 customized-shadow'
                                        : 'bg-white hover:bg-teal-50 shadow-hover border hover:border-teal-100'}`}
                            >
                                <FaRobot className="mr-2" />
                                <span>AI Recommendation</span>
                                {/* {totalUnreadRequestFromMentorCount > 0 && (
                                    <span className="absolute -top-0.5 -right-0.5">
                                        <div className="w-4 h-4 bg-gradient-to-r from-red-500 to-red-600 rounded-full shadow-lg"></div>
                                        <div className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-gradient-to-r from-red-500 to-red-600 rounded-full opacity-75 animate-ping"></div>
                                    </span>
                                )} */}
                            </button>

                            {/* Mentor Group */}
                            <button
                                onClick={() => handleNavigation('my-mentoring-group', 'mentorGroup')}
                                className={`relative flex items-center justify-center p-2.5 font-medium shadow rounded-md transition-all duration-300 
                                    ${activeTab === 'mentorGroup'
                                        ? 'bg-teal-100 border border-teal-500 customized-shadow'
                                        : 'bg-white hover:bg-teal-50 shadow-hover border hover:border-teal-100'}`}
                            >
                                <FaUserGroup className="mr-2" />
                                <span>Mentor Group</span>
                                {unreadGroupMessagesCount > 0 && (
                                    <span className="absolute -top-0.5 -right-0.5">
                                        <div className="w-4 h-4 bg-gradient-to-r from-red-500 to-red-600 rounded-full shadow-lg"></div>
                                        <div className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-gradient-to-r from-red-500 to-red-600 rounded-full opacity-75 animate-ping"></div>
                                        {/* {unreadGroupMessagesCount > 9 ? "9+" : unreadGroupMessagesCount} */}
                                    </span>
                                )}
                            </button>
                        </div>

                        {/* Content Area */}
                        <div className="min-h-[500px]">
                            <Outlet context={{ allStudents }} />
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

export default AdvisorAccess;














// import { useNavigate, useLocation, Outlet } from 'react-router-dom';
// import { FaChalkboardTeacher, FaUserShield, FaCalendarAlt, FaRobot } from 'react-icons/fa';
// import { FaUserGroup } from "react-icons/fa6";
// import useDataFetch from '../../../Hooks/useDataFetch';
// import { useState, useEffect } from 'react';

// const AdvisorAccess = ({ allStudents = [], isLoading, isError }) => {
//     const { unreadGroupMessagesCount } = useDataFetch();
//     const navigate = useNavigate();
//     const location = useLocation();
//     const [activeTab, setActiveTab] = useState('mentoring');

//     // Determine active tab based on current route
//     useEffect(() => {
//         const path = location.pathname;
//         if (path.includes('course-teacher')) setActiveTab('courseTeacher');
//         else if (path.includes('proctor-office')) setActiveTab('proctorOffice');
//         else if (path.includes('next-meetings')) setActiveTab('nextMeeting');
//         else if (path.includes('ai-recommendations')) setActiveTab('aiRecommendations');
//         else if (path.includes('my-mentoring-group')) setActiveTab('mentorGroup');
//         else if (path.includes('student-monitoring')) setActiveTab('mentoring');
//         else setActiveTab('mentoring');
//     }, [location.pathname]);

//     // Scroll to top when tab changes (except for mentoring which stays at top)
//     useEffect(() => {
//         if (activeTab !== 'mentoring') {
//             const timer = setTimeout(() => {
//                 const contentElement = document.getElementById('advisor-content');
//                 if (contentElement) {
//                     const offset = window.innerWidth >= 1024 ? 140 : 80;
//                     window.scrollTo({
//                         top: contentElement.offsetTop - offset,
//                         behavior: "smooth",
//                     });
//                 }
//             }, 200);
//             return () => clearTimeout(timer);
//         }
//     }, [activeTab]);

//     const handleNavigation = (path, tab) => {
//         if (path) {
//             navigate(path);
//         }
//         setActiveTab(tab);

//         // For mentoring tab, scroll to top immediately
//         if (tab === 'mentoring') {
//             window.scrollTo({ top: 0, behavior: "smooth" });
//         }
//     };

//     return (
//         <div className='pt-16 pb-8 min-h-screen'>
//             {/* Title */}
//             <h2 className="text-xl md:text-2xl font-bold text-teal-800 mb-5 text-center bg-teal-50 p-1 shadow-md">
//                 Advisor Access
//             </h2>

//             <div className='px-3 lg:px-4'>
//                 {isLoading ? (
//                     <div className="flex flex-col items-center justify-center py-64 lg:py-80">
//                         <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-700"></div>
//                     </div>
//                 ) : isError ? (
//                     <div className="flex justify-center items-center py-20">
//                         <div className="text-red-500">Error loading student data. Please try again.</div>
//                     </div>
//                 ) : (
//                     <>
//                         {/* Navigation Buttons */}
//                         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-5 mb-6">
//                             {/* ... buttons remain the same ... */}
//                             <button
//                                 onClick={() => handleNavigation('', 'mentoring')}
//                                 className={`flex items-center justify-center p-2.5 font-medium shadow rounded-md transition-all duration-300
//                                     ${activeTab === 'mentoring'
//                                         ? 'bg-teal-100 border border-teal-500 customized-shadow'
//                                         : 'bg-white hover:bg-teal-50 shadow-hover border hover:border-teal-100'}`}
//                             >
//                                 <FaCalendarAlt className="mr-2" />
//                                 <span>Mentoring Students</span>
//                             </button>

//                             <button
//                                 onClick={() => handleNavigation('course-teacher', 'courseTeacher')}
//                                 className={`flex items-center justify-center p-2.5 font-medium shadow rounded-md transition-all duration-300
//                                     ${activeTab === 'courseTeacher'
//                                         ? 'bg-teal-100 border border-teal-500 customized-shadow'
//                                         : 'bg-white hover:bg-teal-50 shadow-hover border hover:border-teal-100'}`}
//                             >
//                                 <FaUserShield className="mr-2" />
//                                 <span>Requests From Course Teacher</span>
//                             </button>

//                             <button
//                                 onClick={() => handleNavigation('proctor-office', 'proctorOffice')}
//                                 className={`flex items-center justify-center p-2.5 font-medium shadow rounded-md transition-all duration-300
//                                     ${activeTab === 'proctorOffice'
//                                         ? 'bg-teal-100 border border-teal-500 customized-shadow'
//                                         : 'bg-white hover:bg-teal-50 shadow-hover border hover:border-teal-100'}`}
//                             >
//                                 <FaChalkboardTeacher className="mr-2" />
//                                 <span>Requests From Proctor Office</span>
//                             </button>

//                             <button
//                                 onClick={() => handleNavigation('next-meetings', 'nextMeeting')}
//                                 className={`flex items-center justify-center p-2.5 font-medium shadow rounded-md transition-all duration-300
//                                     ${activeTab === 'nextMeeting'
//                                         ? 'bg-teal-100 border border-teal-500 customized-shadow'
//                                         : 'bg-white hover:bg-teal-50 shadow-hover border hover:border-teal-100'}`}
//                             >
//                                 <FaCalendarAlt className="mr-2" />
//                                 <span>Student Next Meetings</span>
//                             </button>

//                             <button
//                                 onClick={() => handleNavigation('ai-recommendations', 'aiRecommendations')}
//                                 className={`flex items-center justify-center p-2.5 font-medium shadow rounded-md transition-all duration-300
//                                     ${activeTab === 'aiRecommendations'
//                                         ? 'bg-teal-100 border border-teal-500 customized-shadow'
//                                         : 'bg-white hover:bg-teal-50 shadow-hover border hover:border-teal-100'}`}
//                             >
//                                 <FaRobot className="mr-2" />
//                                 <span>AI Recommendation</span>
//                                 {unreadGroupMessagesCount > 0 && (
//                                     <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">
//                                         {unreadGroupMessagesCount}
//                                     </span>
//                                 )}
//                             </button>

//                             <button
//                                 onClick={() => handleNavigation('my-mentoring-group', 'mentorGroup')}
//                                 className={`relative flex items-center justify-center p-2.5 font-medium shadow rounded-md transition-all duration-300
//                                     ${activeTab === 'mentorGroup'
//                                         ? 'bg-teal-100 border border-teal-500 customized-shadow'
//                                         : 'bg-white hover:bg-teal-50 shadow-hover border hover:border-teal-100'}`}
//                             >
//                                 <FaUserGroup className="mr-2" />
//                                 <span>Mentor Group</span>
//                                 {unreadGroupMessagesCount > 0 && (
//                                     <span className="absolute -top-1 -right-1 bg-red-500 text-white text-sm font-bold rounded-full h-5 w-5 flex items-center justify-center">
//                                         {unreadGroupMessagesCount > 9 ? '9+' : unreadGroupMessagesCount}
//                                     </span>
//                                 )}
//                             </button>
//                         </div>

//                         {/* Content Area with ID for scrolling */}
//                         <div id="advisor-content" className="min-h-[500px]">
//                             <Outlet context={{ allStudents }} />
//                         </div>
//                     </>
//                 )}
//             </div>
//         </div>
//     );
// };

// export default AdvisorAccess;