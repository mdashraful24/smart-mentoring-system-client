import { Helmet } from 'react-helmet-async';
import { useContext, useState, useMemo, useRef } from 'react';
import { FaUserGraduate, FaChalkboardTeacher, FaUserShield, FaCalendarAlt, FaSearch, FaRobot, FaTimes, FaChevronDown, FaChevronUp } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import useAxiosPublic from '../../../Hooks/useAxiosPublic';
import { AuthContext } from '../../../Providers/AuthProviders';
import NextMeetings from './NextMeetings/NextMeetings';
import CourseTeacher from './CourseTeacher/CourseTeacher';
import ProctorOffice from './ProctorOffice/ProctorOffice';
import SummaryDropdown from './SummaryDropdown';
import aiRecommendationsData from '../../../data/ai-recommendations.json';

const AdvisorAccess = () => {
    const { user } = useContext(AuthContext);
    const axiosSecure = useAxiosPublic();
    const [activeTab, setActiveTab] = useState('mentoring');
    const [searchTerm, setSearchTerm] = useState('');
    const [openSections, setOpenSections] = useState({
        courseTeacherRef: false,
        proctorOfficeRef: false,
        nextMeetingRef: false
    });
    const [showAIRecommendations, setShowAIRecommendations] = useState(false);
    const [expandedNotifications, setExpandedNotifications] = useState({});
    const [readNotifications, setReadNotifications] = useState({});
    const navigate = useNavigate();

    // Refs for each section top scrolling
    const reqCourseTeacherRef = useRef(null);
    const reqProctorOfficeRef = useRef(null);
    const stuNextMeetRef = useRef(null);

    // AI Recommendation notifications data
    const [aiRecommendations, setAiRecommendations] = useState(aiRecommendationsData.recommendations);

    // Count unread notifications
    const unreadCount = aiRecommendations.filter(rec => !rec.isRead).length;

    const toggleNotificationExpand = (id) => {
        setExpandedNotifications(prev => ({
            ...prev,
            [id]: !prev[id]
        }));
        
        // Mark as read when expanded
        if (!expandedNotifications[id]) {
            markAsRead(id);
        }
    };

    const markAsRead = (id) => {
        setAiRecommendations(prev => 
            prev.map(rec => 
                rec.id === id ? {...rec, isRead: true} : rec
            )
        );
    };

    const markAllAsRead = () => {
        setAiRecommendations(prev => 
            prev.map(rec => ({...rec, isRead: true}))
        );
    };

    const toggleSection = (section) => {
        setOpenSections(prev => ({
            ...prev,
            [section]: !prev[section]
        }));

        setTimeout(() => {
            let element;
            switch (section) {
                case 'courseTeacherRef':
                    element = reqCourseTeacherRef.current;
                    break;
                case 'proctorOfficeRef':
                    element = reqProctorOfficeRef.current;
                    break;
                case 'nextMeetingRef':
                    element = stuNextMeetRef.current;
                    break;
                default:
                    return;
            }

            if (element) {
                // Responsive offset
                let offset = window.innerWidth >= 1024 ? 140 : 80;

                window.scrollTo({
                    top: element.offsetTop - offset,
                    behavior: "smooth",
                });
            }
        }, 50);
    };

    // First query: Fetch mentor's assigned students
    const {
        data: mentorStudents = [],
        isLoading: isLoadingStudents,
        isError: isErrorStudents
    } = useQuery({
        queryKey: ['mentor-students', user?.email],
        queryFn: async () => {
            const res = await axiosSecure.get(`/students-by-mentor/${user?.email}?email=${user?.email}`);
            return res.data || [];
        },
        enabled: !!user?.email,
        refetchOnWindowFocus: false
    });

    // Second query: Fetch academic data
    const {
        data: academicData = [],
        isLoading: isLoadingAcademic,
        isError: isErrorAcademic
    } = useQuery({
        queryKey: ['academic-data'],
        queryFn: async () => {
            const res = await axiosSecure.get('/demo-result');
            return res.data || [];
        },
        refetchOnWindowFocus: false
    });

    // Combine the data when both queries are successful
    const allStudents = useMemo(() => {
        return mentorStudents.map(student => {
            const studentAcademicData = academicData.find(d => d.id === student.user_id) || {};
            return {
                ...student,
                ...studentAcademicData
            };
        }).sort((a, b) => a.user_id.localeCompare(b.user_id));
    }, [mentorStudents, academicData]);

    // Filter students based on search term
    const filteredStudents = useMemo(() => {
        if (!searchTerm) return allStudents;
        const term = searchTerm.toLowerCase();
        return allStudents.filter(student =>
            student.user_id.toLowerCase().includes(term) ||
            student.first_name.toLowerCase().includes(term) ||
            student.last_name.toLowerCase().includes(term) ||
            `${student.first_name} ${student.last_name}`.toLowerCase().includes(term)
        );
    }, [allStudents, searchTerm]);

    const isLoading = isLoadingStudents || isLoadingAcademic;
    const isError = isErrorStudents || isErrorAcademic;

    const handleRowClick = (studentId) => {
        navigate(`/advisorAccess/student-monitoring/${studentId}`);
    };

    return (
        <div className='pt-16 pb-8 min-h-screen'>
            <Helmet>
                <title>Advisor Access | Smart Mentoring System</title>
            </Helmet>

            {/* Title - Always visible */}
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
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-5 mb-6">
                            <button
                                onClick={() => {
                                    setActiveTab('mentoring');
                                    window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
                                }}
                                className={`flex items-center justify-center p-2 font-medium shadow rounded-md transition-all duration-300 
                                    ${activeTab === 'mentoring'
                                        ? 'bg-teal-100 border border-teal-500 customized-shadow'
                                        : 'bg-white hover:bg-teal-50 shadow-hover border hover:border-teal-100'}`}
                            >
                                <FaCalendarAlt className="mr-2 text-xl" />
                                <span>Monitoring Students</span>
                            </button>

                            <button
                                onClick={() => {
                                    setActiveTab('courseTeacher');
                                    toggleSection('courseTeacherRef');
                                }}
                                className={`flex items-center justify-center p-2 font-medium shadow rounded-md transition-all duration-300 
                                    ${activeTab === 'courseTeacher'
                                        ? 'bg-teal-100 border border-teal-500 customized-shadow'
                                        : 'bg-white hover:bg-teal-50 shadow-hover border hover:border-teal-100'}`}
                            >
                                <FaUserShield className="mr-2 text-xl" />
                                <span>Requests From Course Teacher</span>
                            </button>

                            <button
                                onClick={() => {
                                    setActiveTab('proctorOffice');
                                    toggleSection('proctorOfficeRef');
                                }}
                                className={`flex items-center justify-center p-2 font-medium shadow rounded-md transition-all duration-300 
                                    ${activeTab === 'proctorOffice'
                                        ? 'bg-teal-100 border border-teal-500 customized-shadow'
                                        : 'bg-white hover:bg-teal-50 shadow-hover border hover:border-teal-100'}`}
                            >
                                <FaChalkboardTeacher className="mr-2 text-xl" />
                                <span>Requests From Proctor Office</span>
                            </button>

                            <button
                                onClick={() => {
                                    setActiveTab('nextMeeting');
                                    toggleSection('nextMeetingRef');
                                }}
                                className={`flex items-center justify-center p-2 font-medium shadow rounded-md transition-all duration-300 
                                    ${activeTab === 'nextMeeting'
                                        ? 'bg-teal-100 border border-teal-500 customized-shadow'
                                        : 'bg-white hover:bg-teal-50 shadow-hover border hover:border-teal-100'}`}
                            >
                                <FaCalendarAlt className="mr-2 text-xl" />
                                <span>Student Next Meetings</span>
                            </button>

                            {/* AI Recommendation Button */}
                            <button
                                onClick={() => setShowAIRecommendations(true)}
                                className={`flex items-center justify-center p-2 font-medium shadow rounded-md transition-all duration-300 relative
                                    ${activeTab === 'aiRecommendation'
                                        ? 'bg-teal-100 border border-teal-500 customized-shadow'
                                        : 'bg-white hover:bg-teal-50 shadow-hover border hover:border-teal-100'}`}
                            >
                                <FaRobot className="mr-2 text-xl" />
                                <span>AI Recommendation</span>
                                {unreadCount > 0 && (
                                    <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs font-bold rounded-full h-6 w-6 flex items-center justify-center">
                                        {unreadCount}
                                    </span>
                                )}
                            </button>

                            {/* Summary Cards */}
                            <SummaryDropdown
                                allStudents={allStudents}
                                activeTab={activeTab}
                            />
                        </div>

                        {/* AI Recommendations Modal */}
                        {showAIRecommendations && (
                            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-start justify-end z-50 p-4 pt-20">
                                <div className="bg-white rounded-lg shadow-xl w-full max-w-md max-h-[70vh] overflow-hidden">
                                    <div className="flex justify-between items-center p-4 border-b border-gray-200">
                                        <h3 className="text-lg font-semibold text-teal-800">AI Recommendations</h3>
                                        <div className="flex items-center gap-2">
                                            {unreadCount > 0 && (
                                                <button 
                                                    onClick={markAllAsRead}
                                                    className="text-xs text-teal-600 hover:text-teal-800"
                                                >
                                                    Mark all as read
                                                </button>
                                            )}
                                            <button 
                                                onClick={() => setShowAIRecommendations(false)}
                                                className="text-gray-500 hover:text-gray-700 ml-2"
                                            >
                                                <FaTimes className="text-lg" />
                                            </button>
                                        </div>
                                    </div>
                                    <div className="overflow-y-auto max-h-[60vh]">
                                        {aiRecommendations.length === 0 ? (
                                            <div className="p-4 text-center text-gray-500">
                                                No recommendations at this time
                                            </div>
                                        ) : (
                                            <div className="divide-y divide-gray-100">
                                                {aiRecommendations.map((recommendation) => (
                                                    <div 
                                                        key={recommendation.id} 
                                                        className={`p-3 transition-colors ${recommendation.isRead ? 'bg-white' : 'bg-blue-50'}`}
                                                    >
                                                        <div className="flex justify-between items-start mb-1">
                                                            <span className={`text-xs font-medium px-2 py-1 rounded-full ${
                                                                recommendation.priority === 'high' 
                                                                    ? 'bg-red-100 text-red-800' 
                                                                    : recommendation.priority === 'medium'
                                                                    ? 'bg-yellow-100 text-yellow-800'
                                                                    : 'bg-green-100 text-green-800'
                                                            }`}>
                                                                {recommendation.priority} priority
                                                            </span>
                                                            <span className="text-xs text-gray-500">
                                                                {recommendation.date}
                                                            </span>
                                                        </div>
                                                        
                                                        <h4 className="font-semibold text-gray-800 text-sm">
                                                            {recommendation.studentName} ({recommendation.studentId})
                                                        </h4>
                                                        
                                                        <p className="text-sm text-gray-600 mt-1">
                                                            {expandedNotifications[recommendation.id] 
                                                                ? recommendation.fullMessage 
                                                                : recommendation.shortMessage
                                                            }
                                                        </p>
                                                        
                                                        <div className="flex justify-between items-center mt-2">
                                                            <button 
                                                                className="text-xs text-teal-600 hover:text-teal-800 flex items-center"
                                                                onClick={() => toggleNotificationExpand(recommendation.id)}
                                                            >
                                                                {expandedNotifications[recommendation.id] ? (
                                                                    <>Show less <FaChevronUp className="ml-1" /></>
                                                                ) : (
                                                                    <>View more <FaChevronDown className="ml-1" /></>
                                                                )}
                                                            </button>
                                                            
                                                            <button 
                                                                className="px-2 py-1 bg-teal-600 text-white text-xs rounded hover:bg-teal-700 transition-colors"
                                                                onClick={() => {
                                                                    setShowAIRecommendations(false);
                                                                    navigate(`/advisorAccess/student-monitoring/${recommendation.studentId}`);
                                                                }}
                                                            >
                                                                View Student
                                                            </button>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Content based on active tab */}
                        {/* Monitoring Students */}
                        {activeTab === 'mentoring' && (
                            <div className="bg-white p-4 rounded-lg shadow" ref={stuNextMeetRef}>
                                <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-4 gap-3">
                                    <h2 className="text-lg font-semibold">Mentoring Student List</h2>
                                    <div className="relative w-full md:max-w-xs">
                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center cursor-pointer">
                                            <FaSearch className="text-gray-500" />
                                        </div>
                                        <input
                                            type="text"
                                            className="block w-full pl-10 pr-3 py-2 border border-gray-400 rounded-md leading-5 bg-white placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-teal-600 focus:border-teal-600"
                                            placeholder="Search by ID or name..."
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                        />
                                    </div>
                                </div>

                                {filteredStudents.length === 0 ? (
                                    <div className="text-center py-8 text-gray-500">
                                        {searchTerm ? 'No matching students found' : 'No students assigned for mentoring'}
                                    </div>
                                ) : (
                                    <div className="overflow-x-auto">
                                        <div className="max-h-[500px] overflow-y-auto relative">
                                            <table className="min-w-full divide-y divide-gray-200">
                                                <thead className="bg-gradient-to-b from-teal-900 to-gray-950 text-sm text-white text-left font-bold tracking-wider uppercase sticky top-0 z-10">
                                                    <tr>
                                                        <th className="px-6 py-3">SL</th>
                                                        <th className="px-6 py-3">Student ID</th>
                                                        <th className="px-6 py-3">Name</th>
                                                        <th className="px-6 py-3">Email</th>
                                                        <th className="px-6 py-3">Mobile</th>
                                                        <th className="px-6 py-3">Semester</th>
                                                        <th className="px-6 py-3">CGPA</th>
                                                        <th className="px-6 py-3">Course Token</th>
                                                        <th className="px-6 py-3">Credits</th>
                                                        <th className="px-6 py-3">Proctor</th>
                                                        <th className="px-6 py-3">Due</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="bg-white divide-y divide-gray-200 text-sm whitespace-nowrap">
                                                    {filteredStudents.map((student, index) => (
                                                        <tr
                                                            key={index}
                                                            className="hover:bg-teal-50 cursor-pointer transition-colors"
                                                            onClick={() => handleRowClick(student.user_id)}
                                                        >
                                                            <td className="px-6 py-3">{index + 1}</td>
                                                            <td className="px-6 py-3 text-teal-800 font-semibold">{student.user_id}</td>
                                                            <td className="px-6 py-3">{student.first_name} {student.last_name}</td>
                                                            <td className="px-6 py-3">{student.email}</td>
                                                            <td className="px-6 py-3">{student.phone_number}</td>
                                                            <td className="px-6 py-3">{student.semester}</td>
                                                            <td className="px-6 py-3">{student.cgpa || '3.57'}</td>
                                                            <td className="px-6 py-3">{student.coursetoken || '120'}</td>
                                                            <td className="px-6 py-3">{student.credits || '120'}</td>
                                                            <td className="px-6 py-3">{student.proctor || 'MSR'}</td>
                                                            <td className="px-6 py-3">{student.due || '17700'}</td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Request From Course Teacher */}
                        {activeTab === 'courseTeacher' && (
                            <div ref={reqCourseTeacherRef}>
                                <CourseTeacher />
                            </div>
                        )}

                        {/* Request From Proctor Office */}
                        {activeTab === 'proctorOffice' && (
                            <div ref={reqProctorOfficeRef}>
                                <ProctorOffice />
                            </div>
                        )}

                        {/* Student Next Meetings */}
                        {activeTab === 'nextMeeting' && (
                            <div ref={stuNextMeetRef}>
                                <NextMeetings />
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
};

export default AdvisorAccess;



// import { Helmet } from 'react-helmet-async';
// import { useContext, useState, useMemo } from 'react';
// import { FaUserGraduate, FaChalkboardTeacher, FaUserShield, FaCalendarAlt, FaSearch } from 'react-icons/fa';
// import { useNavigate } from 'react-router-dom';
// import { useQuery } from '@tanstack/react-query';
// import useAxiosPublic from '../../../Hooks/useAxiosPublic';
// import { AuthContext } from '../../../Providers/AuthProviders';
// import NextMeetings from './NextMeetings/NextMeetings';
// import CourseTeacher from './CourseTeacher/CourseTeacher';

// const AdvisorAccess = () => {
//     const { user } = useContext(AuthContext);
//     const axiosSecure = useAxiosPublic();
//     const [activeTab, setActiveTab] = useState('mentoring');
//     const [searchTerm, setSearchTerm] = useState('');
//     const navigate = useNavigate();
//     window.scrollTo({ top: 0, behavior: 'smooth' });

//     // First query: Fetch mentor's assigned students
//     const {
//         data: mentorStudents = [],
//         isLoading: isLoadingStudents,
//         isError: isErrorStudents
//     } = useQuery({
//         queryKey: ['mentor-students', user?.email],
//         queryFn: async () => {
//             const res = await axiosSecure.get(`/students-by-mentor/${user?.email}?email=${user?.email}`);
//             return res.data || [];
//         },
//         enabled: !!user?.email,
//         refetchOnWindowFocus: false
//     });

//     // Second query: Fetch academic data
//     const {
//         data: academicData = [],
//         isLoading: isLoadingAcademic,
//         isError: isErrorAcademic
//     } = useQuery({
//         queryKey: ['academic-data'],
//         queryFn: async () => {
//             const res = await axiosSecure.get('/demo-result');
//             return res.data || [];
//         },
//         refetchOnWindowFocus: false
//     });

//     // Combine the data when both queries are successful
//     const allStudents = useMemo(() => {
//         return mentorStudents.map(student => {
//             const studentAcademicData = academicData.find(d => d.id === student.user_id) || {};
//             return {
//                 ...student,
//                 ...studentAcademicData
//             };
//         }).sort((a, b) => a.user_id.localeCompare(b.user_id));
//     }, [mentorStudents, academicData]);

//     // Filter students based on search term
//     const filteredStudents = useMemo(() => {
//         if (!searchTerm) return allStudents;
//         const term = searchTerm.toLowerCase();
//         return allStudents.filter(student =>
//             student.user_id.toLowerCase().includes(term) ||
//             student.first_name.toLowerCase().includes(term) ||
//             student.last_name.toLowerCase().includes(term) ||
//             `${student.first_name} ${student.last_name}`.toLowerCase().includes(term)
//         );
//     }, [allStudents, searchTerm]);

//     const isLoading = isLoadingStudents || isLoadingAcademic;
//     const isError = isErrorStudents || isErrorAcademic;

//     const handleRowClick = (studentId) => {
//         navigate(`/advisorAccess/student-monitoring/${studentId}`);
//     };

//     return (
//         <div className='pt-16 pb-8 bg-gray-50 min-h-screen'>
//             <Helmet>
//                 <title>Advisor Access | Smart Mentoring System</title>
//             </Helmet>

//             {/* Title - Always visible */}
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
//                         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-6">
//                             <button
//                                 onClick={() => setActiveTab('mentoring')}
//                                 className={`flex items-center justify-center p-2 font-medium shadow transition-all duration-300
//                                     ${activeTab === 'mentoring'
//                                         ? 'bg-teal-100 border border-teal-300 shadow-lg'
//                                         : 'bg-white hover:bg-teal-50 hover:shadow-lg border hover:border-teal-100'}`}
//                             >
//                                 <FaCalendarAlt className="mr-2 text-xl" />
//                                 <span>Monitoring Students</span>
//                             </button>

//                             <button
//                                 onClick={() => setActiveTab('courseTeacher')}
//                                 className={`flex items-center justify-center p-2 font-medium shadow transition-all duration-300
//                                     ${activeTab === 'courseTeacher'
//                                         ? 'bg-teal-100 border border-teal-300 shadow-lg'
//                                         : 'bg-white hover:bg-teal-50 hover:shadow-lg border hover:border-teal-100'}`}
//                             >
//                                 <FaUserShield className="mr-2 text-xl" />
//                                 <span>Requests From Course Teacher</span>
//                             </button>

//                             <button
//                                 onClick={() => setActiveTab('proctorOffice')}
//                                 className={`flex items-center justify-center p-2 font-medium shadow transition-all duration-300
//                                     ${activeTab === 'proctorOffice'
//                                         ? 'bg-teal-100 border border-teal-300 shadow-lg'
//                                         : 'bg-white hover:bg-teal-50 hover:shadow-lg border hover:border-teal-100'}`}
//                             >
//                                 <FaChalkboardTeacher className="mr-2 text-xl" />
//                                 <span>Requests From Proctor Office</span>
//                             </button>

//                             <button
//                                 onClick={() => setActiveTab('nextMeeting')}
//                                 className={`flex items-center justify-center p-2 font-medium shadow transition-all duration-300
//                                     ${activeTab === 'nextMeeting'
//                                         ? 'bg-teal-100 border border-teal-300 shadow-lg'
//                                         : 'bg-white hover:bg-teal-50 hover:shadow-lg border hover:border-teal-100'}`}
//                             >
//                                 <FaCalendarAlt className="mr-2 text-xl" />
//                                 <span>Student Next Meetings</span>
//                             </button>
//                         </div>

//                         {/* Summary Cards */}
//                         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
//                             <div className="flex justify-center items-center gap-2 bg-teal-50 p-2.5 rounded-lg shadow border-l-4 border-teal-800 md:col-span-1 lg:col-span-1">
//                                 <h3 className="font-medium">Total Assigned Students:</h3>
//                                 <p className="font-bold">{allStudents.length}</p>
//                             </div>

//                             <div className="flex justify-center items-center gap-2 bg-teal-50 p-2.5 rounded-lg shadow border-l-4 border-teal-800 md:col-span-1 lg:col-span-1">
//                                 <h3 className="font-medium">Total Mentoring Students:</h3>
//                                 <p className="font-bold">{allStudents.length}</p>
//                             </div>

//                             <div className="flex justify-center items-center gap-2 bg-teal-50 p-2.5 rounded-lg shadow border-l-4 border-teal-800 md:col-span-2 lg:col-span-1">
//                                 <h3 className="hidden md:block font-medium">Total Pass Out/Completed:</h3>
//                                 <h3 className="block md:hidden font-medium">Total Pass Out:</h3>
//                                 <p className="font-bold">N/A</p>
//                             </div>
//                         </div>

//                         {/* Content based on active tab */}
//                         {activeTab === 'mentoring' && (
//                             <div className="bg-white p-4 rounded-lg shadow">
//                                 <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-4 gap-3">
//                                     <h2 className="text-lg font-semibold">Mentoring Student List</h2>
//                                     <div className="relative w-full md:w-64">
//                                         <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
//                                             <FaSearch className="text-gray-500" />
//                                         </div>
//                                         <input
//                                             type="text"
//                                             className="block w-full pl-10 pr-3 py-2 border border-gray-400 rounded-md leading-5 bg-white placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-teal-500"
//                                             placeholder="Search by ID or name..."
//                                             value={searchTerm}
//                                             onChange={(e) => setSearchTerm(e.target.value)}
//                                         />
//                                     </div>
//                                 </div>

//                                 {filteredStudents.length === 0 ? (
//                                     <div className="text-center py-8 text-gray-500">
//                                         {searchTerm ? 'No matching students found' : 'No students assigned for mentoring'}
//                                     </div>
//                                 ) : (
//                                     <div className="overflow-x-auto">
//                                         <div className="max-h-[500px] overflow-y-auto">
//                                             <table className="min-w-full divide-y divide-gray-200">
//                                                 <thead className="bg-teal-800 text-sm text-white text-left font-bold tracking-wider uppercase">
//                                                     <tr>
//                                                         <th className="px-6 py-3">SL</th>
//                                                         <th className="px-6 py-3">Student ID</th>
//                                                         <th className="px-6 py-3">Name</th>
//                                                         <th className="px-6 py-3">Email</th>
//                                                         <th className="px-6 py-3">Mobile</th>
//                                                         <th className="px-6 py-3">Semester</th>
//                                                         <th className="px-6 py-3">CGPA</th>
//                                                         <th className="px-6 py-3">Course Token</th>
//                                                         <th className="px-6 py-3">Credits</th>
//                                                         <th className="px-6 py-3">Proctor</th>
//                                                         <th className="px-6 py-3">Due</th>
//                                                     </tr>
//                                                 </thead>
//                                                 <tbody className="bg-white divide-y divide-gray-200 text-sm whitespace-nowrap">
//                                                     {filteredStudents.map((student, index) => (
//                                                         <tr
//                                                             key={index}
//                                                             className="hover:bg-teal-50 cursor-pointer transition-colors"
//                                                             onClick={() => handleRowClick(student.user_id)}
//                                                         >
//                                                             <td className="px-6 py-3">{index + 1}</td>
//                                                             <td className="px-6 py-3 text-teal-800 font-semibold">{student.user_id}</td>
//                                                             <td className="px-6 py-3">{student.first_name} {student.last_name}</td>
//                                                             <td className="px-6 py-3">{student.email}</td>
//                                                             <td className="px-6 py-3">{student.phone_number}</td>
//                                                             <td className="px-6 py-3">{student.semester}</td>
//                                                             <td className="px-6 py-3">{student.cgpa || 'N/A'}</td>
//                                                             <td className="px-6 py-3">{student.coursetoken || 'N/A'}</td>
//                                                             <td className="px-6 py-3">{student.credits || 'N/A'}</td>
//                                                             <td className="px-6 py-3">{student.proctor || 'N/A'}</td>
//                                                             <td className="px-6 py-3">{student.due || 'N/A'}</td>
//                                                         </tr>
//                                                     ))}
//                                                 </tbody>
//                                             </table>
//                                         </div>
//                                     </div>
//                                 )}
//                             </div>
//                         )}

//                         {activeTab === 'courseTeacher' && (
//                             <CourseTeacher />
//                         )}

//                         {activeTab === 'proctorOffice' && (
//                             <div className="bg-white p-4 rounded-lg shadow">
//                                 <h2 className="text-lg font-semibold text-gray-700 mb-4">Requests from Proctor Office</h2>
//                                 <p className="text-gray-600">Content for proctor office requests will appear here.</p>
//                             </div>
//                         )}

//                         {/* Student Next Meetings */}
//                         {activeTab === 'nextMeeting' && (
//                             <NextMeetings />
//                         )}
//                     </>
//                 )}
//             </div>
//         </div>
//     );
// };

// export default AdvisorAccess;