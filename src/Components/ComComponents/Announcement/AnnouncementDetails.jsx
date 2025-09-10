import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import useAxiosSecure from '../../../Hooks/useAxiosSecure';
import { FiClock, FiAlertTriangle, FiArrowUp, FiArrowDown } from 'react-icons/fi';
import { format } from 'date-fns';
import { Helmet } from 'react-helmet-async';
import { Dot } from 'lucide-react';

const AnnouncementDetails = () => {
    window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
    const { id } = useParams();
    const axiosSecure = useAxiosSecure();

    const { data: announcement, isLoading, isError, error } = useQuery({
        queryKey: ['announcement', id],
        queryFn: async () => {
            try {
                const response = await axiosSecure.get(`/announcements/${id}`);
                return response.data;
            } catch (err) {
                throw new Error('Failed to fetch announcement details');
            }
        }
    });

    const getMostRecentTime = () => {
        const created = new Date(announcement?.created_at);
        const updated = new Date(announcement?.updated_at);

        if (announcement?.updated_at && updated > created) {
            return {
                // label: 'Last Updated',
                value: format(updated, 'MMMM d, yyyy - h:mm a'),
            };
        }
        return {
            // label: 'Created At',
            value: format(created, 'MMMM d, yyyy - h:mm a'),
        };
    };

    const getPriorityBadge = () => {
        switch (announcement?.priority) {
            case 'urgent':
                return {
                    bg: 'bg-red-50 border-red-200',
                    text: 'text-red-800',
                    icon: <FiAlertTriangle className="mr-1" />
                };
            case 'high':
                return {
                    bg: 'bg-blue-50 border-blue-200',
                    text: 'text-blue-800',
                    icon: <FiArrowUp className="mr-1" />
                };
            default:
                return {
                    bg: 'bg-green-50 border-green-300',
                    text: 'text-green-800',
                    icon: <FiArrowDown className="mr-1" />
                };
        }
    };

    if (isLoading) {
        return (
            <div className="flex justify-center items-center min-h-screen">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-600"></div>
            </div>
        );
    }

    if (isError) {
        return (
            <div className="flex justify-center items-center min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
                <div className="max-w-md p-8 bg-white rounded-xl shadow-lg text-center">
                    <div className="text-red-500 mb-4">
                        <FiAlertTriangle className="inline-block text-4xl" />
                    </div>
                    <h3 className="text-xl font-semibold text-gray-800 mb-2">Error Loading Announcement</h3>
                    <p className="text-gray-600 mb-6">{error.message}</p>
                    <button
                        onClick={() => window.location.reload()}
                        className="px-6 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg transition-colors duration-300"
                    >
                        Retry
                    </button>
                </div>
            </div>
        );
    }

    if (!announcement) {
        return (
            <div className="flex justify-center items-center min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
                <div className="max-w-md p-8 bg-white rounded-xl shadow-lg text-center">
                    <h3 className="text-xl font-semibold mb-2">Announcement Not Found</h3>
                    <p className="text-gray-600 mb-6">The requested announcement could not be found.</p>
                </div>
            </div>
        );
    }

    const priorityBadge = getPriorityBadge();
    const recentTime = getMostRecentTime();

    return (
        <div className="min-h-screen pt-16 pb-8">
            <Helmet>
                <title>Announcement Details | Smart Mentoring System</title>
            </Helmet>
            
            <h2 className={`text-xl md:text-2xl font-bold mb-4 md:mb-8 text-center ${priorityBadge.bg} p-1 shadow-md`}>
                Details of this Announcement
            </h2>

            <div className="max-w-6xl mx-auto px-3">
                <div className="bg-white rounded-xl shadow-[4px_4px_4px_4px_#bebebe,-8px_-8px_8px_8px_#ffffff] overflow-hidden">
                    {/* Header Section */}
                    <div className={`p-5 border-b ${priorityBadge.bg}`}>
                        <h1 className="text-lg lg:text-2xl font-bold mb-3 leading-tight">
                            {announcement.announcement_title}
                        </h1>
                        <div className="flex flex-wrap items-center text-sm capitalize">
                            <span className="font-semibold mr-2">Announced:</span>
                            <span className='font-medium'>{announcement.announcer_name}</span>
                            <span ><Dot /></span>
                            <span className='font-medium'>{announcement.announcer_designation}</span>
                            <span ><Dot /></span>
                            <span className='font-medium'>{announcement.announcer_department}</span>
                        </div>
                        <div className="flex flex-row justify-between items-center gap-3 mt-3">
                            {announcement.priority && (
                                <div>
                                    <span className={`inline-flex items-center px-1 md:px-3 py-1 text-xs font-semibold rounded-full capitalize 
                                ${announcement.priority === 'urgent' ? 'bg-red-100 text-red-700' :
                                            announcement.priority === 'high' ? 'bg-blue-100 text-blue-700' :
                                                'bg-green-100 text-green-700'
                                        }`}>
                                        {priorityBadge.icon}
                                        {announcement.priority} Priority
                                    </span>
                                </div>
                            )}
                            <span className="inline-flex items-center text-sm font-medium">
                                <FiClock className="mr-1" />
                                {recentTime.value}
                                {/* {recentTime.label}: {recentTime.value} */}
                            </span>
                        </div>
                    </div>

                    {/* Content Section */}
                    <div className="p-5 md:p-7">
                        <div className="prose max-w-none text-gray-950 text-sm lg:text-base">
                            <h4>Announcement Details:</h4>
                            <div className="whitespace-pre-line leading-relaxed">
                                {announcement.announcement_text}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AnnouncementDetails;
