import { Helmet } from 'react-helmet-async';
import { useState } from 'react';
import {
    FaUserGraduate,
    FaChalkboardTeacher,
    FaUserShield,
    FaCalendarAlt
} from 'react-icons/fa';

const AdvisorAccess = () => {
    const [activeTab, setActiveTab] = useState('mentoring');

    return (
        <div className='pt-16 pb-8 bg-gray-50 min-h-screen'>
            <Helmet>
                <title>Advisor Access | Smart Mentoring System</title>
            </Helmet>

            {/* Title */}
            <h2 className="text-xl md:text-2xl font-bold text-teal-800 mb-5 text-center bg-teal-50 p-3 shadow-md">
                Advisor Access
            </h2>

            <div className='w-11/12 mx-auto'>
                {/* Navigation Buttons */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-0 mb-6">
                    <button
                        onClick={() => setActiveTab('registered')}
                        className={`flex items-center justify-center p-2.5 shadow-md transition-all duration-300 
                            ${activeTab === 'registered'
                                ? 'bg-indigo-600 text-white'
                            : 'bg-white font-semibold text-indigo-700 hover:bg-indigo-100 hover:shadow-xl border hover:border-indigo-100'}`}
                    >
                        <FaUserGraduate className="mr-2 text-xl" />
                        <span>Registered Students</span>
                    </button>

                    <button
                        onClick={() => setActiveTab('proctorOffice')}
                        className={`flex items-center justify-center p-2.5 shadow-md transition-all duration-300 
                            ${activeTab === 'proctorOffice'
                                ? 'bg-purple-600 text-white'
                            : 'bg-white font-semibold text-purple-700 hover:bg-purple-100 hover:shadow-xl border hover:border-purple-100'}`}
                    >
                        <FaUserShield className="mr-2 text-xl" />
                        <span>Requests Form Course Teacher</span>
                    </button>

                    <button
                        onClick={() => setActiveTab('courseTeacher')}
                        className={`flex items-center justify-center p-2.5 shadow-md transition-all duration-300 
                            ${activeTab === 'courseTeacher'
                            ? 'bg-teal-600 text-white'
                            : 'bg-white font-semibold text-teal-700 hover:bg-teal-100 hover:shadow-xl border hover:border-teal-100'}`}
                    >
                        <FaChalkboardTeacher className="mr-2 text-xl" />
                        <span>Requests Form Proctor Office</span>
                    </button>

                    <button
                        onClick={() => setActiveTab('nextMeeting')}
                        className={`flex items-center justify-center p-2.5 shadow-md transition-all duration-300 
                            ${activeTab === 'nextMeeting'
                            ? 'bg-blue-600 text-white'
                            : 'bg-white font-semibold text-blue-700 hover:bg-blue-100 hover:shadow-xl border hover:border-blue-100'}`}
                    >
                        <FaCalendarAlt className="mr-2 text-xl" />
                        <span>Student Next Meetings</span>
                    </button>
                </div>

                {/* Summary Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                    <div className="flex items-center gap-2 bg-teal-50 p-3 rounded-lg shadow border-l-4 border-indigo-500">
                        <h3 className="text-gray-600 font-medium">Total Assigned Students:</h3>
                        <p className="font-bold text-indigo-600">25</p>
                    </div>
                    <div className="flex items-center gap-2 bg-teal-50 p-3 rounded-lg shadow border-l-4 border-blue-500">
                        <h3 className="text-gray-600 font-medium">Total Students for Mentoring:</h3>
                        <p className="font-bold text-blue-600">25</p>
                    </div>
                    <div className="flex items-center gap-2 bg-teal-50 p-3 rounded-lg shadow border-l-4 border-purple-500">
                        <h3 className="text-gray-600 font-medium">Total Pass Out/Completed:</h3>
                        <p className="font-bold text-purple-600">5</p>
                    </div>
                </div>

                {/* Content based on active tab */}
                {activeTab === 'mentoring' && (
                    <div className="bg-white p-4 rounded-lg shadow">
                        <h2 className="text-lg font-semibold text-gray-700 mb-4">Mentoring Student List</h2>

                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-teal-600">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Student ID</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Name</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">CGPA</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Credit Completed</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">DUE</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Proctor</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Course Token</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Expire</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Email</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Mobile</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                    {/* Student 1 */}
                                    <tr>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm">004220005171...</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm">Ms. Datarul Alom</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm">2.7</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm">86</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm">87375</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm">No</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm">86</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm">2026-06-30</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm">alom22205171001@diu.edu.bd</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm">017852</td>
                                    </tr>

                                    {/* Student 2 */}
                                    <tr>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm">004220005171...</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm">Ms. Tabassum Zahara</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm">2.54</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm">68</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm">25500</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm">No</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm">71</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm">2026-06-30</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm">zahara22205171002@diu.edu.bd</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm">016372</td>
                                    </tr>

                                    {/* Add more students as needed */}
                                    <tr>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm">004220005171...</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm">Joffimoy Debnath</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm">3.63</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm">86</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm">13400</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm">No</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm">86</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm">2026-06-30</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm">debnath22205171003@diu.edu.bd</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm">016607</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* You can add similar content blocks for other tabs */}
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
            </div>
        </div>
    );
};

export default AdvisorAccess;