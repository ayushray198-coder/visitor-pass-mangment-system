import { useState } from "react";

import {
    useLocation,
    useNavigate
} from "react-router-dom";

import {
    FiShield
} from "react-icons/fi";

import GlassCard from "../components/common/GlassCard.jsx";

import toast from "react-hot-toast";
import { useVerifyOtp } from "../hooks/auth/useVerifyOtp.js";
import { useAuth } from "../context/AuthContext.jsx";

const VerifyOtp = () => {

    const navigate = useNavigate();

    const location = useLocation();

    const email = location.state?.email || sessionStorage.getItem("pending-signup-email") || "";
    const organizationId = location.state?.organizationId || new URLSearchParams(location.search).get("organizationId") || "";

    const [otp, setOtp] =
        useState("");

    const verifyOtp = useVerifyOtp();
    const auth = useAuth();
    const loading = verifyOtp.isPending;

    const handleVerify =
        async (e) => {

            e.preventDefault();
            if (auth.isInitializing) return;

            if (!email) {
                toast.error("Signup email missing. Please create your account again.");
                navigate("/signup", { replace: true });
                return;
            }

            try {

                const response = await verifyOtp.mutateAsync({ email, otp });
                sessionStorage.removeItem("pending-signup-email");
                await auth.login(response.data);

                toast.success(
                    response.message
                );

                navigate(organizationId && response.data.role === "visitor"
                    ? `/dashboard/create-appointment?organizationId=${encodeURIComponent(organizationId)}`
                    : "/dashboard");

            } catch (error) {

                toast.error(

                    error.response?.data?.message ||

                    "OTP verification failed"

                );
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
        py-16
      "
        >

            <GlassCard
                className="
          w-full
          max-w-md

          px-8
          sm:px-10

          py-8

          rounded-3xl

          flex
          flex-col
          items-center
        "
            >

                <div
                    className="
            w-16
            h-16

            rounded-3xl

            bg-cyan-500/10

            border
            border-cyan-500/20

            flex
            items-center
            justify-center

            text-3xl
            text-cyan-400

            mb-5
          "
                >

                    <FiShield />

                </div>

                {/* title */}

                <h2
                    className="
            text-3xl

            font-bold

            text-center
          "
                >

                    Verify OTP

                </h2>

                {/* description */}

                <p
                    className="
            mt-3

            text-slate-400

            text-center

            max-w-md

            leading-6
          "
                >

                    Enter the verification
                    code sent to your email.

                </p>

                {/* email */}

                <div
                    className="
            mt-8

            text-indigo-400

            font-medium

            text-center

            break-all
          "
                >

                    {email}

                </div>

                {/* form*/}

                <form
                    onSubmit={handleVerify}

                    className="
            mt-8

            w-full

            flex
            flex-col

            gap-5
          "
                >

                    {/* otp input */}

                    <div
                        className="
              h-16

              px-5

              rounded-3xl

              bg-slate-900/80

              border
              border-white/10

              flex
              items-center
              justify-center
            "
                    >

                        <input
                            type="text"

                            placeholder="Enter OTP"

                            value={otp}

                            onChange={(e) =>
                                setOtp(
                                    e.target.value
                                )
                            }

                            maxLength={6}
                            required
                            inputMode="numeric"
                            pattern="[0-9]{6}"

                            className="
                w-full

                bg-transparent

                outline-none

                text-center

                tracking-[12px]

                text-2xl
                sm:text-3xl

                font-bold
              "
                        />

                    </div>

                    {/* submit button */}

                    <button
                        type="submit"

                        disabled={loading || auth.isInitializing}

                        className="
              h-14

              rounded-3xl

              bg-indigo-600

              hover:bg-indigo-700

              transition-all
              duration-300

              text-lg
              font-semibold

              disabled:opacity-60
            "
                    >

                        {
                            loading
                                ? "Verifying..."
                                : auth.isInitializing ? "Checking session..." : "Verify OTP"
                        }

                    </button>

                </form>

            </GlassCard>

        </div>

    );

};

export default VerifyOtp;
