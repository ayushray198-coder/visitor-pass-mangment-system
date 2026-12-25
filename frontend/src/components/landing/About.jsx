import Container from "../common/Container"

import SectionTitle from "../common/SectionTitle";

import GlassCard from "../common/GlassCard";
import Reveal from "../common/Reveal.jsx";

import {
  FiShield,
  FiActivity,
  FiBarChart2
} from "react-icons/fi";

const cards = [
  {
    icon: <FiShield />,
    title: "Role-aware access",
    desc: "Protected routes and backend role checks keep each workspace focused on its job."
  },

  {
    icon: <FiActivity />,
    title: "Smart Workflow",
    desc: "Move appointment requests through review and follow their current status."
  },

  {
    icon: <FiBarChart2 />,
    title: "Analytics",
    desc: "Review visitor, appointment, and check-in totals in the organization dashboard."
  }
];

const About = () => {
  return (

    <section
      id="about"
      className="
      py-24
      lg:py-32
      flex
      

      section-space
      "
    >

      <Container>

        {/* title ke liye*/}

        <SectionTitle
          title="A simpler way to manage visits"
          subtitle="Keep appointment requests, issued passes, and gate activity connected for your organization.
          "
        />

        {/* cards ke lie */}

        <div
          className="
          mt-16
          grid
          grid-cols-1
          md:grid-cols-2
          lg:grid-cols-3
          gap-8
          "
        >

          {
            cards.map((card, index) => (

              <Reveal key={card.title} className="h-full" delay={index * 0.09}>
              <GlassCard
                className="
                h-full
                p-10
                flex
               flex-col
               items-center
                text-center
                "
              >

                {/* icon ke liye */}

                <div
                  className="
                 w-16
                 h-16
                 rounded-2xl
                 bg-indigo-500/10
                 border
                 border-indigo-500/20
                 flex
                 items-center
                 justify-center
                 text-indigo-400
                 mb-8
                mx-auto
                "
                >

                  <div className="text-3xl mx-auto">

                    {card.icon}

                  </div>

                </div>

                {/* title ke lie */}

                <h3
                  className="
                  text-2xl
                  lg:text-3xl
                  font-bold
                  mb-5
                  "
                >

                  {card.title}

                </h3>

                {/* deiscrptiin ke liye*/}

                <p
                  className="
                  text-slate-400
                  leading-8
                  text-base
                  "
                >

                  {card.desc}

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

export default About;
