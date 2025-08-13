import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import useAuth from '../../../../../Hooks/useAuth';
import useAxiosSecure from '../../../../../Hooks/useAxiosSecure';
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

    // Filter announcements based on user role and sort by most recent timestamp (created_at or updated_at)
    const announcements = Array.isArray(data)
        ? (user?.role === 'teacher'
            ? data.filter(ann => ann.announcer_role === 'teacher')
            : data.filter(ann => ann.announcer_role !== 'teacher')
        ).sort((a, b) => {
            // Get the most recent timestamp for each announcement
            const aRecent = new Date(Math.max(
                new Date(a.created_at).getTime(),
                new Date(a.updated_at || 0).getTime()
            ));
            const bRecent = new Date(Math.max(
                new Date(b.created_at).getTime(),
                new Date(b.updated_at || 0).getTime()
            ));

            // Sort in descending order (newest first)
            return bRecent - aRecent;
        })
        : [];

    const handleAnnouncementClick = (announcementId) => {
        navigate(`/dashboard/announcements/${announcementId}`);
    };

    if (isLoading) {
        return (
            <div className="py-2 text-center text-blue-600 font-semibold">
                Loading announcements...
            </div>
        );
    }

    if (isError) {
        return (
            <div className="py-2 text-center text-red-600 font-semibold">
                {error.message || 'Failed to load announcements'}
            </div>
        );
    }

    if (!announcements || announcements.length === 0) {
        return (
            <div className="py-2 text-center font-semibold">
                No announcements available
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
                            className={`mx-5 cursor-pointer hover:underline 
                                ${announcement.priority === 'urgent' ? 'text-red-600' :
                                    announcement.priority === 'high' ? 'text-blue-600' :
                                        'text-green-600'
                                }`}
                        >
                            {announcement.announcement_title}
                        </span>
                        {index < announcements.length - 1 && (
                            <span>•</span>
                        )}
                    </span>
                ))}
                {/* <span>•</span> */}
            </Marquee>
        </div>
    );
};

export default NewsMarquee;





// import { useQuery } from '@tanstack/react-query';
// import useAuth from '../../../../../Hooks/useAuth';
// import useAxiosSecure from '../../../../../Hooks/useAxiosSecure';
// import Marquee from 'react-fast-marquee';

// const NewsMarquee = () => {
//     const { user } = useAuth();
//     const axiosSecure = useAxiosSecure();

//     const { data = [], isLoading, isError, error } = useQuery({
//         queryKey: ['announcements'],
//         queryFn: async () => {
//             try {
//                 const response = await axiosSecure.get('/announcements');
//                 return response.data || [];
//             } catch (err) {
//                 throw new Error('Failed to fetch announcements');
//             }
//         },
//         staleTime: 5 * 60 * 1000,
//         retry: 2
//     });

//     // Filter and sort announcements based on user role
//     const announcements = Array.isArray(data)
//         ? (user?.role === 'teacher'
//             ? data.filter(ann => ann.announcer_role === 'teacher')
//             : data.filter(ann => ann.announcer_role !== 'teacher')
//         ).sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
//         : [];

//     if (isLoading) {
//         return (
//             <div className="py-2 text-center text-blue-600 font-semibold">
//                 Loading announcements...
//             </div>
//         );
//     }

//     if (isError) {
//         return (
//             <div className="py-2 text-center text-red-600 font-semibold">
//                 {error.message || 'Failed to load announcements'}
//             </div>
//         );
//     }

//     if (announcements.length === 0) {
//         return (
//             <div className="py-2 text-center font-semibold">
//                 No announcements available
//             </div>
//         );
//     }

//     return (
//         <div>
//             <Marquee speed={80} gradient={false} pauseOnHover className="py-2 font-semibold">
//                 {announcements.map((announcement, index) => (
//                     <span key={announcement.id || index}>
//                         <span className={`mx-8 ${announcement.priority === 'urgent' ? 'text-teal-700' :
//                             announcement.priority === 'high' ? 'text-blue-600' : ''
//                             }`}>
//                             {announcement.announcement_title}
//                             {announcement.created_at && (
//                                 <span className="text-xs ml-2">
//                                     ({new Date(announcement.created_at).toLocaleDateString()})
//                                 </span>
//                             )}
//                         </span>
//                         {index < announcements.length - 1 && (
//                             <span className="mx-8">•</span>
//                         )}
//                     </span>
//                 ))}
//             </Marquee>
//         </div>
//     );
// };

// export default NewsMarquee;