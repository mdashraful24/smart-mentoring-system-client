import { useContext } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AuthContext } from '../../../Providers/AuthProviders';
import useAxiosSecure from '../../../Hooks/useAxiosSecure';
import AdvisorAccess from './AdvisorAccess';

const AdvisorAccessWrapper = () => {
    const { user } = useContext(AuthContext);
    const axiosSecure = useAxiosSecure();

    const { data: mentorStudents = [], isLoading: isLoadingStudents, isError: isErrorStudents } = useQuery({
        queryKey: ['mentor-students', user?.email],
        queryFn: async () => {
            const res = await axiosSecure.get(`/students-by-mentor/${user?.email}?email=${user?.email}`);
            return res.data || [];
        },
        enabled: !!user?.email,
        refetchOnWindowFocus: false
    });

    const { data: academicData = [], isLoading: isLoadingAcademic, isError: isErrorAcademic } = useQuery({
        queryKey: ['academic-data'],
        queryFn: async () => {
            const res = await axiosSecure.get('/demo-result');
            return res.data || [];
        },
        refetchOnWindowFocus: false
    });

    // Combine data
    const allStudents = mentorStudents.map(student => {
        const studentAcademicData = academicData.find(d => d.id === student.user_id) || {};
        return {
            ...student,
            ...studentAcademicData
        };
    }).sort((a, b) => a.user_id.localeCompare(b.user_id));

    return (
        <AdvisorAccess
            allStudents={allStudents}
            isLoading={isLoadingStudents || isLoadingAcademic}
            isError={isErrorStudents || isErrorAcademic}
        />
    );
};

export default AdvisorAccessWrapper;
