
import type { SVGProps } from "react";

export const FoolIcon = (props: SVGProps<SVGSVGElement>) => (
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
        <path d="M12 2a4 4 0 0 0-4 4v2H5.5a2.5 2.5 0 1 0 0 5h.5a2.5 2.5 0 1 1 0 5H8v2a4 4 0 0 0 8 0v-2h2.5a2.5 2.5 0 1 1 0-5h-.5a2.5 2.5 0 1 0 0-5H16V6a4 4 0 0 0-4-4z" />
        <path d="M12 12m-2 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0" />
    </svg>
);
