import Container from "../common/Container.jsx";

import SectionTitle from "../common/SectionTitle.jsx";

import GlassCard from "../common/GlassCard.jsx";

const steps = [
  {
    no: "01",
    title: "Visitor Registration",
    desc: "A signed-in visitor sends an appointment request to an organization."
  },

  {
    no: "02",
    title: "Approval Process",
    desc: "An organization admin or employee reviews the request."
  },

  {
    no: "03",
    title: "Generate QR Pass",
    desc: "A pass can be issued after the appointment is approved."
  },

  {
    no: "04",
    title: "Security Check-In",
    desc: "Security scans the QR code or checks the pass code manually."
  }
];

const HowItWorks = () => {
  return (

    <section
      id="how"
      className="section-space"
    >

      <Container>

        <SectionTitle
          title="From request to check-in"
          subtitle="A practical four-step flow connects visitors, organization teams, and gate staff.
          "
        />

        <div className="grid lg:grid-cols-4 md:grid-cols-2 gap-8">

          {
            steps.map((step, index) => (
              <GlassCard
                key={index}
                className="
                p-8
                text-center
                h-full
                "
              >

                <h2
                  className="
                  text-6xl
                  font-bold
                  text-indigo-500
                  mb-6
                  "
                >

                  {step.no}

                </h2>

                <h3 className="text-2xl font-bold mb-5">

                  {step.title}

                </h3>

                <p className="text-slate-400 leading-8">

                  {step.desc}

                </p>

              </GlassCard>
            ))
          }

        </div>

      </Container>

    </section>
  );
};

export default HowItWorks;
