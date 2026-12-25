import { useState } from "react";

import { useNavigate, Link } from "react-router-dom";

import {
  FiMail,
  FiLock,
  FiLogIn
} from "react-icons/fi";

import GlassCard from "../components/common/GlassCard.jsx";

import axiosInstance from "../api/axios.js";

import toast from "react-hot-toast";

const Login = () => {

  const navigate = useNavigate();

  const [formData, setFormData] = useState({

    email: "",
    password: ""

  });

  const [loading, setLoading] =
    useState(false);

  const handleChange = (e) => {

    setFormData({

      ...formData,

      [e.target.name]:
        e.target.value

    });

  };

  const handleSubmit = async (e) => {

    e.preventDefault();

    try {

      setLoading(true);

      const response =
        await axiosInstance.post(

          "/auth/login",

          formData

        );

      /* token save krne ke liye */

      localStorage.setItem(

        "token",

        response.data.data.token

      );

      /* save user */

      localStorage.setItem(

        "user",

        JSON.stringify(
          response.data.data
        )

      );

      toast.success(

        response.data.message

      );

      /* ROLE BASED NAVIGATION */

      if (

        response.data.data.role
        === "admin"

      ) {

        navigate(
          "/dashboard/admin"
        );

      }

      else if (

        response.data.data.role
        === "employee"

      ) {

        navigate(
          "/dashboard/employee"
        );

      }

      else if (

        response.data.data.role
        === "security"

      ) {

        navigate(
          "/dashboard/security"
        );

      }

      else {

        navigate("/dashboard");

      }

    } catch (error) {

      console.log(error);

      toast.error(

        error.response?.data
          ?.message ||

        "Login failed"

      );

    } finally {

      setLoading(false);

    }

  };

  return (

    <div
      className="
      min-h-screen

      flex
      items-center
      justify-center

      px-6
      py-10
      "
    >

      <GlassCard
        className="
        w-full
        max-w-md

        px-8
        sm:px-10

        py-8 sm:py-10

        rounded-3xl

        flex
        flex-col
        items-center
        "
      >

        {/* icon */}

        <div
          className="
          w-16
          h-16

          rounded-3xl

          bg-indigo-500/10

          border
          border-indigo-500/20

          flex
          items-center
          justify-center

          text-3xl
          text-indigo-400

          mb-5
          "
        >

          <FiLogIn />

        </div>

        {/* title */}

        <h2
          className="
          text-3xl

          font-bold

          text-center
          "
        >

          Welcome Back

        </h2>

        <p
          className="
          mt-3

          text-slate-400

          text-center

          max-w-md

          leading-6
          "
        >

          Login to access your
          smart visitor management
          dashboard.

        </p>

        {/* form */}

        <form
          onSubmit={handleSubmit}

          className="
          mt-8

          w-full

          flex
          flex-col

          gap-4
          "
        >

          {/* email */}

          <div
            className="
            h-14

            px-5

            rounded-3xl

            bg-slate-900/80

            border
            border-white/10

            flex
            items-center

            gap-4
            "
          >

            <FiMail
              className="
              text-xl
              text-slate-400
              "
            />

            <input
              type="email"

              name="email"

              required
              autoComplete="email"

              placeholder="Email Address"

              value={formData.email}

              onChange={handleChange}

              className="
              w-full

              bg-transparent

              outline-none

              text-base
              "
            />

          </div>

          {/* password */}

          <div
            className="
            h-14

            px-5

            rounded-3xl

            bg-slate-900/80

            border
            border-white/10

            flex
            items-center

            gap-4
            "
          >

            <FiLock
              className="
              text-xl
              text-slate-400
              "
            />

            <input
              type="password"

              name="password"

              required
              autoComplete="current-password"

              placeholder="Password"

              value={formData.password}

              onChange={handleChange}

              className="
              w-full

              bg-transparent

              outline-none

              text-base
              "
            />

          </div>

          {/* buttom */}

          <button
            type="submit"

            disabled={loading}

            className="
            mt-2

            h-14

            rounded-3xl

            bg-indigo-600

            hover:bg-indigo-700

            transition-all
            duration-300

            text-base
            font-semibold

            disabled:opacity-60
            "
          >

            {
              loading
                ? "Logging in..."
                : "Login"
            }

          </button>

          {/* signup */}

          <div
            className="
            mt-3

            text-center
            "
          >

            <p
              className="
              text-slate-400
              "
            >

              Don't have an account?

              <Link
                to="/signup"

                className="
                ml-2

                text-indigo-400

                hover:text-indigo-300

                font-semibold
                "
              >

                Create Account

              </Link>

            </p>

          </div>

          {/* forget password ke liye  */}

          <div
            className="
            mt-2

            text-right
            "
          >

            <Link

              to="/forgot-password"

              className="
              text-indigo-400
              hover:text-indigo-300
              text-sm
              "
            >

              Forgot Password?

            </Link>

          </div>

        </form>

      </GlassCard>

    </div>

  );

};

export default Login;
