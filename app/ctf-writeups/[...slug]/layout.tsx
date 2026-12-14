import { ReactNode } from "react";

// Challenge pages widen themselves (see page.tsx); event pages keep the normal column.
export default function WriteupPostLayout({ children }: { children: ReactNode }) {
  return children;
}
