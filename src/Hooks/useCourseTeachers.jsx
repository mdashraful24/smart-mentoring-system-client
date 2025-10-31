import { useState } from "react";
import courseTeacherLoad from "../data/courseLoad.json";

const useCourseTeachers = () => {
    const [courseTeachers, setCourseTeachers] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    // Get course teachers by student ID
    const getCourseTeachersByStudentId = (studentId) => {
        try {
            if (!studentId) return [];

            // Find all courses where this student is enrolled
            const studentCourses = courseTeacherLoad.filter(course =>
                course.studentIds && course.studentIds.includes(studentId)
            );

            if (studentCourses.length === 0) return [];

            // Get unique teachers from these courses
            const teacherMap = new Map();

            studentCourses.forEach(course => {
                const teacherId = course.courseTeacherId;
                if (teacherId && !teacherMap.has(teacherId)) {
                    teacherMap.set(teacherId, {
                        user_id: teacherId,
                        email: course.courseTeacherEmail,
                        first_name: course.name || course.tIni || "Unknown",
                        last_name: "",
                        courses: studentCourses.filter(c => c.courseTeacherId === teacherId)
                            .map(c => ({
                                cId: c.cId,
                                courseCode: c.courseCode,
                                courseTitle: c.courseTitle
                            }))
                    });
                }
            });

            return Array.from(teacherMap.values());
        } catch (err) {
            console.error("Error getting course teachers by student ID:", err);
            setError("Failed to load course teacher data");
            return [];
        }
    };

    // Get courses by teacher ID and student ID
    const getCoursesByTeacherAndStudent = (teacherId, studentId) => {
        try {
            if (!teacherId || !studentId) return [];

            return courseTeacherLoad.filter(course =>
                course.courseTeacherId === teacherId &&
                course.studentIds &&
                course.studentIds.includes(studentId)
            ).map(course => ({
                cId: course.cId,
                courseCode: course.courseCode,
                courseTitle: course.courseTitle
            }));
        } catch (err) {
            console.error("Error getting courses by teacher and student:", err);
            return [];
        }
    };

    return {
        courseTeachers,
        loading,
        error,
        getCourseTeachersByStudentId,
        getCoursesByTeacherAndStudent
    };
};

export default useCourseTeachers;
