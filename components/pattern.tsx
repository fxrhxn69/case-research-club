import { useId } from "react";

/** Brand pattern: crimson lines crossed by one white curve. */
export function Pattern({ className = "", curve = true }: { className?: string; curve?: boolean }) {
  const id = useId();
  return (
    <svg className={`pattern ${className}`} viewBox="0 0 520 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <pattern id={id} width="5.2" height="150" patternUnits="userSpaceOnUse">
          <rect width="4.1" height="150" fill="#D72638" />
        </pattern>
      </defs>
      <rect width="520" height="150" fill={`url(#${id})`} />
      {curve && <path className="pattern-curve" fill="#fff" d="M-2 -2H40V0Q310 10 520 133L524 135V152H424L422 150Q260 25 0 25H-2Z" />}
    </svg>
  );
}
