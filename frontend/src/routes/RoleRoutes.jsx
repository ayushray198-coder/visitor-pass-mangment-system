import { Navigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { selectCurrentUser } from "../store/slices/authSlice.js";

const RoleRoute = ({ children, allowedRoles }) => {

  const user = useSelector(selectCurrentUser);

  /* NO USER */

  if (!user) {

    return (
      <Navigate
        to="/login"
        replace
      />
    );

  }

  /* not allowed role ke liye  */

  if (

    !allowedRoles.includes(
      user.role
    )

  ) {

    const homeByRole = {
      admin: "/dashboard/admin",
      employee: "/dashboard/employee",
      security: "/dashboard/security",
      visitor: "/dashboard"
    };

    return (
      <Navigate
        to={homeByRole[user.role] || "/login"}
        replace
      />
    );

  }

  return children;

};

export default RoleRoute;
