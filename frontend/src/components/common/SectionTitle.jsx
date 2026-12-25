import { motion, useReducedMotion } from "framer-motion";

const SectionTitle = ({ title, subtitle }) => {
  const reduceMotion = useReducedMotion();
  return (

    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 18 }}
      whileInView={reduceMotion ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.5 }}
      transition={reduceMotion ? { duration: 0 } : { duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
      className="
      w-full
      flex
      flex-col

      items-center
      justify-center
      text-center
      
      mb-16
      lg:mb-20
      "
    >

      <h2
        className="
        text-3xl
        sm:text-4xl
      
        lg:text-5xl
        font-bold
        leading-tight
      
        tracking-tight
        max-w-4xl
        "
      >

        {title}

      </h2>

      <p
        className="
        mt-5
        
        max-w-2xl
      
        text-base
        sm:text-lg
      
        leading-8
        text-slate-400
        "
      >

        {subtitle}

      </p>

    </motion.div>

  );
};

export default SectionTitle;
