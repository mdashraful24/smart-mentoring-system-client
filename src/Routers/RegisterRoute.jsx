import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Register from '../Pages/Register';

function RegisterRoute() {
    const navigate = useNavigate();

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (token) {
            navigate('/');
        }
    }, [navigate]);

    return <Register />;
}

export default RegisterRoute;