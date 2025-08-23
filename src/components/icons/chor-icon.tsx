import type { SVGProps } from "react";

export const ChorIcon = (props: SVGProps<SVGSVGElement>) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    {...props}
  >
    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z" />
    <path d="M15.5 9.5a.5.5 0 1 0 0-1 .5.5 0 0 0 0 1z" />
    <path d="M8.5 9.5a.5.5 0 1 0 0-1 .5.5 0 0 0 0 1z" />
    <path d="M16 14s-1.5 2-4 2-4-2-4-2" />
  </svg>
);
