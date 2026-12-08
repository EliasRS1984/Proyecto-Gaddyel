import { Helmet } from 'react-helmet-async';
import { SCHEMA_CONTACT } from '../constants/contactInfo';
import { SITE_URL } from '../utils/seoMeta';

const organizationId = `${SITE_URL}/#organization`;
const logoUrl = `${SITE_URL}/logo-gaddyel.png`;

// El marcado describe datos que el sitio puede respaldar públicamente.
// No se publica una dirección local hasta contar con una dirección física confirmada.
const organizationSchema = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  '@id': organizationId,
  name: 'Gaddyel',
  alternateName: 'Gaddyel Blanquería Personalizada',
  url: SITE_URL,
  logo: logoUrl,
  image: logoUrl,
  description: 'Blanquería profesional personalizada para centros de estética, spas y gabinetes en Argentina.',
  sameAs: SCHEMA_CONTACT.sameAs,
  knowsAbout: [
    'Blanquería para centros de estética',
    'Vinchas faciales para skincare',
    'Bordado personalizado de logos',
    'Textiles para spa y gabinetes'
  ],
  contactPoint: {
    '@type': 'ContactPoint',
    contactType: 'Atención al cliente',
    telephone: SCHEMA_CONTACT.telephone,
    email: SCHEMA_CONTACT.email,
    areaServed: 'AR',
    availableLanguage: ['es-AR']
  }
};

const websiteSchema = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': `${SITE_URL}/#website`,
  name: 'Gaddyel',
  url: SITE_URL,
  inLanguage: 'es-AR',
  publisher: { '@id': organizationId }
};

const SchemaMarkup = () => (
  <Helmet>
    <script type="application/ld+json">{JSON.stringify(organizationSchema)}</script>
    <script type="application/ld+json">{JSON.stringify(websiteSchema)}</script>
  </Helmet>
);

export default SchemaMarkup;
