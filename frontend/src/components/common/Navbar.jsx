import { useEffect, useState } from "react";

import { Link, useLocation } from "react-router-dom";

import Container from "./Container"

import {
  FiArrowRight,
  FiMenu,
  FiX
} from "react-icons/fi";

const links = [
  {
    name: "About",
    href: "#about"
  },

  {
    name: "Features",
    href: "#features"
  },

  {
    name: "Workflow",
    href: "#workflow"
  },

  {
    name: "Solutions",
    href: "#solutions"
  },

  {
    name: "Security",
    href: "#security"
  },

  {
    name: "FAQ",
    href: "#faq"
  },

  {
    name: "Contact",
    href: "#footer"
  }
];

const Navbar = () => {

  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    if (location.pathname !== "/" || !location.hash) return undefined;
    const sectionId = decodeURIComponent(location.hash.slice(1));
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [location.hash, location.pathname]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  return (

    <header
      className="
      fixed
      top-0
      inset-x-0
      z-50
      pt-4
      "
    >

      <Container>

        {/* navbar ke liye */}

        <nav
          className="
          h-20
          px-5
          sm:px-6
          lg:px-8

          rounded-3xl

          border
          border-white/10

          bg-black/20
          backdrop-blur-2xl

          shadow-[0_8px_40px_rgba(0,0,0,0.35)]

          flex
          items-center
          justify-between
          "
        >

          {/* logo ke liye */}

          <Link
            to="/#hero"
            aria-label="VisitFlow home"
            onClick={() => setIsOpen(false)}
            className="
            flex
            items-center
            gap-4
            shrink-0
            "
          >

            <div
              className="
              w-11
              h-11
              sm:w-12
              sm:h-12

              rounded-2xl

              bg-gradient-to-br
              from-cyan-400
              to-indigo-600

              flex
              items-center
              justify-center

              text-white
              font-bold
              text-lg

              shadow-lg
              shadow-cyan-500/20
              "
            >

              V

            </div>

            <div>

              <h2
                className="
                text-xl
                sm:text-2xl
                font-bold
                tracking-tight
                "
              >

                VisitFlow

              </h2>

              <p
                className="
                hidden
                sm:block

                text-xs
                text-slate-400
                -mt-1
                "
              >

                Visitor Management

              </p>

            </div>

          </Link>

          {/* links ke liye */}

          <div
            className="
            hidden
            xl:flex
            items-center
            gap-6
            "
          >

            {
              links.map((link, index) => (

                <Link
                  key={index}
                  to={`/${link.href}`}
                  onClick={() => setIsOpen(false)}
                  className="
                  relative

                  text-slate-300
                  hover:text-white

                  text-sm
                  font-medium
                  tracking-wide

                  transition-all
                  duration-300

                  after:absolute
                  after:left-0
                  after:-bottom-2
                  after:h-[2px]
                  after:w-0
                  after:bg-cyan-400
                  after:transition-all
                  after:duration-300

                  hover:after:w-full
                  "
                >

                  {link.name}

                </Link>

              ))
            }

          </div>

          {/* right side */}

          <div className="flex items-center gap-3">

            {/* login ke lie */}

            <Link
              to="/login"
              className="
              hidden
              xl:flex

              items-center
              justify-center

              px-5
              py-3

              rounded-xl

              border
              border-white/10

              bg-white/[0.03]

              text-slate-300
              hover:text-white
              hover:bg-white/[0.06]

              transition-all
              duration-300
              "
            >

              Login

            </Link>

            {/* signup ke liye */}

            <Link
              to="/organizations"
              className="
              hidden
              xl:flex

              items-center
              gap-2

              px-5
              lg:px-6

              py-3

              rounded-xl

              bg-gradient-to-r
              from-cyan-500
              to-indigo-600

              text-white
              font-semibold

              shadow-lg
              shadow-cyan-500/20

              hover:scale-[1.03]

              transition-all
              duration-300
              "
            >

              Find an organization

              <FiArrowRight />

            </Link>

            {/* mibile 3 line menu button */}

            <button
              type="button"
              aria-label={isOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={isOpen}
              aria-controls="mobile-navigation"
              onClick={() => setIsOpen(!isOpen)}
              className="
              xl:hidden

              w-11
              h-11

              rounded-xl

              border
              border-white/10

              bg-white/[0.03]

              flex
              items-center
              justify-center

              text-white
              text-xl

              transition-all
              duration-300
              "
            >

              {
                isOpen
                  ? <FiX />
                  : <FiMenu />
              }

            </button>

          </div>

        </nav>

        {/* mobile menu ke lie */}

        <div
          id="mobile-navigation"
          aria-hidden={!isOpen}
          inert={!isOpen}
          className={`
          xl:hidden

          overflow-hidden

          transition-[max-height,opacity,margin]
          duration-300
          ease-out

          ${isOpen
              ? "mt-3 max-h-[calc(100dvh-7.5rem)] opacity-100"
              : "pointer-events-none mt-0 max-h-0 opacity-0"
            }
          `}
        >

          <div
            className="
            flex
            max-h-[calc(100dvh-7.5rem)]
            flex-col
            overflow-hidden
            p-3
            sm:p-4

            rounded-3xl

            border
            border-white/10

            bg-[#0b1220]/95
            backdrop-blur-2xl

            shadow-[0_8px_40px_rgba(0,0,0,0.35)]

            "
          >

            {/* links ke liye */}

            <div className="min-h-0 overflow-y-auto overscroll-contain pr-1">
              <div className="flex flex-col gap-1">

              {
                links.map((link, index) => (

                  <Link
                    key={index}
                    to={`/${link.href}`}
                    onClick={() => setIsOpen(false)}
                    className="
                    flex
                    min-h-11
                    items-center
                    rounded-xl
                    px-3
                    text-slate-300
                    transition-colors
                    hover:bg-white/[0.045]
                    hover:text-white
                    focus-visible:outline
                    focus-visible:outline-2
                    focus-visible:outline-offset-2
                    focus-visible:outline-indigo-300
                    "
                  >

                    {link.name}

                  </Link>

                ))
              }

              </div>
            </div>

            {/* mobile button ke liye */}

            <div
              className="
              shrink-0
              flex
              flex-col
              gap-2.5
              mt-3
              pt-3

              border-t
              border-white/10
              "
            >

              <Link
                to="/login"
                className="
                w-full
                flex
                min-h-11
                items-center
                justify-center
                px-4

                rounded-xl

                border
                border-white/10

                bg-white/[0.03]

                text-center
                text-slate-300

                hover:bg-white/[0.06]
                hover:text-white

                transition-all
                duration-300
                "
              >

                Login

              </Link>

              <Link
                to="/organizations"
                className="
                w-full
                flex
                min-h-11
                items-center
                justify-center
                px-4

                rounded-xl

                bg-gradient-to-r
                from-cyan-500
                to-indigo-600

                text-center
                text-white
                font-semibold

                transition-all
                duration-300
                "
              >

                Find an organization

              </Link>

            </div>

          </div>

        </div>

      </Container>

    </header>
  );
};

export default Navbar;
