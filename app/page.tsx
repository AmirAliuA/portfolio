import { Metadata } from 'next';
import MainContent from '@/components/sections/MainContent';
import { getBlogListingPosts } from '@/lib/getBlogs';
import { projects } from '@/data/projects';
import { certifications } from '@/data/certifications';
import { cves } from '@/data/research';

export const metadata: Metadata = {
  title: {
    absolute: 'Amir Aliu',
  },
  description:
    'Cybersecurity practitioner and vulnerability researcher from Kosovo, focused on offensive security, reverse engineering and web security.',
  keywords: [
    'Amir Aliu',
    'Cybersecurity portfolio',
    'Vulnerability researcher',
    'CTF competitor',
    'React and Next.js',
  ],
  openGraph: {
    title: 'Amir Aliu',
    description:
      'Cybersecurity practitioner and vulnerability researcher from Kosovo, focused on offensive security, reverse engineering and web security.',
    url: 'https://amiraliu.vercel.app',
    siteName: 'Amir Aliu Portfolio',
    images: [
      {
        url: 'https://amiraliu.vercel.app/og?title=Amir%20Aliu&description=Cybersecurity%20and%20vulnerability%20research',
        width: 1200,
        height: 630,
        alt: 'Amir Aliu Portfolio',
      },
    ],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Amir Aliu',
    description:
      'Cybersecurity practitioner and vulnerability researcher from Kosovo, focused on offensive security, reverse engineering and web security.',
    images: [
      'https://amiraliu.vercel.app/og?title=Amir%20Aliu&description=Cybersecurity%20and%20vulnerability%20research',
    ],
  },
  alternates: {
    canonical: 'https://amiraliu.vercel.app',
  },
};

export default function HomePage() {
  const posts = getBlogListingPosts();

  const metrics = [
    { label: "projects", value: projects.length, href: "/projects" },
    { label: "findings", value: cves.length, href: "/research" },
    { label: "certs", value: certifications.length, href: "/certifications" },
    { label: "posts", value: posts.length, href: "/blog" },
  ];

  return (
    <MainContent metrics={metrics} />
  )
}