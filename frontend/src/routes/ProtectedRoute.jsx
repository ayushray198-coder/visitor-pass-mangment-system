import {
  Navigate,
  Outlet
} from "react-router-dom";
import { useSelector } from "react-redux";
import { selectAuth } from "../store/slices/authSlice.js";

const ProtectedRoute = () => {

  const { token } = useSelector(selectAuth);

  if (!token) {

    return (
      <Navigate
        to="/login"
        replace
      />
    );

  }

  return <Outlet />;

};

export default ProtectedRoute;
