import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import useAuth from '../../../Hooks/useAuth';
import useAxiosSecure from '../../../Hooks/useAxiosSecure';
import Marquee from 'react-fast-marquee';

const NewsMarquee = () => {
    const { user } = useAuth();
    const axiosSecure = useAxiosSecure();
    const navigate = useNavigate();

    const { data, isLoading, isError, error } = useQuery({
        queryKey: ['announcements'],
        queryFn: async () => {
            try {
                const response = await axiosSecure.get('/announcements');
                return response.data || [];
            } catch (err) {
                throw new Error('Failed to fetch announcements');
            }
        },
        staleTime: 5 * 60 * 1000,
        retry: 2
    });

    // Filter announcements based on user's department matching announcer_department
    const announcements = Array.isArray(data)
        ? data.filter(ann => ann.announcer_department === user?.department)
        : [];

    const handleAnnouncementClick = (announcementId) => {
        navigate(`/dashboard/announcements/${announcementId}`);
    };

    if (isLoading) {
        return (
            <div className="py-2 md:text-lg text-center text-blue-600 font-semibold">
                Loading announcements...
            </div>
        );
    }

    if (isError) {
        return (
            <div className="py-2 md:text-lg text-center text-red-600 font-semibold">
                {error.message || 'Failed to load announcements'}
            </div>
        );
    }

    if (!announcements || announcements.length === 0) {
        return (
            <div className="py-2 md:text-lg text-center font-semibold">
                No announcements available for your department
            </div>
        );
    }

    return (
        <div>
            <Marquee speed={80} gradient={false} pauseOnHover className="py-2 font-semibold">
                <span>•</span>
                {announcements.map((announcement, index) => (
                    <span key={announcement.id || index}>
                        <span
                            onClick={() => handleAnnouncementClick(announcement.id)}
                            className={`mx-5 cursor-pointer 
                                ${announcement.priority === 'urgent' ? 'text-red-600' :
                                    announcement.priority === 'high' ? 'text-blue-600' :
                                        'text-green-700'
                                }`}
                        >
                            <span className='hover:underline md:text-lg'>{announcement.announcement_title}</span>
                            {announcement.created_at && (
                                <span className="text-xs text-black ml-2">
                                    ({new Date(announcement.created_at).toLocaleDateString()})
                                </span>
                            )}
                        </span>
                        {index < announcements.length - 1 && (
                            <span>•</span>
                        )}
                    </span>
                ))}
            </Marquee>
        </div>
    );
};

export default NewsMarquee;
