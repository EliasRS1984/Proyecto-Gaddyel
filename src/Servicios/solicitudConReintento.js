import axiosInstance from './axiosInstance';

export const STARTUP_REQUEST_OPTIONS = { timeout: 75000, maxRetries: 0 };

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

// Startup continues until a page receives data or the visitor leaves it.
export const cargarDatos = async ({
    cargar, signal, reintentar, onAttempt, onData, onError, shouldRetry = () => true
}) => {
    let delay = 5000;
    while (!signal.aborted) {
        onAttempt?.();
        try {
            const data = await cargar(signal);
            if (!signal.aborted) onData(data);
            return;
        } catch (error) {
            if (signal.aborted) return;
            onError?.(error);
            if (!reintentar || !shouldRetry(error)) return;
            if (!await esperar(delay, signal)) return;
            delay = Math.min(delay * 2, 30000);
        }
    }
};
