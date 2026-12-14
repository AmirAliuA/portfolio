import type { ReactNode } from "react";

interface SectionHeadingProps {
  id?: string;
  children: ReactNode;
  action?: ReactNode;
}

export default function SectionHeading({ id, children, action }: SectionHeadingProps) {
  return (
    <div className="mb-2 flex items-baseline justify-between gap-4 border-b border-border pb-2">
      <h2 id={id} className="text-sm font-medium text-foreground">
        {children}
      </h2>
      {action && <div className="text-sm text-muted-foreground">{action}</div>}
    </div>
  );
}
