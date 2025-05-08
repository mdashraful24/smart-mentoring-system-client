import { Helmet } from 'react-helmet-async';
import { useParams, useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaUserGraduate, FaBook, FaChartLine, FaMoneyBillWave, FaUserShield, FaKey, FaCalendarAlt, FaEnvelope, FaPhone } from 'react-icons/fa';

const StudentMonitoring = () => {
    const { studentId } = useParams();
    const navigate = useNavigate();

    // Mock data - in a real app, you would fetch this data based on the studentId
    const studentData = {
        id: studentId,
        name: studentId === '004220005171001' ? 'Ms. Datarul Alom' :
            studentId === '004220005171002' ? 'Ms. Tabassum Zahara' : 'Joffimoy Debnath',
        cgpa: studentId === '004220005171001' ? 2.7 :
            studentId === '004220005171002' ? 2.54 : 3.63,
        creditsCompleted: studentId === '004220005171001' ? 86 :
            studentId === '004220005171002' ? 68 : 86,
        dueAmount: studentId === '004220005171001' ? 87375 :
            studentId === '004220005171002' ? 25500 : 13400,
        hasProctor: 'No',
        courseToken: studentId === '004220005171001' ? 86 :
            studentId === '004220005171002' ? 71 : 86,
        tokenExpire: '2026-06-30',
        email: studentId === '004220005171001' ? 'alom22205171001@diu.edu.bd' :
            studentId === '004220005171002' ? 'zahara22205171002@diu.edu.bd' : 'debnath22205171003@diu.edu.bd',
        mobile: studentId === '004220005171001' ? '017852' :
            studentId === '004220005171002' ? '016372' : '016607',
        department: 'Computer Science and Engineering',
        semester: 'Summer 2023',
        advisor: 'Dr. Mohammad Rahman',
        lastMeeting: '2023-06-15',
        nextMeeting: '2023-07-20',
        attendance: '85%',
        performance: 'Satisfactory',
        financialStatus: 'Partial Due',
        courses: [
            { code: 'CSE101', title: 'Introduction to Computer Science', grade: 'A-' },
            { code: 'CSE203', title: 'Data Structures', grade: 'B+' },
            { code: 'MAT201', title: 'Discrete Mathematics', grade: 'B' },
        ]
    };

    return (
        <div className='pt-16 pb-8 bg-gray-50 min-h-screen'>
            <Helmet>
                <title>{studentData.name} | Student Monitoring</title>
            </Helmet>

            <div className='w-11/12 mx-auto'>
                {/* Back button and title */}
                <div className="flex items-center mb-6">
                    <button
                        onClick={() => navigate(-1)}
                        className="flex items-center text-blue-600 hover:text-blue-800 mr-4"
                    >
                        <FaArrowLeft className="mr-2" />
                        Back
                    </button>
                    <h2 className="text-xl md:text-2xl font-bold text-teal-800">
                        Student Monitoring: {studentData.name}
                    </h2>
                </div>

                {/* Student Summary Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                    <div className="bg-white p-4 rounded-lg shadow border-l-4 border-indigo-500">
                        <div className="flex items-center">
                            <FaUserGraduate className="text-indigo-500 text-xl mr-3" />
                            <div>
                                <h3 className="text-gray-600 text-sm">Student ID</h3>
                                <p className="font-semibold">{studentData.id}</p>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white p-4 rounded-lg shadow border-l-4 border-blue-500">
                        <div className="flex items-center">
                            <FaBook className="text-blue-500 text-xl mr-3" />
                            <div>
                                <h3 className="text-gray-600 text-sm">Department</h3>
                                <p className="font-semibold">{studentData.department}</p>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white p-4 rounded-lg shadow border-l-4 border-green-500">
                        <div className="flex items-center">
                            <FaChartLine className="text-green-500 text-xl mr-3" />
                            <div>
                                <h3 className="text-gray-600 text-sm">CGPA</h3>
                                <p className="font-semibold">{studentData.cgpa}</p>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white p-4 rounded-lg shadow border-l-4 border-purple-500">
                        <div className="flex items-center">
                            <FaMoneyBillWave className="text-purple-500 text-xl mr-3" />
                            <div>
                                <h3 className="text-gray-600 text-sm">Financial Status</h3>
                                <p className="font-semibold">{studentData.financialStatus}</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Main Content */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Left Column - Basic Info */}
                    <div className="lg:col-span-1">
                        <div className="bg-white p-4 rounded-lg shadow mb-6">
                            <h3 className="text-lg font-semibold text-gray-700 mb-4 border-b pb-2">Basic Information</h3>
                            <div className="space-y-4">
                                <div className="flex items-start">
                                    <FaUserGraduate className="text-gray-500 mt-1 mr-3" />
                                    <div>
                                        <h4 className="text-gray-600 text-sm">Full Name</h4>
                                        <p className="font-medium">{studentData.name}</p>
                                    </div>
                                </div>
                                <div className="flex items-start">
                                    <FaEnvelope className="text-gray-500 mt-1 mr-3" />
                                    <div>
                                        <h4 className="text-gray-600 text-sm">Email</h4>
                                        <p className="font-medium">{studentData.email}</p>
                                    </div>
                                </div>
                                <div className="flex items-start">
                                    <FaPhone className="text-gray-500 mt-1 mr-3" />
                                    <div>
                                        <h4 className="text-gray-600 text-sm">Mobile</h4>
                                        <p className="font-medium">{studentData.mobile}</p>
                                    </div>
                                </div>
                                <div className="flex items-start">
                                    <FaUserShield className="text-gray-500 mt-1 mr-3" />
                                    <div>
                                        <h4 className="text-gray-600 text-sm">Advisor</h4>
                                        <p className="font-medium">{studentData.advisor}</p>
                                    </div>
                                </div>
                                <div className="flex items-start">
                                    <FaKey className="text-gray-500 mt-1 mr-3" />
                                    <div>
                                        <h4 className="text-gray-600 text-sm">Course Token</h4>
                                        <p className="font-medium">{studentData.courseToken}</p>
                                    </div>
                                </div>
                                <div className="flex items-start">
                                    <FaCalendarAlt className="text-gray-500 mt-1 mr-3" />
                                    <div>
                                        <h4 className="text-gray-600 text-sm">Token Expires</h4>
                                        <p className="font-medium">{studentData.tokenExpire}</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Meeting Info */}
                        <div className="bg-white p-4 rounded-lg shadow">
                            <h3 className="text-lg font-semibold text-gray-700 mb-4 border-b pb-2">Meeting Information</h3>
                            <div className="space-y-4">
                                <div>
                                    <h4 className="text-gray-600 text-sm">Last Meeting</h4>
                                    <p className="font-medium">{studentData.lastMeeting}</p>
                                </div>
                                <div>
                                    <h4 className="text-gray-600 text-sm">Next Meeting</h4>
                                    <p className="font-medium text-blue-600">{studentData.nextMeeting}</p>
                                </div>
                                <div>
                                    <h4 className="text-gray-600 text-sm">Attendance</h4>
                                    <p className="font-medium">{studentData.attendance}</p>
                                </div>
                                <div>
                                    <h4 className="text-gray-600 text-sm">Performance</h4>
                                    <p className="font-medium">{studentData.performance}</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Right Column - Academic Details */}
                    <div className="lg:col-span-2">
                        {/* Academic Summary */}
                        <div className="bg-white p-4 rounded-lg shadow mb-6">
                            <h3 className="text-lg font-semibold text-gray-700 mb-4 border-b pb-2">Academic Summary</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                                <div>
                                    <h4 className="text-gray-600 text-sm">Credits Completed</h4>
                                    <p className="font-medium text-xl">{studentData.creditsCompleted}</p>
                                </div>
                                <div>
                                    <h4 className="text-gray-600 text-sm">Current Semester</h4>
                                    <p className="font-medium text-xl">{studentData.semester}</p>
                                </div>
                                <div>
                                    <h4 className="text-gray-600 text-sm">Proctor Assigned</h4>
                                    <p className="font-medium text-xl">{studentData.hasProctor}</p>
                                </div>
                                <div>
                                    <h4 className="text-gray-600 text-sm">Due Amount</h4>
                                    <p className="font-medium text-xl">৳{studentData.dueAmount}</p>
                                </div>
                            </div>
                        </div>

                        {/* Current Courses */}
                        <div className="bg-white p-4 rounded-lg shadow mb-6">
                            <h3 className="text-lg font-semibold text-gray-700 mb-4 border-b pb-2">Current Courses</h3>
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200">
                                    <thead className="bg-gray-50">
                                        <tr>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Course Code</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Course Title</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Grade</th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-gray-200">
                                        {studentData.courses.map((course, index) => (
                                            <tr key={index}>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">{course.code}</td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm">{course.title}</td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold">{course.grade}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <button className="bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg shadow transition-colors">
                                Schedule Meeting
                            </button>
                            <button className="bg-green-600 hover:bg-green-700 text-white py-2 px-4 rounded-lg shadow transition-colors">
                                Add Note
                            </button>
                            <button className="bg-purple-600 hover:bg-purple-700 text-white py-2 px-4 rounded-lg shadow transition-colors">
                                View Full History
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default StudentMonitoring;