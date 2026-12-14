import { ReactNode } from "react";

// The page adds its own wide wrapper so the reading progress bar can sit outside it.
export default function BlogPostLayout({ children }: { children: ReactNode }) {
  return children;
}
