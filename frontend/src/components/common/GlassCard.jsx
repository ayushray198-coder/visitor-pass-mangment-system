const GlassCard = ({ children, className = "", }) => {
  return (

    <div
      className={`
      ui-card
      w-full
      relative
      overflow-hidden

      rounded-[var(--radius-card)]
      border
      border-white/10

      bg-white/[0.03]
      backdrop-blur-xl
      shadow-[var(--shadow-card)]
      transition-all
      duration-200
      ${className}
      `}
    >

      {children}

    </div>

  );
};

export default GlassCard;
