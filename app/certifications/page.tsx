import fs from 'node:fs';
import path from 'node:path';
import { Metadata } from 'next';
import CertificationsSection from '@/components/sections/CertificationSection';

import { certifications } from '@/data/certifications';

export const metadata: Metadata = {
  title: 'Certifications',
  description:
    'A timeline of cybersecurity, CTF, and professional certifications documenting hands-on training, competitions, and practical technical growth.',
  keywords: [
    'Certifications',
    'Professional certifications',
    'CTF certifications',
    'Cybersecurity training',
    'Amir Aliu',
  ],
  openGraph: {
    title: 'Certifications | Amir Aliu',
    description:
      'A timeline of cybersecurity, CTF, and professional certifications documenting hands-on training, competitions, and practical technical growth.',
    url: 'https://amiraliu.vercel.app/certifications',
    siteName: 'Amir Aliu Portfolio',
    images: [
      {
        url: 'https://amiraliu.vercel.app/og?title=Certifications%20%7C%20Amir%20Aliu&description=Browse%20my%20certifications%20across%20cybersecurity%2C%20support%2C%20and%20professional%20training',
        width: 1200,
        height: 630,
        alt: 'Amir Aliu Certifications',
      },
    ],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Certifications | Amir Aliu',
    description:
      'A timeline of cybersecurity, CTF, and professional certifications documenting hands-on training, competitions, and practical technical growth.',
    images: [
      'https://amiraliu.vercel.app/og?title=Certifications%20%7C%20Amir%20Aliu&description=Browse%20my%20certifications%20across%20cybersecurity%2C%20support%2C%20and%20professional%20training',
    ],
  },
  alternates: {
    canonical: 'https://amiraliu.vercel.app/certifications',
  },
};

/** Local files the data points at but that aren't in /public, so the page can leave them out. */
function findMissingFiles() {
  const paths = certifications.flatMap((certification) =>
    [certification.badgeImage, certification.certificateOne, certification.certificateTwo].filter(
      (value): value is string => Boolean(value?.startsWith('/'))
    )
  );
  return paths.filter((file) => !fs.existsSync(path.join(process.cwd(), 'public', file)));
}

export default function Page() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Certifications Showcase',
    description:
      'Professional and CTF certifications demonstrating practical skills in cybersecurity and modern technology.',
    url: 'https://amiraliu.vercel.app/certifications',
    author: {
      '@type': 'Person',
      name: 'Amir Aliu',
      url: 'https://amiraliu.vercel.app',
    },
    hasPart: certifications.map((certification) => ({
      '@type': 'CreativeWork',
      name: certification.title,
      description: certification.description,
      url: certification.live || certification.href || 'https://amiraliu.vercel.app/projects',
      dateCreated: certification.createdAt,
      keywords: certification.badge.join(', '),
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div>
        <header className="mb-6">
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">Certifications</h1>
          <p className="mt-2 text-base leading-relaxed text-muted-foreground">
            CTFs I&apos;ve competed in and courses I&apos;ve completed, with the certificates to show for them.
          </p>
        </header>

        <CertificationsSection missingFiles={findMissingFiles()} />
      </div>
    </>
  );
}