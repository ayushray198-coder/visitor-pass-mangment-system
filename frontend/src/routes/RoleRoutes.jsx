import { Navigate } from "react-router-dom";

const RoleRoute = ({ children, allowedRoles }) => {

  let user = null;
  try {
    user = JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    localStorage.removeItem("user");
  }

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
