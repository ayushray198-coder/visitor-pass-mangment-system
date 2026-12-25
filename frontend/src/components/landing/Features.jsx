import Container from "../common/Container"

import SectionTitle from "../common/SectionTitle";

import GlassCard from "../common/GlassCard";
import Reveal from "../common/Reveal.jsx";

import {
  FiShield,
  FiUsers,
  FiSmartphone,
  FiBarChart2
} from "react-icons/fi";

const features = [
  {
    icon: <FiShield />,
    title: "Secure Access",
    desc: "Review visitor passes and confirm arrivals from the security check-in flow."
  },

  {
    icon: <FiUsers />,
    title: "Role Management",
    desc: "Visitors find a company and request a visit. Organization teams review requests and manage access."
  },

  {
    icon: <FiSmartphone />,
    title: "QR Passes",
    desc: "Create a QR pass after an appointment has been approved."
  },

  {
    icon: <FiBarChart2 />,
    title: "Analytics",
    desc: "See appointment, visitor and check-in totals in the current dashboard."
  }
];

const Features = () => {
  return (

    <section
      id="features"
      className="section-space"
    >

      <Container>

        <SectionTitle
          title="Powerful Features"
          subtitle="The core tools for appointment review, visitor passes, and gate operations.
          "
        />

        <div className="
        grid
         lg:grid-cols-4
          md:grid-cols-2
           gap-8
           items-stretch">

          {
            features.map((feature, index) => (
              <Reveal key={feature.title} className="h-full" delay={index * 0.08}>
              <GlassCard
                className="
              p-8
              sm:p-10
              lg:p-12
              pt-14
              flex
              flex-col
              items-center
              text-center
              gap-4
              h-full
             "
              >

                <div
                  className="
                  w-16
                  h-16
                  rounded-2xl
                  bg-cyan-500/10
                  flex
                  items-center
                  justify-center
                  text-3xl
                  text-cyan-400
                  mb-6
                  "
                >

                  {feature.icon}

                </div>

                <h3 className="text-2xl font-bold mb-5">

                  {feature.title}

                </h3>

                <p className="text-slate-400 leading-8">

                  {feature.desc}

                </p>

              </GlassCard>
              </Reveal>
            ))
          }

        </div>

      </Container>

    </section>
  );
};

export default Features;
