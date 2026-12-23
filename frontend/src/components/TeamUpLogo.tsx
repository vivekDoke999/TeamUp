
export function TeamUpLogo({
  className = "w-7 h-7",
}: {
  className?: string;
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 500 500"
      className={className}
      aria-label="TeamUp Logo"
      role="img"
    >
      {/* Left slanted bar */}
      <polygon
        points="75,185 190,185 165,245 50,245"
        className="fill-[#5E7D60] dark:fill-[#8FB391] transition-colors"
      />

      {/* Middle tall slanted bar */}
      <polygon
        points="260,105 345,105 222,400 137,400"
        className="fill-zinc-900 dark:fill-white transition-colors"
      />

      {/* Right slanted bar */}
      <polygon
        points="370,185 450,185 360,400 280,400"
        className="fill-[#5E7D60] dark:fill-[#8FB391] transition-colors"
      />
    </svg>
  );
}
