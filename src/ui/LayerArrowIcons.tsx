import type { SVGProps } from 'react';

type LayerArrowIconProps = SVGProps<SVGSVGElement>;

function LayerArrowIcon({ arrowDirection, ...props }: LayerArrowIconProps & { arrowDirection: 'up' | 'down' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      focusable="false"
      {...props}
    >
      <path d="m8 3 6.5 3.5L8 10 1.5 6.5 8 3Z" />
      <path d="m1.5 11 6.5 3.5 6.5-3.5" />
      <path d="m1.5 15.5 6.5 3.5 4.5-2.4" />
      {arrowDirection === 'up' ? (
        <>
          <path d="M19.5 20V5" />
          <path d="m16.5 8 3-3 3 3" />
        </>
      ) : (
        <>
          <path d="M19.5 4v15" />
          <path d="m16.5 16 3 3 3-3" />
        </>
      )}
    </svg>
  );
}

export function LayerArrowUpIcon(props: LayerArrowIconProps) {
  return <LayerArrowIcon arrowDirection="up" {...props} />;
}

export function LayerArrowDownIcon(props: LayerArrowIconProps) {
  return <LayerArrowIcon arrowDirection="down" {...props} />;
}
