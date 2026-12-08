// =====================================================
// ¿QUÉ ES ESTO?
// Archivo que centraliza todos los títulos, descripciones y metadatos
// de cada página del sitio (para Google y redes sociales).
//
// ¿CÓMO FUNCIONA?
// 1. Cada página importa { seoMeta } y llama a seoMeta.page('nombre').
// 2. Recibe un objeto con title, description, canonical y og
//    listos para pasar a react-helmet-async.
// 3. Para páginas de productos se usa seoMeta.product(producto, id),
//    que genera título y descripción dinámica a partir del producto.
//
// ¿DÓNDE BUSCAR SI HAY PROBLEMAS?
// ¿El título en Google no actualiza?  Revisá el <Helmet> en la página correspondiente.
// ¿El canonical está mal?             Verificá DOMAIN y que options.path sea correcto.
// ¿Agregar una página nueva?          Añadila en el objeto PAGES más abajo.
// =====================================================

import { SCHEMA_CONTACT } from '../constants/contactInfo';

const BRAND = 'Gaddyel';
// Lee el dominio del sitio desde la variable de entorno.
// Si no está definida, usa el dominio de producción actual como respaldo.
// Para cambiarlo: agregar VITE_SITE_URL=https://tudominio.com en el archivo .env
export const SITE_URL = (import.meta.env.VITE_SITE_URL || 'https://gaddyel.vercel.app').replace(/\/$/, '');
const DOMAIN = SITE_URL;
const PHONE = SCHEMA_CONTACT.telephone;
const EMAIL = SCHEMA_CONTACT.email;

export const slugifyProductName = (name) => String(name || 'producto')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-|-$/g, '') || 'producto';

export const getProductIdFromRoute = (routeId) => {
  const value = String(routeId || '');
  const mongoId = value.match(/(?:^|-)([a-f\d]{24})$/i);
  return mongoId ? mongoId[1] : value;
};

export const productPath = (name, id) => `/catalogo/${slugifyProductName(name)}-${id}`;

/**
 * Configuración de metadatos por página
 * Estructura:
 * {
 *   title: string (claro, único y fiel al contenido de la página)
 *   description: string (resumen conciso del contenido visible)
 *   og: { title, description, type, image? }
 * }
 */
const PAGES = {
  inicio: {
    title: 'Blanquería personalizada para estética y spa | Gaddyel',
    description: 'Blanquería profesional para centros de estética, spas y gabinetes. Vinchas para skincare y tratamientos faciales, batas y toallas bordadas con tu logo. Envíos en Argentina.',
    og: {
      type: 'website',
      title: 'Blanquería personalizada para estética y spa | Gaddyel',
      description: 'Vinchas para skincare, batas y toallas bordadas para centros de estética, spas y gabinetes. Envíos en Argentina.',
      image: `${DOMAIN}/og-home.jpg`
    }
  },
  
  catalogo: {
    title: 'Blanquería para estética y spa: vinchas, batas y toallas | Gaddyel',
    description: 'Encontrá vinchas personalizadas para skincare y tratamientos faciales, batas y toallas bordadas para centros de estética, spas y gabinetes. Envíos en Argentina.',
    og: {
      type: 'website',
      title: 'Blanquería para estética y spa: vinchas, batas y toallas | Gaddyel',
      description: 'Vinchas para skincare y tratamientos faciales, batas y toallas bordadas para profesionales. Envíos en Argentina.',
      image: `${DOMAIN}/og-catalogo.jpg`
    }
  },
  
  contacto: {
    title: 'Contactar Gaddyel | Personalización de Blanquería para Estética y Spa',
    description: 'Contactanos para conocer nuestras opciones de personalización. Asesoramiento gratuito sobre bordado de logos, mínimos y envíos a todo Argentina.',
    og: {
      type: 'website',
      title: 'Contacto - Gaddyel Blanquería Personalizada',
      description: 'Estamos aquí para ayudarte. Consulta sin cargo sobre tu proyecto.',
      image: `${DOMAIN}/og-contact.jpg`
    }
  },
  
  nosotros: {
    title: 'Sobre Gaddyel | Blanquería personalizada para estética y spa',
    description: 'Conocé Gaddyel: blanquería profesional personalizada para centros de estética, spas y gabinetes. Vinchas faciales, batas y toallas con bordado de logo.',
    og: {
      type: 'website',
      title: 'Sobre Gaddyel | Blanquería personalizada para estética y spa',
      description: 'Blanquería profesional personalizada para centros de estética, spas y gabinetes. Vinchas faciales, batas y toallas con bordado de logo.',
      image: `${DOMAIN}/og-about.jpg`
    }
  },
  
  proceso: {
    title: 'Nuestro Proceso de Personalización | Gaddyel Blanquería',
    description: 'Conocé cómo llevamos a cabo la personalización de tu blanquería: desde el diseño hasta la entrega. Proceso transparente y garantizado.',
    og: {
      type: 'website',
      title: 'Nuestro Proceso - Gaddyel',
      description: 'Pasos claros para tu proyecto personalizado.',
      image: `${DOMAIN}/og-proceso.jpg`
    }
  }
};

/**
 * Función principal para obtener metadatos de una página
 * 
 * @param {string} pageName - Nombre de la página ('inicio', 'catalogo', etc.)
 * @param {Object} options - Opciones adicionales
 * @returns {Object} { title, description, og, canonical }
 */
export const seoMeta = {
  page: (pageName, options = {}) => {
    const pageConfig = PAGES[pageName] || PAGES.inicio;
    const canonical = options.path
      ? `${DOMAIN}${options.path}`
      : `${DOMAIN}/`;

    return {
      title: options.customTitle || pageConfig.title,
      description: options.customDescription || pageConfig.description,
      canonical,
      og: {
        ...pageConfig.og,
        ...options.og,
        url: canonical,
        site_name: BRAND,
        locale: 'es_AR'
      }
    };
  },

  /**
   * Generar metadatos para página de detalle de producto
   * 
   * @param {Object} producto - { nombre, descripcion, precio, imagenSrc, categoria }
   * @param {string} productId - ID del producto para URL
   * @returns {Object} Metadatos del producto
   */
  product: (producto, productId) => {
    const {
      nombre = 'Producto Gaddyel',
      descripcionCompleta,
      descripcion,
      precio,
      imagenSrc,
      categoria = 'estética y spa',
      personalizable = false
    } = producto;
    const isVincha = /vincha/i.test(`${nombre} ${categoria}`);
    const productContext = isVincha ? 'para skincare y tratamientos faciales' : 'para estética y spa';
    const title = `${nombre}${personalizable ? ' personalizada' : ''} ${productContext} | Gaddyel`;
    const detail = String(descripcionCompleta || descripcion || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    const descriptionParts = [
      `${nombre} ${productContext}.`,
      personalizable ? 'Personalizable con bordado de logo.' : '',
      detail
    ].filter(Boolean);
    let desc = descriptionParts.join(' ');
    if (desc.length > 160) {
      const shortened = desc.slice(0, 159);
      const lastSpace = shortened.lastIndexOf(' ');
      desc = `${shortened.slice(0, lastSpace > 0 ? lastSpace : 159).replace(/[\s,:;.]+$/, '')}…`;
    }

    return {
      title,
      description: desc,
      canonical: `${DOMAIN}${productPath(nombre, productId)}`,
      og: {
        type: 'product',
        title,
        description: desc,
        image: imagenSrc,
        url: `${DOMAIN}${productPath(nombre, productId)}`,
        site_name: BRAND,
        locale: 'es_AR',
        price: precio,
        currency: 'ARS'
      }
    };
  },

};

/**
 * CONSTANTES GLOBALES para Schema.org
 */
// Datos de organización sin dirección local, pendiente de confirmar una ubicación física pública.
export const ORGANIZATION = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'Gaddyel',
  alternateName: 'Gaddyel Blanquería Personalizada',
  description: 'Blanquería profesional personalizada para centros de estética, spas y gabinetes en Argentina',
  url: DOMAIN,
  telephone: PHONE,
  email: EMAIL,
  sameAs: SCHEMA_CONTACT.sameAs,
  areaServed: {
    '@type': 'Country',
    name: 'Argentina'
  },
  knowsAbout: [
    'Textiles de estética',
    'Bordado personalizado',
    'Blanquería premium',
    'Personalización industrial'
  ]
};

export default seoMeta;
