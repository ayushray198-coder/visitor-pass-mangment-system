import { lazy, Suspense } from "react";
import {
  BrowserRouter,
  Routes,
  Route
} from "react-router-dom";

import { Toaster } from "react-hot-toast";
import ChatWidget from "../components/common/ChatWidget.jsx";

/* PUBLIC PAGES */

const Home = lazy(() => import("../pages/Home.jsx"));
const Signup = lazy(() => import("../pages/Signup.jsx"));
const Login = lazy(() => import("../pages/Login.jsx"));
const VerifyOtp = lazy(() => import("../pages/VerifyOtp.jsx"));
const ForgotPassword = lazy(() => import("../pages/ForgotPassword.jsx"));
const ResetPassword = lazy(() => import("../pages/ResetPassword.jsx"));
const CreateOrganization = lazy(() => import("../pages/CreateOrganization.jsx"));
const FindOrganization = lazy(() => import("../pages/FindOrganization.jsx"));
const NotFound = lazy(() => import("../pages/NotFound.jsx"));

/* LAYOUT */

import DashboardLayout from "../layouts/DashboardLayout.jsx";

/* ROUTE PROTECTION */

import ProtectedRoute from "./ProtectedRoute.jsx";

import RoleRoute from "./RoleRoutes.jsx";

/* DASHBOARDS */

const VisitorDashboard = lazy(() => import("../pages/dashboard/VisitorDashboard.jsx"));
const AdminDashboard = lazy(() => import("../pages/dashboard/AdminDashboard.jsx"));
const EmployeeDashboard = lazy(() => import("../pages/dashboard/EmployeeDashboard.jsx"));
const SecurityDashboard = lazy(() => import("../pages/dashboard/SecurityDashboard.jsx"));
const Profile = lazy(() => import("../pages/Profile.jsx"));

/* USERS */

const ManageUsers = lazy(() => import("../pages/users/ManageUsers.jsx"));
const CreateStaff = lazy(() => import("../pages/users/CreateStaff.jsx"));
const OrganizationSettings = lazy(() => import("../pages/organizations/OrganizationSettings.jsx"));

/* VISITORS */

const Visitors = lazy(() => import("../pages/visitors/Visitors.jsx"));
const CreateVisitor = lazy(() => import("../pages/visitors/CreateVisitors.jsx"));
const VisitorDetails = lazy(() => import("../pages/visitors/VisitorsDetails.jsx"));

/* PASSES */

const Passes = lazy(() => import("../pages/passes/Passes.jsx"));
const PassDetails = lazy(() => import("../pages/passes/PassDetails.jsx"));

/* APPOINTMENTS */

const Appointments = lazy(() => import("../pages/appoinments/Appointments.jsx"));
const CreateAppointment = lazy(() => import("../pages/appoinments/CreateAppointment.jsx"));

/* SECURITY */

const CheckIn = lazy(() => import("../pages/security/CheckIn.jsx"));
const CheckOut = lazy(() => import("../pages/security/CheckOut.jsx"));
const CheckLogs = lazy(() => import("../pages/security/CheckLogs.jsx"));

const AppRoutes = () => {

  return (

    <BrowserRouter>

      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: "#0f172a",
            color: "#fff",
            border:
              "1px solid rgba(255,255,255,0.1)"
          }
        }}
      />
      <ChatWidget />

      <Suspense fallback={<div className="min-h-[50vh] grid place-items-center text-slate-400" role="status">Loading page…</div>}>
      <Routes>

        {/* PUBLIC ROUTES */}

        <Route
          path="/"
          element={<Home />}
        />

        <Route
          path="/signup"
          element={<Signup />}
        />

        <Route
          path="/login"
          element={<Login />}
        />

        <Route
          path="/verify-otp"
          element={<VerifyOtp />}
        />

        <Route
          path="/forgot-password"
          element={<ForgotPassword />}
        />

        <Route
          path="/reset-password/:token"
          element={<ResetPassword />}
        />

        <Route path="/organizations" element={<FindOrganization />} />

        {/* PROTECTED ROUTES */}

        <Route
          element={<ProtectedRoute />}
        >

          <Route
            path="/create-organization"
            element={<CreateOrganization />}
          />

          {/* DASHBOARD LAYOUT */}

          <Route
            path="/dashboard"
            element={<DashboardLayout />}
          >

            {/* VISITOR */}

            <Route
              index
              element={
                <RoleRoute
                  allowedRoles={["visitor"]}
                >

                  <VisitorDashboard />

                </RoleRoute>
              }
            />

            {/* ADMIN */}

            <Route
              path="admin"
              element={
                <RoleRoute
                  allowedRoles={["admin"]}
                >

                  <AdminDashboard />

                </RoleRoute>
              }
            />

            {/* EMPLOYEE */}

            <Route
              path="employee"
              element={
                <RoleRoute
                  allowedRoles={["employee"]}
                >

                  <EmployeeDashboard />

                </RoleRoute>
              }
            />

            {/* SECURITY */}

            <Route
              path="security"
              element={
                <RoleRoute
                  allowedRoles={["security"]}
                >

                  <SecurityDashboard />

                </RoleRoute>
              }
            />

          <Route
            path="profile"
            element={
              <RoleRoute allowedRoles={["visitor", "admin", "employee", "security"]}>
                <Profile />
              </RoleRoute>
            }
          />

            {/* USERS */}

            <Route
              path="manage-users"
              element={
                <RoleRoute
                  allowedRoles={["admin"]}
                >

                  <ManageUsers />

                </RoleRoute>
              }
            />

            <Route
              path="create-staff"
              element={
                <RoleRoute
                  allowedRoles={["admin"]}
                >

                  <CreateStaff />

                </RoleRoute>
              }
            />

            <Route path="organization-settings" element={<RoleRoute allowedRoles={["admin"]}><OrganizationSettings /></RoleRoute>} />

            {/* VISITORS */}

            <Route
              path="visitors"
              element={
                <RoleRoute
                  allowedRoles={[
                    "admin",
                    "employee"
                  ]}
                >

                  <Visitors />

                </RoleRoute>
              }
            />

            <Route
              path="create-visitor"
              element={
                <RoleRoute
                  allowedRoles={[
                    "admin",
                    "employee"
                  ]}
                >

                  <CreateVisitor />

                </RoleRoute>
              }
            />

            <Route
              path="visitors/:id"
              element={
                <RoleRoute
                  allowedRoles={[
                    "admin",
                    "employee"
                  ]}
                >

                  <VisitorDetails />

                </RoleRoute>
              }
            />

            {/* PASSES */}

            <Route
              path="passes"
              element={
                <RoleRoute
                  allowedRoles={[
                    "admin",
                    "employee",
                    "visitor"
                  ]}
                >

                  <Passes />

                </RoleRoute>
              }
            />

            <Route
              path="passes/:id"
              element={
                <RoleRoute
                  allowedRoles={[
                    "admin",
                    "employee",
                    "visitor"
                  ]}
                >

                  <PassDetails />

                </RoleRoute>
              }
            />

            {/* APPOINTMENTS */}

            <Route
              path="appointments"
              element={
                <RoleRoute
                  allowedRoles={[
                    "visitor",
                    "employee",
                    "admin"
                  ]}
                >

                  <Appointments />

                </RoleRoute>
              }
            />

            <Route
              path="create-appointment"
              element={
                <RoleRoute
                  allowedRoles={["visitor"]}
                >

                  <CreateAppointment />

                </RoleRoute>
              }
            />

            {/* SECURITY */}

            <Route
              path="check-in"
              element={
                <RoleRoute
                  allowedRoles={["security"]}
                >

                  <CheckIn />

                </RoleRoute>
              }
            />

            <Route
              path="check-out"
              element={
                <RoleRoute
                  allowedRoles={["security"]}
                >

                  <CheckOut />

                </RoleRoute>
              }
            />

            <Route
              path="check-logs"
              element={
                <RoleRoute
                  allowedRoles={[
                    "admin",
                    "security"
                  ]}
                >

                  <CheckLogs />

                </RoleRoute>
              }
            />

          </Route>

        </Route>

        {/* NOT FOUND */}

        <Route
          path="*"
          element={<NotFound />}
        />

      </Routes>
      </Suspense>

    </BrowserRouter>

  );

};

export default AppRoutes;
