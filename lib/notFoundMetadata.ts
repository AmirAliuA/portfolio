import type { Metadata } from "next";

// Shared by app/not-found.tsx and every dynamic route's generateMetadata, so a
// missing post or project gets the 404 tab title instead of its section's title.
export const notFoundMetadata: Metadata = {
  title: { absolute: "404 - Page Not Found | Amir Aliu" },
  description: "The page you are looking for does not exist.",
  robots: { index: false },
};
