import { Helmet } from 'react-helmet-async';

interface SeoHeadProps {
  title: string;
  description: string;
  canonicalPath?: string;
  ogImage?: string;
  keywords?: string;
  schemas?: Record<string, unknown>[];
}

const SITE_URL = 'https://arnika.co';

export const ORGANIZATION_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'JewelryStore',
  name: 'Arnika — Crafted by Khimji Dayabhai Co. Group',
  url: SITE_URL,
  logo: `${SITE_URL}/arnika-logo.png`,
  telephone: '+91-70083-18008',
  priceRange: '₹₹₹',
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'H1, Maharishi College Square, Satya Nagar, Janpath Road, Saheed Nagar',
    addressLocality: 'Bhubaneswar',
    addressRegion: 'Odisha',
    postalCode: '751007',
    addressCountry: 'IN',
  },
  geo: {
    '@type': 'GeoCoordinates',
    latitude: 20.2961,
    longitude: 85.8245,
  },
  openingHoursSpecification: {
    '@type': 'OpeningHoursSpecification',
    dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    opens: '11:00',
    closes: '21:00',
  },
  aggregateRating: {
    '@type': 'AggregateRating',
    ratingValue: '4.9',
    reviewCount: '337',
  },
};

export function SeoHead({ title, description, canonicalPath = '/', ogImage = '/images/hero-arnika.jpg', keywords, schemas = [] }: SeoHeadProps) {
  const canonicalUrl = `${SITE_URL}${canonicalPath}`;

  return (
    <Helmet>
      <title>{title}</title>
      <meta name="description" content={description} />
      {keywords && <meta name="keywords" content={keywords} />}
      <meta name="robots" content="index, follow, max-image-preview:large" />
      <link rel="canonical" href={canonicalUrl} />

      {/* Open Graph */}
      <meta property="og:site_name" content="Arnika Fine Jewellery" />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:type" content="website" />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:image" content={ogImage} />

      {/* Twitter Card */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={ogImage} />

      {/* Structured Data (SEO + AEO + GEO) */}
      <script type="application/ld+json">{JSON.stringify(ORGANIZATION_SCHEMA)}</script>
      {schemas.map((schema, i) => (
        <script key={i} type="application/ld+json">
          {JSON.stringify(schema)}
        </script>
      ))}
    </Helmet>
  );
}
