import { getConReintento } from './solicitudConReintento';
import { logger } from '../utils/logger';

const carouselService = {
    getCarouselImages: async ({ throwOnError = false, ...options } = {}) => {
        try {
            const response = await getConReintento('/api/carousel/public', options);
            const images = response.data?.data;
            if (!Array.isArray(images)) {
                throw new Error('La respuesta del carrusel no tiene un formato válido.');
            }
            return images;
        } catch (error) {
            if (options.signal?.aborted) throw error;
            if (!options.silencioso) logger.error('[carouselService] Error al obtener carrusel:', error.message);
            if (throwOnError) throw new Error('No se pudo cargar el carrusel de productos.');
            return [];
        }
    }
};

export default carouselService;
