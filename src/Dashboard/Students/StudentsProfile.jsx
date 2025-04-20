import { useQuery } from '@tanstack/react-query';
import { Tooltip } from 'react-tooltip';
import { useParams } from 'react-router-dom';
import { useContext } from 'react';
import { AuthContext } from '../../Providers/AuthProviders';

const StudentsProfile = () => {
    const { id } = useParams();
    const { user } = useContext(AuthContext);

    // Fetch student data using useQuery
    const { data: student, isLoading, isError, error } = useQuery({
        queryKey: ['student', id], // Unique key for this query
        queryFn: async () => {
            const response = await fetch(`/api/students/${id}`);
            if (!response.ok) {
                throw new Error('Failed to fetch student data');
            }
            return response.json();
        }
    });

    if (isLoading) {
        return <div className="pt-20 pb-10 px-5 text-center">Loading student profile...</div>;
    }

    if (isError) {
        return <div className="pt-20 pb-10 px-5 text-center text-red-500">Error: {error.message}</div>;
    }

    if (!student) {
        return <div className="pt-20 pb-10 px-5 text-center">No student data found</div>;
    }

    // Format the date for display
    const formattedDateOfBirth = student.date_of_birth
        ? new Date(student.date_of_birth).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        })
        : 'Not specified';

    return (
        <div className='pt-20 pb-10 px-5'>
            <div className="max-w-4xl mx-auto bg-white rounded-xl shadow-md overflow-hidden">
                {/* Header with profile image and basic info */}
                <div className="md:flex justify-center">
                    <div className="md:flex-shrink-0 p-4 md:p-6 flex justify-center">
                        <div className="relative">
                            <img
                                className="h-48 w-48 rounded-full object-cover border-4 border-indigo-100 shadow-lg"
                                src={student.imageUrl || "https://randomuser.me/api/portraits/men/32.jpg"}
                                alt={`${student.nick_name}`}
                            />
                            {student.nick_name && (
                                <div className="absolute -bottom-2 left-0 right-0 text-center">
                                    <span
                                        className="inline-block px-3 py-1 text-sm font-semibold bg-teal-700 text-white rounded-full shadow-md cursor-pointer"
                                        data-tooltip-id="nickname-tooltip"
                                        data-tooltip-content="Nickname"
                                    >
                                        {student.nick_name}
                                    </span>
                                    <Tooltip
                                        id="nickname-tooltip"
                                        place="bottom"
                                        effect="solid"
                                    />
                                </div>
                            )}
                        </div>
                    </div>
                    <div className="p-4 md:p-8">
                        <div className="uppercase tracking-wide text-sm text-teal-700 font-semibold">
                            {student.student_level} • {student.department}
                        </div>
                        <h1 className="block mt-1 text-2xl leading-tight font-medium text-gray-900">
                            {student.nick_name}
                        </h1>
                        <div className="mt-2 text-gray-600">
                            <p className="flex items-center">
                                <svg className="h-5 w-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                                    <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z" />
                                    <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z" />
                                </svg>
                                {student.email || 'Email not provided'}
                            </p>
                            <p className="flex items-center mt-1">
                                <svg className="h-5 w-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                                    <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" />
                                </svg>
                                {student.present_mobile}
                            </p>
                            <div className="flex flex-col md:flex-row items-center mt-3 gap-3">
                                <div className="flex space-x-3">
                                    <span className="px-2 py-1 text-xs font-semibold rounded-full bg-indigo-100 text-indigo-800">
                                        ID: STU-{student.id.toString().padStart(4, '0')}
                                    </span>
                                    <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                                        {student.semester}
                                    </span>
                                </div>
                                <div className="flex space-x-3">
                                    <span className="px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">
                                        Blood: {student.blood_group}
                                    </span>
                                    <span className="px-2 py-1 text-xs font-semibold rounded-full bg-purple-100 text-purple-800">
                                        {student.gender}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Detailed information sections */}
                <div className="p-5 grid md:grid-cols-2 gap-6">
                    {/* Personal Information */}
                    <div className="bg-gray-50 p-6 rounded-lg">
                        <h2 className="text-lg font-semibold text-gray-800 border-b pb-2 mb-4">Personal Information</h2>
                        <div className="space-y-4">
                            <div>
                                <h3 className="text-sm font-medium text-gray-500">Date of Birth</h3>
                                <p className="text-gray-800">{formattedDateOfBirth}</p>
                            </div>
                            <div>
                                <h3 className="text-sm font-medium text-gray-500">Gender</h3>
                                <p className="text-gray-800">{student.gender}</p>
                            </div>
                            <div>
                                <h3 className="text-sm font-medium text-gray-500">Marital Status</h3>
                                <p className="text-gray-800">{student.marital_status}</p>
                            </div>
                            <div>
                                <h3 className="text-sm font-medium text-gray-500">Religion</h3>
                                <p className="text-gray-800">{student.religion}</p>
                            </div>
                            <div>
                                <h3 className="text-sm font-medium text-gray-500">Nationality</h3>
                                <p className="text-gray-800">{student.nationality}</p>
                            </div>
                            <div>
                                <h3 className="text-sm font-medium text-gray-500">Social Network ID</h3>
                                <p className="text-gray-800">{student.social_network_id || 'Not provided'}</p>
                            </div>
                        </div>
                    </div>

                    {/* Family Information */}
                    <div className="bg-gray-50 p-6 rounded-lg">
                        <h2 className="text-lg font-semibold text-gray-800 border-b pb-2 mb-4">Family Information</h2>
                        <div className="space-y-4">
                            <div>
                                <h3 className="text-sm font-medium text-gray-500">Father</h3>
                                <p className="text-gray-800">{student.fathers_name}</p>
                                <p className="text-sm text-gray-600">{student.fathers_number}</p>
                            </div>
                            <div>
                                <h3 className="text-sm font-medium text-gray-500">Mother</h3>
                                <p className="text-gray-800">{student.mothers_name}</p>
                                <p className="text-sm text-gray-600">{student.mothers_number}</p>
                            </div>
                            <div>
                                <h3 className="text-sm font-medium text-gray-500">Local Guardian</h3>
                                <p className="text-gray-800">{student.local_guardian_name}</p>
                                <p className="text-sm text-gray-600">{student.local_guardian_number}</p>
                            </div>
                        </div>
                    </div>

                    {/* Address Information */}
                    <div className="bg-gray-50 p-6 rounded-lg">
                        <h2 className="text-lg font-semibold text-gray-800 border-b pb-2 mb-4">Address Information</h2>
                        <div className="space-y-4">
                            <div>
                                <h3 className="text-sm font-medium text-gray-500">Present Address</h3>
                                <p className="text-gray-800">{student.present_address}</p>
                            </div>
                            <div>
                                <h3 className="text-sm font-medium text-gray-500">Permanent Address</h3>
                                <p className="text-gray-800">{student.permanent_address}</p>
                            </div>
                        </div>
                    </div>

                    {/* Documents */}
                    <div className="bg-gray-50 p-6 rounded-lg">
                        <h2 className="text-lg font-semibold text-gray-800 border-b pb-2 mb-4">Documents</h2>
                        <div className="space-y-4">
                            <div>
                                <h3 className="text-sm font-medium text-gray-500">NID/Birth Certificate</h3>
                                {student.nid_image_url ? (
                                    <a
                                        href={student.nid_image_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-indigo-600 hover:text-indigo-800 underline"
                                    >
                                        View Document
                                    </a>
                                ) : (
                                    <p className="text-gray-500 italic">Not uploaded</p>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default StudentsProfile;