import { Tooltip } from 'react-tooltip';

const StudentsProfile = () => {
    // Fake student data with all requested fields
    const student = {
        firstName: "Alex",
        lastName: "Johnson",
        nickName: "AJ",
        id: "STU-2023-045",
        email: "alex.johnson@university.edu",
        role: "Undergraduate Student",
        phone: "+1 (555) 987-6543",
        presentMobile: "+1 (555) 987-6543",
        imageUrl: "https://randomuser.me/api/portraits/men/32.jpg",
        nidImage: "https://example.com/nid.jpg",
        department: "Computer Science",
        semester: "4th Semester",
        fathersName: "Michael Johnson",
        fathersNumber: "+1 (555) 123-4567",
        mothersName: "Sarah Johnson",
        mothersNumber: "+1 (555) 234-5678",
        localGuardianName: "David Wilson",
        localGuardianNumber: "+1 (555) 345-6789",
        bloodGroup: "B+",
        gender: "Male",
        dateOfBirth: "May 15, 2002",
        presentAddress: "123 University Ave, Campus Town",
        permanentAddress: "456 Family Home, Hometown",
        maritalStatus: "Single",
        religion: "Christianity",
        nationality: "American",
        socialNetworkId: "@alexjohnson"
    };

    return (
        <div className='pt-20 pb-10 px-5'>
            <div className="max-w-4xl mx-auto bg-white rounded-xl shadow-md overflow-hidden">
                {/* Header with profile image and basic info */}
                <div className="md:flex justify-center">
                    <div className="md:flex-shrink-0 p-4 md:p-6 flex justify-center">
                        <div className="relative">
                            <img
                                className="h-48 w-48 rounded-full object-cover border-4 border-indigo-100 shadow-lg"
                                src={student.imageUrl}
                                alt={`${student.firstName} ${student.lastName}`}
                            />
                            {student.nickName && (
                                <div className="absolute -bottom-2 left-0 right-0 text-center">
                                    <span
                                        className="inline-block px-3 py-1 text-sm font-semibold bg-teal-700 text-white rounded-full shadow-md cursor-pointer"
                                        data-tooltip-id="nickname-tooltip"
                                        data-tooltip-content={`Nickname`}
                                        // data-tooltip-content={`Nickname: ${student.nickName}`}
                                    >
                                        {student.nickName}
                                    </span>
                                    <Tooltip
                                        id="nickname-tooltip"
                                        place="bottom"
                                        effect="solid"
                                        // className="z-50"
                                    />
                                </div>
                            )}
                        </div>
                    </div>
                    <div className="p-4 md:p-8">
                        <div className="uppercase tracking-wide text-sm text-teal-700 font-semibold">
                            {student.role} • {student.department}
                        </div>
                        <h1 className="block mt-1 text-2xl leading-tight font-medium text-gray-900">
                            {student.firstName} {student.lastName}
                        </h1>
                        <div className="mt-2 text-gray-600">
                            <p className="flex items-center">
                                <svg className="h-5 w-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                                    <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z" />
                                    <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z" />
                                </svg>
                                {student.email}
                            </p>
                            <p className="flex items-center mt-1">
                                <svg className="h-5 w-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                                    <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" />
                                </svg>
                                {student.presentMobile}
                            </p>
                            <div className="flex flex-col md:flex-row items-center mt-3 gap-3">
                                <div className="flex space-x-3">
                                    <span className="px-2 py-1 text-xs font-semibold rounded-full bg-indigo-100 text-indigo-800">
                                        ID: {student.id}
                                    </span>
                                    <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                                        {student.semester}
                                    </span>
                                </div>
                                <div className="flex space-x-3">
                                    <span className="px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">
                                        Blood: {student.bloodGroup}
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
                                <p className="text-gray-800">{student.dateOfBirth}</p>
                            </div>
                            <div>
                                <h3 className="text-sm font-medium text-gray-500">Gender</h3>
                                <p className="text-gray-800">{student.gender}</p>
                            </div>
                            <div>
                                <h3 className="text-sm font-medium text-gray-500">Marital Status</h3>
                                <p className="text-gray-800">{student.maritalStatus}</p>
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
                                <p className="text-gray-800">{student.socialNetworkId || 'Not provided'}</p>
                            </div>
                        </div>
                    </div>

                    {/* Family Information */}
                    <div className="bg-gray-50 p-6 rounded-lg">
                        <h2 className="text-lg font-semibold text-gray-800 border-b pb-2 mb-4">Family Information</h2>
                        <div className="space-y-4">
                            <div>
                                <h3 className="text-sm font-medium text-gray-500">Father</h3>
                                <p className="text-gray-800">{student.fathersName}</p>
                                <p className="text-sm text-gray-600">{student.fathersNumber}</p>
                            </div>
                            <div>
                                <h3 className="text-sm font-medium text-gray-500">Mother</h3>
                                <p className="text-gray-800">{student.mothersName}</p>
                                <p className="text-sm text-gray-600">{student.mothersNumber}</p>
                            </div>
                            <div>
                                <h3 className="text-sm font-medium text-gray-500">Local Guardian</h3>
                                <p className="text-gray-800">{student.localGuardianName}</p>
                                <p className="text-sm text-gray-600">{student.localGuardianNumber}</p>
                            </div>
                        </div>
                    </div>

                    {/* Address Information */}
                    <div className="bg-gray-50 p-6 rounded-lg">
                        <h2 className="text-lg font-semibold text-gray-800 border-b pb-2 mb-4">Address Information</h2>
                        <div className="space-y-4">
                            <div>
                                <h3 className="text-sm font-medium text-gray-500">Present Address</h3>
                                <p className="text-gray-800">{student.presentAddress}</p>
                            </div>
                            <div>
                                <h3 className="text-sm font-medium text-gray-500">Permanent Address</h3>
                                <p className="text-gray-800">{student.permanentAddress}</p>
                            </div>
                        </div>
                    </div>

                    {/* Documents */}
                    <div className="bg-gray-50 p-6 rounded-lg">
                        <h2 className="text-lg font-semibold text-gray-800 border-b pb-2 mb-4">Documents</h2>
                        <div className="space-y-4">
                            <div>
                                <h3 className="text-sm font-medium text-gray-500">NID/Birth Certificate</h3>
                                {student.nidImage ? (
                                    <a
                                        href={student.nidImage}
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

                {/* Footer with action buttons */}
                {/* <div className="bg-gray-50 px-5 py-4 border-t flex justify-end space-x-3">
                    <button className="px-4 py-2 text-sm text-teal-700 hover:text-teal-800 font-medium">
                        Edit Profile
                    </button>
                    <button className="px-4 py-2 bg-teal-800 text-white text-sm font-medium rounded-md hover:bg-teal-900">
                        Download Profile
                    </button>
                </div> */}
            </div>
        </div>
    );
};

export default StudentsProfile;