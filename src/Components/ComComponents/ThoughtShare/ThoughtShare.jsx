import { Helmet } from "react-helmet-async";
import useAuth from "../../../Hooks/useAuth";
import useAxiosSecure from "../../../Hooks/useAxiosSecure";

const ThoughtShare = () => {
    const {user} = useAuth();
    const axiosSecure = useAxiosSecure();
    
    return (
        <div className='pt-20 pb-8 px-3 min-h-screen'>
            <Helmet>
                <title>Thought Share | Smart Mentoring System</title>
            </Helmet>

        </div>
    );
};

export default ThoughtShare;