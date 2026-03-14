import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Login from '../Pages/Login';

function LoginRouter() {
    const navigate = useNavigate();

    useEffect(() => {
        const token = sessionStorage.getItem('token'); // Changed from localStorage
        if (token) {
            navigate('/');
        }
    }, [navigate]);

    return <Login />;
}

export default LoginRouter;




// import { useEffect } from 'react';
// import { useNavigate } from 'react-router-dom';
// import Login from '../Pages/Login';

// function LoginRouter() {
//     const navigate = useNavigate();

//     useEffect(() => {
//         const token = localStorage.getItem('token');
//         if (token) {
//             navigate('/');
//         }
//     }, [navigate]);

//     return <Login />;
// }

// export default LoginRouter;