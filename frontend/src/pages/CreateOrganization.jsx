import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FiBriefcase,
  FiImage,
} from "react-icons/fi";

import GlassCard from "../components/common/GlassCard.jsx";
import toast from "react-hot-toast";
import { useCreateOrganization } from "../hooks/organizations/useCreateOrganization.js";
import { useAuth } from "../context/AuthContext.jsx";

const CreateOrganization = () => {

  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    logo: "",
    address: "",
    visitorInstructions: ""
  });

  const createOrganization = useCreateOrganization();
  const auth = useAuth();
  const loading = createOrganization.isPending;

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {

      const response = await createOrganization.mutateAsync(formData);
      const updatedUser = response.data.user;
      auth.updateUser(updatedUser, true);

      toast.success(response.message);

      navigate("/dashboard/admin");

    } catch (error) {

      toast.error(
        error.response?.data?.message ||
        "Organization creation failed"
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
      py-16
    ">

      <GlassCard className="
        w-full
        max-w-lg
        px-6 sm:px-10
        py-7 sm:py-9
        rounded-3xl
        flex
        flex-col
        items-center
      ">

        {/* ICON */}

        <div className="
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
        ">

          <FiBriefcase />

        </div>

        {/* TITLE */}

        <h2 className="
          text-3xl
          font-bold
          text-center
        ">

          Create Organization

        </h2>

        <p className="
          mt-3
          text-slate-400
          text-center
          max-w-md
          leading-6
        ">

          Setup your company and
          start managing visitor
          passes professionally.

        </p>

        {/* FORM */}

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

          {/* ORGANIZATION NAME */}

          <div className="
            h-17
            px-6
            rounded-3xl
            bg-slate-900/80
            border
            border-white/10
            flex
            items-center
            gap-4
          ">

            <FiBriefcase className="
              text-2xl
              text-slate-400
            " />

            <input
              type="text"
              name="name"
              placeholder="Organization Name"
              value={formData.name}
              onChange={handleChange}
              className="
                w-full
                bg-transparent
                outline-none
                text-lg
              "
            />

          </div>

          {/* LOGO */}

          <div className="
            h-17
            px-6
            rounded-3xl
            bg-slate-900/80
            border
            border-white/10
            flex
            items-center
            gap-4
          ">

            <FiImage className="
              text-2xl
              text-slate-400
            " />

            <input
              type="text"
              name="logo"
              placeholder="Logo URL (Optional)"
              value={formData.logo}
              onChange={handleChange}
              className="
                w-full
                bg-transparent
                outline-none
                text-lg
              "
            />

          </div>

          <textarea
            name="address"
            value={formData.address}
            onChange={handleChange}
            maxLength={300}
            placeholder="Office address (helps visitors identify your location)"
            className="min-h-20 w-full resize-y rounded-2xl border border-white/10 bg-slate-900/80 px-5 py-4 text-sm text-white outline-none placeholder:text-slate-500 focus:border-indigo-400/40"
          />
          <textarea
            name="visitorInstructions"
            value={formData.visitorInstructions}
            onChange={handleChange}
            maxLength={600}
            placeholder="Visitor instructions (for example: bring a photo ID and check in at reception)"
            className="min-h-24 w-full resize-y rounded-2xl border border-white/10 bg-slate-900/80 px-5 py-4 text-sm text-white outline-none placeholder:text-slate-500 focus:border-indigo-400/40"
          />

          {/* BUTTON */}

          <button
            type="submit"
            disabled={loading}
            className="
              mt-4
              h-17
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
                ? "Creating..."
                : "Create Organization"
            }

          </button>

        </form>

      </GlassCard>

    </div>
  );
};

export default CreateOrganization;
