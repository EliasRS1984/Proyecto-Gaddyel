import { useState, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../../Context/CartContext';
import { useOrder } from '../../Context/OrderContext';
import { useAuth } from '../../hooks/useAuth';
import orderService from '../../Servicios/orderService';
import * as authService from '../../Servicios/authService';
import { validateForm, formatField, INITIAL_FORM_STATE } from '../../Servicios/checkoutSchema';
import { logger } from '../../utils/logger';
import { useShippingConfig } from '../../hooks/useShippingConfig';

/**
 * Hook personalizado para manejar el estado y lógica del checkout
 * Separa la lógica de negocio de la UI
 */
export const useCheckoutState = () => {
    const navigate = useNavigate();
    const { cartItems, total, clearCart, isEmpty } = useCart();
    const { createOrder, isLoading: orderLoading, lastError, clearError } = useOrder();
    const { isAuthenticated, cliente, refrescarPerfil } = useAuth();

    // Lee la regla de envío gratis del servidor (la misma que usa el carrito y el FAQ)
    const { cantidadMinima, montoParaEnvioGratis, costoEnvio: costoEnvioBase, habilitarEnvioGratis } = useShippingConfig();

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [touched, setTouched] = useState({});
    const [fieldErrors, setFieldErrors] = useState({});
    const [isEditingAddress, setIsEditingAddress] = useState(false);

    // Inicializar formData con datos del cliente o localStorage
    const [formData, setFormData] = useState(() => {
        if (isAuthenticated && cliente) {
            return {
                nombre: cliente.nombre || '',
                email: cliente.email || '',
                whatsapp: cliente.whatsapp || '',
                domicilio: cliente.domicilio || cliente.direccion || '',
                localidad: cliente.localidad || cliente.ciudad || '',
                provincia: cliente.provincia || '',
                codigoPostal: cliente.codigoPostal || '',
                notasAdicionales: ''
            };
        }

        const saved = localStorage.getItem('checkoutDraft');
        if (saved) {
            try {
                const parsed = JSON.parse(saved);
                // Verificar que el borrador no tenga más de 24h (PII no debe quedar para siempre)
                const MAX_DRAFT_AGE_MS = 24 * 60 * 60 * 1000;
                if (parsed._savedAt && Date.now() - parsed._savedAt > MAX_DRAFT_AGE_MS) {
                    localStorage.removeItem('checkoutDraft');
                    return INITIAL_FORM_STATE;
                }
                // Eliminar el campo interno antes de usarlo como formData
                const { _savedAt: _removed, ...formDataRestored } = parsed;
                return formDataRestored;
            } catch {
                localStorage.removeItem('checkoutDraft');
                return INITIAL_FORM_STATE;
            }
        }
        return INITIAL_FORM_STATE;
    });

    // Auto-guardar borrador en localStorage con marca de tiempo.
    // El borrador expira en 24h para no dejar datos personales (PII) guardados indefinidamente.
    // Se limpia al completar el pago en handleSubmit.
    useEffect(() => {
        const timer = setTimeout(() => {
            localStorage.setItem('checkoutDraft', JSON.stringify({ ...formData, _savedAt: Date.now() }));
        }, 500);
        return () => clearTimeout(timer);
    }, [formData]);

    // Sincronizar errores del contexto
    useEffect(() => {
        if (lastError) {
            setError(lastError);
        }
    }, [lastError]);

    /**
     * Validar un campo específico
     */
    const performFieldValidation = useCallback((name, value) => {
        const testData = { [name]: value };
        const validation = validateForm(testData);
        return validation.errors[name] || '';
    }, []);

    /**
     * Validar todo el formulario
     */
    const performFormValidation = useCallback(() => {
        const validation = validateForm(formData);
        setFieldErrors(validation.errors);
        return validation.isValid;
    }, [formData]);

    /**
     * Manejar cambios en campos del formulario
     */
    const handleChange = useCallback((e) => {
        const { name, value } = e.target;
        const formattedValue = formatField(name, value);

        setFormData(prev => ({ ...prev, [name]: formattedValue }));

        if (touched[name]) {
            const error = performFieldValidation(name, formattedValue);
            setFieldErrors(prev => ({ ...prev, [name]: error }));
        }
    }, [touched, performFieldValidation]);

    /**
     * Manejar blur en campos
     */
    const handleBlur = useCallback((e) => {
        const { name, value } = e.target;
        setTouched(prev => ({ ...prev, [name]: true }));

        let finalValue = value;
        if (['domicilio', 'localidad', 'provincia', 'nombre'].includes(name)) {
            finalValue = value.trim();
            setFormData(prev => ({ ...prev, [name]: finalValue }));
        }

        const error = performFieldValidation(name, finalValue);
        setFieldErrors(prev => ({ ...prev, [name]: error }));
    }, [performFieldValidation]);

    /**
     * Manejar envío del formulario
     */
    const handleSubmit = useCallback(async (e) => {
        e.preventDefault();
        
        const cantidadProductos = cartItems.reduce((sum, item) => sum + (item.cantidad || 0), 0);
        logger.debug('[Checkout] handleSubmit iniciado', {
            cartItemsLength: cantidadProductos,
            isEmpty
        });

        if (cantidadProductos < cantidadMinima) {
            const faltantes = cantidadMinima - cantidadProductos;
            setError(`Necesitás ${faltantes} ${faltantes === 1 ? 'producto más' : 'productos más'} para continuar (mínimo ${cantidadMinima})`);
            return;
        }

        // Validar formulario
        const isValid = performFormValidation();
        if (!isValid) {
            logger.warn('[Checkout] Validación fallida', fieldErrors);
            setError('Por favor completa todos los campos correctamente');
            return;
        }

        // Para usuarios autenticados, verificar dirección completa
        if (isAuthenticated) {
            const direccionCompleta =
                (formData.domicilio || cliente.domicilio || cliente.direccion) &&
                (formData.localidad || cliente.localidad || cliente.ciudad) &&
                (formData.provincia || cliente.provincia) &&
                (formData.codigoPostal || cliente.codigoPostal);

            if (!direccionCompleta) {
                setError('Por favor completa todos los campos de dirección antes de continuar');
                setIsEditingAddress(true);
                return;
            }
        }

        setLoading(true);
        setError('');
        clearError();

        try {
            // Actualizar perfil si hay cambios en dirección
            if (isAuthenticated && cliente) {
                const direccionCambio =
                    formData.domicilio !== (cliente.domicilio || cliente.direccion) ||
                    formData.localidad !== (cliente.localidad || cliente.ciudad) ||
                    formData.provincia !== cliente.provincia ||
                    formData.codigoPostal !== cliente.codigoPostal;

                if (direccionCambio) {
                    try {
                        await authService.actualizarPerfil({
                            domicilio: formData.domicilio,
                            localidad: formData.localidad,
                            provincia: formData.provincia,
                            codigoPostal: formData.codigoPostal
                        });
                        await refrescarPerfil();
                        logger.success('[Checkout] Perfil actualizado');
                    } catch (error) {
                        logger.warn('[Checkout] Error al actualizar perfil', error);
                    }
                }
            }

            // Calcular totales usando la misma lógica que el backend (SystemConfig.calcularEnvio)
            const subtotal = total;
            const costoEnvio = orderService.calculateShipping(subtotal, montoParaEnvioGratis, costoEnvioBase, habilitarEnvioGratis);
            const totalFinal = subtotal + costoEnvio;

            // Preparar datos para crear orden
            const checkoutData = {
                ...formData,
                clienteId: cliente?._id || null,
                cantidadProductos,
                subtotal,
                costoEnvio,
                total: totalFinal
            };

            logger.debug('[Checkout] Enviando datos', checkoutData);

            // Crear orden
            // OrderContext ya enriquece la respuesta con items y datosComprador
            // y la persiste en localStorage a través de su efecto automático.
            const resultado = await createOrder(checkoutData, cartItems);

            logger.success('[Checkout] Orden creada', resultado.ordenId);

            // Limpiar carrito
            clearCart();
            localStorage.removeItem('checkoutDraft');

            // Redireccionar según resultado
            if (resultado.checkoutUrl) {
                window.location.href = resultado.checkoutUrl;
            } else {
                navigate(`/pedido-confirmado/${resultado.ordenId}`);
            }

        } catch (err) {
            logger.error('[Checkout] Error', err);
            setError(err.message || 'Error al procesar el pedido');
        } finally {
            setLoading(false);
        }
    }, [
        cartItems,
        isEmpty,
        performFormValidation,
        fieldErrors,
        isAuthenticated,
        formData,
        cliente,
        clearError,
        refrescarPerfil,
        total,
        createOrder,
        clearCart,
        navigate,
        cantidadMinima,
        montoParaEnvioGratis,
        costoEnvioBase,
        habilitarEnvioGratis
    ]);

    return {
        // Estado
        formData,
        loading: loading || orderLoading,
        error,
        fieldErrors,
        touched,
        isEditingAddress,
        isEmpty,
        cartItems,
        total,
        checkoutEnabled: cartItems.reduce((sum, item) => sum + (item.cantidad || 0), 0) >= cantidadMinima,
        minimumProducts: cantidadMinima,

        // Funciones
        handleChange,
        handleBlur,
        handleSubmit,
        setIsEditingAddress,
        
        // Info del cliente
        isAuthenticated,
        cliente
    };
};

export default useCheckoutState;
