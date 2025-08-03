import { Helmet } from 'react-helmet-async';
import { useContext, useState } from 'react';
import { FaUserGraduate, FaChalkboardTeacher, FaUserShield, FaCalendarAlt } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import useAxiosPublic from '../../../Hooks/useAxiosPublic';
import { AuthContext } from '../../../Providers/AuthProviders';

const AdvisorAccess = () => {
    window.scrollTo(0, 0);
    const { user } = useContext(AuthContext);
    const axiosSecure = useAxiosPublic();
    const [activeTab, setActiveTab] = useState('mentoring');
    const navigate = useNavigate();

    // Immediately show loading state while fetching data
    const [isLoading, setIsLoading] = useState(true);
    const [isError, setIsError] = useState(false);
    const [students, setStudents] = useState([]);

    // Fetch data in parallel
    useQuery({
        queryKey: ['mentor-students', user?.user_id],
        queryFn: async () => {
            try {
                setIsLoading(true);
                setIsError(false);

                // Fetch both endpoints in parallel
                const [usersRes, demoRes] = await Promise.all([
                    // 1. Get mentor's assigned students from /users
                    axiosSecure.get('/users'),
                    // 2. Get academic data from /demo-result
                    axiosSecure.get('/demo-result')
                ]);

                // Process the data
                const mentorStudents = usersRes.data.filter(
                    student => student.role === 'student' &&
                        student.mentor_id === parseInt(user?.user_id)
                );

                // 3. Combine the data
                const combinedData = mentorStudents.map(student => {
                    const academicData = demoRes.data.find(d => d.id === student.user_id) || {};
                    return {
                        ...student,
                        // This will override any matching fields from student
                        ...academicData
                    };
                    // Sort by student ID
                }).sort((a, b) => a.user_id.localeCompare(b.user_id));

                setStudents(combinedData);
                return combinedData;
            } catch (error) {
                console.error("Error fetching data:", error);
                setIsError(true);
                return [];
            } finally {
                setIsLoading(false);
            }
        },
        enabled: !!user?.user_id,
        refetchOnWindowFocus: false
    });

    const handleRowClick = (studentId) => {
        navigate(`/advisorAccess/student-monitoring/${studentId}`);
    };

    return (
        <div className='pt-16 pb-8 bg-gray-50 min-h-screen'>
            <Helmet>
                <title>Advisor Access | Smart Mentoring System</title>
            </Helmet>

            {/* Title - Always visible */}
            <h2 className="text-xl md:text-2xl font-bold text-teal-800 mb-5 text-center bg-teal-50 p-1 shadow-md">
                Advisor Access
            </h2>

            <div className='px-3 lg:px-4'>
                {isLoading ? (
                    <div className="flex flex-col items-center justify-center py-40">
                        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-600"></div>
                        {/* <p className="mt-3">Loading student data...</p> */}
                    </div>
                ) : isError ? (
                    <div className="flex justify-center items-center py-20">
                        <div className="text-red-500">Error loading student data. Please try again.</div>
                    </div>
                ) : (
                    <>
                        {/* Navigation Buttons */}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 lg:gap-0 mb-6">
                            <button
                                onClick={() => setActiveTab('mentoring')}
                                className={`flex items-center justify-center p-2.5 shadow-md transition-all duration-300 
                                    ${activeTab === 'mentoring'
                                        ? 'bg-teal-100 font-semibold shadow-xl'
                                        : 'bg-white font-semibold text-teal-700 hover:bg-teal-100 hover:shadow-xl border hover:border-teal-100'}`}
                            >
                                <FaCalendarAlt className="mr-2 text-xl" />
                                <span>Monitoring Table</span>
                            </button>
                            
                            <button
                                onClick={() => setActiveTab('registered')}
                                className={`flex items-center justify-center p-2.5 shadow-md transition-all duration-300 
                                    ${activeTab === 'registered'
                                        ? 'bg-indigo-100 font-semibold shadow-xl'
                                        : 'bg-white font-semibold text-indigo-700 hover:bg-indigo-100 hover:shadow-xl border hover:border-indigo-100'}`}
                            >
                                <FaUserGraduate className="mr-2 text-xl" />
                                <span>Registered Students</span>
                            </button>

                            <button
                                onClick={() => setActiveTab('proctorOffice')}
                                className={`flex items-center justify-center p-2.5 shadow-md transition-all duration-300 
                                    ${activeTab === 'proctorOffice'
                                        ? 'bg-purple-100 font-semibold shadow-xl'
                                        : 'bg-white font-semibold text-purple-700 hover:bg-purple-100 hover:shadow-xl border hover:border-purple-100'}`}
                            >
                                <FaUserShield className="mr-2 text-xl" />
                                <span>Requests From Course Teacher</span>
                            </button>

                            <button
                                onClick={() => setActiveTab('courseTeacher')}
                                className={`flex items-center justify-center p-2.5 shadow-md transition-all duration-300 
                                    ${activeTab === 'courseTeacher'
                                        ? 'bg-teal-100 font-semibold shadow-xl'
                                        : 'bg-white font-semibold text-teal-700 hover:bg-teal-100 hover:shadow-xl border hover:border-teal-100'}`}
                            >
                                <FaChalkboardTeacher className="mr-2 text-xl" />
                                <span>Requests From Proctor Office</span>
                            </button>

                            <button
                                onClick={() => setActiveTab('nextMeeting')}
                                className={`flex items-center justify-center p-2.5 shadow-md transition-all duration-300 
                                    ${activeTab === 'nextMeeting'
                                        ? 'bg-blue-100 font-semibold shadow-xl'
                                        : 'bg-white font-semibold text-blue-700 hover:bg-blue-100 hover:shadow-xl border hover:border-blue-100'}`}
                            >
                                <FaCalendarAlt className="mr-2 text-xl" />
                                <span>Student Next Meetings</span>
                            </button>
                        </div>

                        {/* Summary Cards */}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
                            <div className="flex justify-center items-center gap-2 bg-teal-50 p-3 rounded-lg shadow border-l-4 border-indigo-500 md:col-span-1 lg:col-span-1">
                                <h3 className="text-gray-600 font-medium">Total Assigned Students:</h3>
                                <p className="font-bold text-indigo-600">{students.length}</p>
                            </div>

                            <div className="flex justify-center items-center gap-2 bg-teal-50 p-3 rounded-lg shadow border-l-4 border-blue-500 md:col-span-1 lg:col-span-1">
                                <h3 className="text-gray-600 font-medium">Total Students for Mentoring:</h3>
                                <p className="font-bold text-blue-600">{students.length}</p>
                            </div>

                            <div className="flex justify-center items-center gap-2 bg-teal-50 p-3 rounded-lg shadow border-l-4 border-purple-500 md:col-span-2 lg:col-span-1">
                                <h3 className="text-gray-600 font-medium">Total Pass Out/Completed:</h3>
                                <p className="font-bold text-purple-600">0</p>
                            </div>
                        </div>

                        {/* Content based on active tab */}
                        {activeTab === 'mentoring' && (
                            <div className="bg-white p-4 rounded-lg shadow">
                                <h2 className="text-lg font-semibold mb-4">Mentoring Student List</h2>

                                {students.length === 0 ? (
                                    <div className="text-center py-8 text-gray-500">
                                        No students assigned for mentoring
                                    </div>
                                ) : (
                                    <div className="overflow-x-auto">
                                        <table className="min-w-full divide-y divide-gray-200">
                                            <thead className="bg-teal-600 font-bold text-white">
                                                <tr>
                                                    <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">SL</th>
                                                    <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">Student ID</th>
                                                    <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">Name</th>
                                                    <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">CGPA</th>
                                                    <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">Credits</th>
                                                    <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">DUE</th>
                                                    <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">Proctor</th>
                                                    <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">Course Token</th>
                                                    <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">Email</th>
                                                    <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">Mobile</th>
                                                </tr>
                                            </thead>
                                            <tbody className="bg-white divide-y divide-gray-200">
                                                {students.map((student, index) => (
                                                    <tr
                                                        key={index}
                                                        className="hover:bg-teal-50 cursor-pointer transition-colors"
                                                        onClick={() => handleRowClick(student.user_id)}
                                                    >
                                                        <td className="px-6 py-3 whitespace-nowrap text-sm">{index + 1}</td>
                                                        <td className="px-6 py-3 whitespace-nowrap text-sm">{student.user_id}</td>
                                                        <td className="px-6 py-3 whitespace-nowrap text-sm">{student.first_name} {student.last_name}</td>
                                                        <td className="px-6 py-3 whitespace-nowrap text-sm">{student.cgpa || 'N/A'}</td>
                                                        <td className="px-6 py-3 whitespace-nowrap text-sm">{student.credits || 'N/A'}</td>
                                                        <td className="px-6 py-3 whitespace-nowrap text-sm">{student.due || 'N/A'}</td>
                                                        <td className="px-6 py-3 whitespace-nowrap text-sm">{student.proctor || 'N/A'}</td>
                                                        <td className="px-6 py-3 whitespace-nowrap text-sm">{student.coursetoken || 'N/A'}</td>
                                                        <td className="px-6 py-3 whitespace-nowrap text-sm">{student.email}</td>
                                                        <td className="px-6 py-3 whitespace-nowrap text-sm">{student.phone_number}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>
                        )}

                        {activeTab === 'registered' && (
                            <div className="bg-white p-4 rounded-lg shadow">
                                <h2 className="text-lg font-semibold text-gray-700 mb-4">Registered Students</h2>
                                <p className="text-gray-600">Content for registered students will appear here.</p>
                            </div>
                        )}

                        {activeTab === 'courseTeacher' && (
                            <div className="bg-white p-4 rounded-lg shadow">
                                <h2 className="text-lg font-semibold text-gray-700 mb-4">Requests from Course Teachers</h2>
                                <p className="text-gray-600">Content for course teacher requests will appear here.</p>
                            </div>
                        )}

                        {activeTab === 'proctorOffice' && (
                            <div className="bg-white p-4 rounded-lg shadow">
                                <h2 className="text-lg font-semibold text-gray-700 mb-4">Requests from Proctor Office</h2>
                                <p className="text-gray-600">Content for proctor office requests will appear here.</p>
                            </div>
                        )}

                        {activeTab === 'nextMeeting' && (
                            <div className="bg-white p-4 rounded-lg shadow">
                                <h2 className="text-lg font-semibold text-gray-700 mb-4">Student Next Meetings</h2>
                                <p className="text-gray-600">Content for student next meetings will appear here.</p>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
};

export default AdvisorAccess;