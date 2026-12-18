// ============================================================
// ¿QUÉ ES ESTO?
// Funciones que se comunican con el servidor para traer la lista
// de productos del catálogo y los detalles de un producto en
// particular.
//
// ¿CÓMO FUNCIONA?
// 1. Cada función hace una solicitud al servidor con los filtros
//    o el ID que recibe.
// 2. Si el servidor tarda o falla (cold start de Render), reintenta
//    automáticamente hasta 3 veces antes de mostrar un error.
// 3. Retorna los datos listos para que el componente los muestre.
//
// ¿DÓNDE BUSCAR SI HAY PROBLEMAS?
// - ¿Productos no cargan? → Revisar obtenerProductos() y la URL de API.
// - ¿Un producto no se encuentra? → Revisar obtenerProductoPorId().
// - ¿Timeout recurrente? → El servidor puede estar en cold start.
//   El manejo de reintentos está en solicitudConReintento.js.
// ============================================================

import { getConReintento } from './solicitudConReintento';
import { logger } from '../utils/logger';

/**
 * ✅ Reintentos con backoff exponencial para manejar Cold Start de Render
 * 
 * FLUJO:
 * - Reintento 1: Falla inmediatamente
 * - Espera 1s → Reintento 2
 * - Espera 2s → Reintento 3
 * - Espera 4s → Reintento 4 (máximo)
 * 
 * Esto da tiempo a Render (~20-30s) para despertar del Cold Start
 */
/**
 * ✅ MEJORADO: Obtiene todos los productos con paginación servidor
 * Backend ahora retorna: { data: [], pagination: { total, page, limit, pages } }
 * 
 * MANEJO DE COLD START:
 * - Reintentos automáticos cada 1s, 2s, 4s
 * - El tiempo de espera depende de la solicitud.
 * - Máximo 3 reintentos antes de fallar
 */
export const obtenerProductos = async (params = {}, options = {}) => {
    try {
        logger.debug("📤 GET /productos", params);
        
        // Construir query string
        const queryParams = new URLSearchParams({
            page: params.page || 1,
            limit: params.limit || 12,
            sortBy: params.sortBy || 'createdAt',
            sortDir: params.sortDir || -1,
            ...params
        });
        
        const respuesta = await getConReintento(`/api/productos?${queryParams.toString()}`, options);
        const resultado = respuesta.data;
        
        // ✅ Backend retorna { data, pagination }
        const productos = resultado?.data ?? resultado;
        if (!Array.isArray(productos)) throw new Error('Formato de productos inválido.');
        
        logger.debug("✅ Productos cargados:", productos.length, "items");
        logger.debug("📊 Paginación:", resultado?.pagination);
        
        // Retornar estructura compatible con frontend
        return {
            productos,
            pagination: resultado?.pagination || null
        };
    } catch (error) {
        if (options.signal?.aborted) throw error;
        if (error.code === 'ECONNABORTED') {
            if (!options.silencioso) logger.error('[productosService] Timeout en solicitud de productos');
            throw new Error('La solicitud tardó demasiado. Por favor, intenta de nuevo.');
        }
        if (!options.silencioso) logger.error('[productosService] Error cargando productos:', error.message);
        throw new Error('No se pudieron cargar los productos. Por favor, intenta más tarde.');
    }
};

// Obtiene los productos marcados como 'destacados' directamente desde el endpoint
// específico del backend, sin pasar por la paginación general.
// Esto evita que un producto destacado quede fuera si hay más de 12 productos en total.
export const obtenerProductosDestacados = async (options = {}) => {
    try {
        logger.debug('📤 GET /productos/destacados');
        const respuesta = await getConReintento('/api/productos/destacados', options);
        const productos = respuesta.data;
        if (!Array.isArray(productos)) throw new Error('Formato de destacados inválido.');
        logger.debug('✅ Destacados cargados:', productos.length);
        return productos;
    } catch (error) {
        if (options.signal?.aborted) throw error;
        if (error.code === 'ECONNABORTED') {
            if (!options.silencioso) logger.error('[productosService] Timeout en solicitud de destacados');
            throw new Error('La solicitud tardó demasiado. Por favor, intenta de nuevo.');
        }
        if (!options.silencioso) logger.error('[productosService] Error cargando destacados:', error.message);
        throw new Error('No se pudieron cargar los productos destacados.');
    }
};

// Obtiene un producto por ID con reintentos automáticos.
export const obtenerProductoPorId = async (id, options = {}) => {
    try {
        logger.debug(`📤 GET /productos/${id}`);
        const respuesta = await getConReintento(`/api/productos/${id}`, options);
        const producto = respuesta.data;
        if (!producto) {
            const notFoundError = new Error('Producto no encontrado.');
            notFoundError.status = 404;
            throw notFoundError;
        }
        logger.debug("✅ Producto cargado:", producto.nombre);
        return producto;
    } catch (error) {
        if (options.signal?.aborted) throw error;
        const normalizedError = new Error(
            error.code === 'ECONNABORTED'
                ? 'La solicitud tardó demasiado.'
                : 'Error al obtener el producto'
        );
        normalizedError.status = error.status ?? error.response?.status;

        if (error.code === 'ECONNABORTED') {
            if (!options.silencioso) logger.error('[productosService] Timeout en solicitud de producto');
            throw normalizedError;
        }
        if (!options.silencioso) logger.error('[productosService] Error cargando producto:', error.message);
        throw normalizedError;
    }
};
