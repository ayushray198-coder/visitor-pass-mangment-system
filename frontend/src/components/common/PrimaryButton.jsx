const PrimaryButton = ({ children, type = "button", onClick, disabled = false, className = "" }) => {
  return (

    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`
      inline-flex
      items-center
      justify-center

      whitespace-nowrap

      px-7
      py-4

      rounded-2xl

      bg-gradient-to-r
      from-cyan-500
      to-indigo-600

      text-white
      font-semibold

      transition-all
      duration-300

      hover:scale-[1.02]

      shadow-lg
      shadow-cyan-500/20

      active:scale-[0.98]
      disabled:cursor-not-allowed
      disabled:opacity-60
      ${className}
      `}
    >

      {children}

    </button>

  );
};

export default PrimaryButton;
