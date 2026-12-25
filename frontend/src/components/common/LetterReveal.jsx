import { motion, useReducedMotion } from "framer-motion";

export default function LetterReveal({ text, className = "", delay = 0 }) {
  const reduceMotion = useReducedMotion();
  const variants = {
    hidden: { opacity: 0, y: 32, filter: "blur(8px)" },
    visible: (index) => ({
      opacity: 1,
      y: 0,
      filter: "blur(0px)",
      transition: { duration: 0.48, delay: delay + index * 0.035, ease: [0.22, 1, 0.36, 1] },
    }),
  };

  return (
    <span aria-label={text} className={className}>
      <span aria-hidden="true">
        {Array.from(text).map((letter, index) => (
          <motion.span
            key={`${letter}-${index}`}
            custom={index}
            variants={variants}
            initial={reduceMotion ? false : "hidden"}
            animate={reduceMotion ? undefined : "visible"}
            className="inline-block whitespace-pre"
          >
            {letter === " " ? "\u00a0" : letter}
          </motion.span>
        ))}
      </span>
    </span>
  );
}
