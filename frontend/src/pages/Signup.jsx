import { useState } from "react";

import {
  useLocation,
  useNavigate,
  Link
} from "react-router-dom";

import {
  FiUser,
  FiMail,
  FiLock,
  FiPhone
} from "react-icons/fi";

import GlassCard from "../components/common/GlassCard.jsx";

import toast from "react-hot-toast";
import { useRegister } from "../hooks/auth/useRegister.js";

const Signup = () => {

  const navigate = useNavigate();
  const location = useLocation();
  const organizationId = new URLSearchParams(location.search).get("organizationId") || "";

  const [formData, setFormData] =
    useState({

      name: "",

      email: "",

      password: "",

      phone: "",

      photo: null

    });

  const signup = useRegister();
  const loading = signup.isPending;

  const handleChange = (e) => {

    setFormData({

      ...formData,

      [e.target.name]:
        e.target.value

    });

  };

  const handleFileChange =
    (e) => {

      setFormData({

        ...formData,

        photo:
          e.target.files[0]

      });

    };

  const handleSubmit =
    async (e) => {

      e.preventDefault();

      try {

        const data =
          new FormData();

        data.append(
          "name",
          formData.name
        );

        data.append(
          "email",
          formData.email
        );

        data.append(
          "password",
          formData.password
        );

        data.append(
          "phone",
          formData.phone
        );

        if (formData.photo) {

          data.append(
            "photo",
            formData.photo
          );

        }

        const response = await signup.mutateAsync(data);

        toast.success(
          response.message
        );

        sessionStorage.setItem("pending-signup-email", formData.email);
        const verifyPath = organizationId
          ? `/verify-otp?organizationId=${encodeURIComponent(organizationId)}`
          : "/verify-otp";
        navigate(verifyPath, { state: { email: formData.email, organizationId } });

      } catch (error) {

        toast.error(

          error.response?.data
            ?.message ||

          "Signup failed"

        );
      }

    };

  return (

    <div className="
      min-h-screen

      flex
      items-center
      justify-center

      px-6
      py-8

      overflow-hidden
    ">

      <GlassCard
        className="
        w-full
        max-w-lg

        

        px-8
        sm:px-10

        py-7 sm:py-9

        rounded-3xl

        flex
        flex-col
        items-center
      "
      >

        <div className="
          w-16
          h-16

          rounded-3xl

          bg-indigo-600/20

          border
          border-indigo-500/20

          flex
          items-center
          justify-center

          text-3xl
          text-indigo-400

          mb-5
        ">

          <FiUser />

        </div>

        <h2 className="
          text-3xl

          font-bold

          text-center
        ">

          Create Account

        </h2>

        <p className="
          mt-3

          text-slate-400

          text-center

          max-w-md

          leading-6
        ">

          Signup to access the
          smart visitor management
          platform.

        </p>

        {organizationId && <div className="mt-4 w-full rounded-xl border border-cyan-400/15 bg-cyan-400/[0.05] px-4 py-3 text-left text-xs leading-5 text-cyan-100">You selected a company. After you verify your email, we will take you straight to its visit request form.</div>}

        {/* FORM */}

        <form
          onSubmit={handleSubmit}
          className="
          mt-6

          w-full

          flex
          flex-col

          gap-4
        "
        >

          {/* user name */}

          <div className="
            h-14

            px-5

            rounded-3xl

            bg-slate-900/80

            border
            border-white/10

            flex
            items-center

            gap-4
          ">

            <FiUser
              className="
              text-xl
              text-slate-400
            "
            />

            <input
              type="text"

              name="name"

              required
              minLength={2}
              maxLength={80}

              placeholder="Full Name"

              value={formData.name}

              onChange={handleChange}

              className="
              w-full

              bg-transparent

              outline-none

              text-base
              "
            />

          </div>

          {/* email id */}

          <div className="
            h-14

            px-5

            rounded-3xl

            bg-slate-900/80

            border
            border-white/10

            flex
            items-center

            gap-4
          ">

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

          {/* phone no. */}

          <div className="
            h-14

            px-5

            rounded-3xl

            bg-slate-900/80

            border
            border-white/10

            flex
            items-center

            gap-4
          ">

            <FiPhone
              className="
              text-xl
              text-slate-400
            "
            />

            <input
              type="text"

              name="phone"

              required
              inputMode="tel"
              maxLength={15}

              placeholder="Phone Number"

              value={formData.phone}

              onChange={handleChange}

              className="
              w-full

              bg-transparent

              outline-none

              text-base
              "
            />

          </div>

          {/* photo */}

          <div className="
            flex
            flex-col
            gap-3
          ">

            <label className="
              text-slate-300
              text-sm
            ">

              Upload Photo

            </label>

            <input
              type="file"

              name="photo"

              accept="image/*"

              onChange={
                handleFileChange
              }

              className="
              w-full

              text-sm
              text-slate-300

              file:mr-4
              file:py-3
              file:px-6

              file:rounded-2xl

              file:border-0

              file:bg-indigo-600

              file:text-white

              hover:file:bg-indigo-700
              "
            />

          </div>

          {/* password */}

          <div className="
            h-14

            px-5

            rounded-3xl

            bg-slate-900/80

            border
            border-white/10

            flex
            items-center

            gap-4
          ">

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
              minLength={8}
              autoComplete="new-password"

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

          {/* button */}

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
                ? "Creating..."
                : "Create Account"
            }

          </button>

          {/* login page me jane ke liye */}

          <div className="
            mt-6

            text-center
          ">

            <p className="
              text-slate-400
            ">

              Already have
              an account?

              <Link
                to="/login"

                className="
                ml-2

                text-indigo-400

                hover:text-indigo-300

                font-semibold
                "
              >

                Login

              </Link>

            </p>

          </div>

        </form>

      </GlassCard>

    </div>

  );

};

export default Signup;
