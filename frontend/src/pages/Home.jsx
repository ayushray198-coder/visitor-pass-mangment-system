import Navbar from "../components/common/Navbar.jsx";

import Hero from "../components/landing/Hero.jsx";

import About from "../components/landing/About.jsx";

import Features from "../components/landing/Features.jsx";

import WorkflowShowcase from "../components/landing/WorkflowShowcase.jsx";
import Solutions from "../components/landing/Solutions.jsx";
import SecurityOverview from "../components/landing/SecurityOverview.jsx";
import FAQ from "../components/landing/FAQ.jsx";
import FinalCTA from "../components/landing/FinalCTA.jsx";

import Footer from "../components/common/Footer.jsx";

const Home = () => {
  return (

    <main className="overflow-hidden">

      <Navbar />

      <Hero />

      <About />

      <Features />

      <WorkflowShowcase />

      <Solutions />

      <SecurityOverview />

      <FAQ />

      <FinalCTA />

      <Footer />

    </main>

  );
};

export default Home;
