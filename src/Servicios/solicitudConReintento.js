import axiosInstance from './axiosInstance';
import { logger } from '../utils/logger';

export const STARTUP_REQUEST_OPTIONS = { timeout: 75000, maxRetries: 0, silencioso: true };

const RECHECK_INTERVAL_MS = 4000;
const RECHECK_TIMEOUT_MS = 8000;
const POST_STARTUP_RECOVERY_MS = 30000;

const esperar = (ms, signal) => new Promise((resolve) => {
    if (signal?.aborted) {
        resolve(false);
        return;
    }

    const onAbort = () => {
        window.clearTimeout(timer);
        resolve(false);
    };
    const timer = window.setTimeout(() => {
        signal?.removeEventListener('abort', onAbort);
        resolve(true);
    }, ms);
    signal?.addEventListener('abort', onAbort, { once: true });
});

export const getConReintento = async (url, { signal, timeout, maxRetries = 3 } = {}) => {
    for (let attempt = 0; ; attempt += 1) {
        try {
            return await axiosInstance.get(url, {
                signal,
                timeout: timeout ?? (attempt === 0 ? 35000 : 20000)
            });
        } catch (error) {
            const status = error.response?.status;
            const retryable = status === 502 || status === 503
                || error.code === 'ECONNABORTED'
                || error.message?.toLowerCase().includes('timeout')
                || error.message?.toLowerCase().includes('network error');

            if (signal?.aborted || !retryable || attempt >= maxRetries) throw error;
            if (!await esperar(Math.min(1000 * 2 ** attempt, 8000), signal)) throw error;
        }
    }
};

// During startup, keep one long request alive and check for a newer response
// with one short request at a time. The first usable response cancels the rest.
export const cargarDatos = async ({
    cargar, signal, reintentar, onAttempt, onData, onError, shouldRetry = () => true
}) => {
    const seguirIntentando = typeof reintentar === 'function' ? reintentar : () => reintentar;
    if (signal.aborted) return;

    if (!seguirIntentando()) {
        onAttempt?.();
        try {
            const data = await cargar(signal);
            if (!signal.aborted) onData(data);
        } catch (error) {
            if (!signal.aborted) onError?.(error, { retrying: false });
        }
        return;
    }

    const session = new AbortController();
    const stop = () => session.abort();
    signal.addEventListener('abort', stop, { once: true });
    let recoveryDeadline = null;
    const puedeRecuperar = () => {
        if (seguirIntentando()) return true;
        recoveryDeadline ??= Date.now() + POST_STARTUP_RECOVERY_MS;
        return Date.now() < recoveryDeadline;
    };

    const aceptar = (data) => {
        if (session.signal.aborted) return;
        onData(data);
        stop();
    };

    const solicitudLarga = async () => {
        let delay = 5000;
        let warned = false;
        while (!session.signal.aborted) {
            onAttempt?.();
            try {
                aceptar(await cargar(session.signal));
                return;
            } catch (error) {
                if (session.signal.aborted) return;
                const retrying = puedeRecuperar() && shouldRetry(error);
                if (retrying && !warned) {
                    logger.warn('[carga inicial] La respuesta está pendiente. Se seguirá intentando.', error.message);
                    warned = true;
                }
                onError?.(error, { retrying });
                if (!retrying) {
                    stop();
                    return;
                }
                if (!await esperar(delay, session.signal)) return;
                delay = Math.min(delay * 2, 30000);
            }
        }
    };

    const consultasBreves = async () => {
        let delay = RECHECK_INTERVAL_MS;
        while (!session.signal.aborted && puedeRecuperar()) {
            if (!await esperar(delay, session.signal) || !puedeRecuperar()) return;

            const request = new AbortController();
            const abortRequest = () => request.abort();
            session.signal.addEventListener('abort', abortRequest, { once: true });
            const timeout = window.setTimeout(abortRequest, RECHECK_TIMEOUT_MS);
            const started = Date.now();

            try {
                const data = await cargar(request.signal);
                if (!request.signal.aborted) aceptar(data);
            } catch (error) {
                if (session.signal.aborted) return;
                if (!request.signal.aborted && !shouldRetry(error)) {
                    onError?.(error, { retrying: false });
                    stop();
                    return;
                }
            } finally {
                window.clearTimeout(timeout);
                session.signal.removeEventListener('abort', abortRequest);
            }

            delay = Math.max(0, RECHECK_INTERVAL_MS - (Date.now() - started));
        }
    };

    try {
        await Promise.all([solicitudLarga(), consultasBreves()]);
    } finally {
        stop();
        signal.removeEventListener('abort', stop);
    }
};
