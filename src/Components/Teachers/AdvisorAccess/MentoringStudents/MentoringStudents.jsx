import { useState, useMemo } from 'react';
import { Helmet } from 'react-helmet-async';
import { FaSearch } from 'react-icons/fa';
import { useNavigate, useOutletContext } from 'react-router-dom';
import SearchBar from '../../../../Shared/SearchBar/SearchBar';

const MentoringStudents = () => {
    const [searchTerm, setSearchTerm] = useState('');
    const navigate = useNavigate();
    const { allStudents = [] } = useOutletContext();

    const filteredStudents = useMemo(() => {
        if (!searchTerm) return allStudents;
        const term = searchTerm.toLowerCase();
        return allStudents.filter(student =>
            student.user_id?.toLowerCase().includes(term) ||
            student.first_name?.toLowerCase().includes(term) ||
            student.last_name?.toLowerCase().includes(term) ||
            `${student.first_name} ${student.last_name}`.toLowerCase().includes(term)
        );
    }, [allStudents, searchTerm]);

    const handleRowClick = (studentId) => {
        navigate(`student-monitoring/${studentId}`);
    };

    return (
        <div className="bg-white p-4 rounded-lg customized-shadow">
            <Helmet>
                <title>Mentoring Students | Advisor Access | Smart Mentoring System</title>
            </Helmet>

            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-4 gap-3">
                <h2 className="text-lg font-semibold">Mentoring Student List</h2>

                <SearchBar
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search by ID or name..."
                    width="w-full md:w-56"
                    focusWidth="w-full md:w-72"
                />
                
                {/* <div className="relative w-full md:max-w-xs">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center cursor-pointer">
                        <FaSearch className="text-gray-600" />
                    </div>
                    <input
                        type="text"
                        className="block w-full pl-10 pr-3 py-2 border border-gray-500 rounded-lg leading-5 bg-gray-50 placeholder-black focus:outline-none focus:ring-1 focus:ring-teal-600 focus:border-teal-600"
                        placeholder="Search by ID or name..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div> */}
            </div>

            {filteredStudents.length === 0 ? (
                <div className="text-center py-8">
                    {searchTerm ? 'No matching students found' : 'No students assigned for mentoring'}
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <div className="max-h-[70vh] overflow-y-auto relative">
                        <table className="min-w-full divide-y divide-gray-200 whitespace-nowrap border">
                            <thead className="bg-gradient-to-b from-teal-900 to-gray-950 text-sm text-white text-left font-bold tracking-wider uppercase sticky top-0 z-10">
                                <tr>
                                    <th className="px-6 py-3">SL</th>
                                    <th className="px-6 py-3">ID</th>
                                    <th className="px-6 py-3">Name</th>
                                    <th className="px-6 py-3">Email</th>
                                    <th className="px-6 py-3">Mobile</th>
                                    <th className="px-6 py-3">Semester</th>
                                    <th className="px-6 py-3">CGPA</th>
                                    <th className="px-6 py-3">Course Token</th>
                                    <th className="px-6 py-3">Credits</th>
                                    <th className="px-6 py-3">Proctor</th>
                                    <th className="px-6 py-3">Dues</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200 text-sm">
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
    );
};

export default MentoringStudents;

