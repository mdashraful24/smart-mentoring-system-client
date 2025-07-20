import { useContext } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../Providers/AuthProviders';
import Loading from '../Shared/Loading/Loading';

const PrivateRoute = ({ children }) => {
  const { user, loading } = useContext(AuthContext);
  const location = useLocation();

  if (loading) {
    return <Loading />;
  }

  if (user && user?.email) {
    return children;
  }

  return <Navigate to="/login" state={{ from: location }} replace />
};

export default PrivateRoute;

// import { Navigate, useLocation } from 'react-router-dom';
// import useDataFetch from '../Hooks/useDataFetch';
// import Loading from '../Shared/Loading/Loading';

// const PrivateRoute = ({ children }) => {
//   const { user, isLoading } = useDataFetch();
//   const location = useLocation();

//   if (isLoading) {
//     return <Loading />;
//   }

//   if (user && user?.email) {
//     return children;
//   }

//   return <Navigate to={'/login'} state={{ from: location }} replace></Navigate>
// };

// export default PrivateRoute;

// const PrivateRoute = ({ children }) => {
//   const { user, loading } = useContext(AuthContext);
//   const location = useLocation();

//   if (loading) {
//     return <Loading />;
//   }

//   return user ? (
//     children
//   ) : (
//     <Navigate to="/login" state={{ from: location }} replace />
//   );
// };