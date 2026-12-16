import { useCallback, useEffect, useRef, useState } from 'react';
import axiosInstance from '../Servicios/axiosInstance';

const HEALTH_CHECK_TIMEOUT_MS = 75000;
const SCREEN_DELAY_MS = 700;
const READY_SCREEN_DELAY_MS = 350;
const PROGRESS_INTERVAL_MS = 550;
const AUTO_RETRY_DELAY_MS = 5000;

/**
 * Waits for the backend and, on product routes, for the data needed by the
 * first view. The loading screen only closes when both are ready.
 */
const useServerWarmup = ({ waitForCriticalContent = false } = {}) => {
    const [healthReady, setHealthReady] = useState(false);
    const [criticalContentStatus, setCriticalContentStatus] = useState(waitForCriticalContent ? 'loading' : 'ready');
    const [healthDelayed, setHealthDelayed] = useState(false);
    const [progress, setProgress] = useState(5);
    const [isScreenVisible, setIsScreenVisible] = useState(false);
    const [retryToken, setRetryToken] = useState(0);

    const attemptRef = useRef(0);
    const controllerRef = useRef(null);
    const timersRef = useRef({ show: null, progress: null, hide: null, retry: null });
    const screenWasShownRef = useRef(false);
    const startupReadyRef = useRef(false);

    const isReady = healthReady && criticalContentStatus === 'ready';
    const status = isReady ? 'ready' : 'checking';
    const connectionDelayed = healthDelayed || criticalContentStatus === 'error';

    const clearTimers = useCallback(() => {
        window.clearTimeout(timersRef.current.show);
        window.clearTimeout(timersRef.current.hide);
        window.clearTimeout(timersRef.current.retry);
        window.clearInterval(timersRef.current.progress);
        timersRef.current = { show: null, progress: null, hide: null, retry: null };
    }, []);

    const reportCriticalContentStatus = useCallback((nextStatus) => {
        if (!waitForCriticalContent || startupReadyRef.current) return;
        if (!['loading', 'ready', 'error'].includes(nextStatus)) return;

        setCriticalContentStatus(nextStatus);
    }, [waitForCriticalContent]);

    const checkServer = useCallback(({ manual = false } = {}) => {
        clearTimers();
        controllerRef.current?.abort();

        const attempt = attemptRef.current + 1;
        attemptRef.current = attempt;
        screenWasShownRef.current = manual;

        setHealthReady(false);
        setHealthDelayed(false);
        setProgress(manual ? 8 : 5);
        setIsScreenVisible(manual);

        if (manual && waitForCriticalContent) {
            setCriticalContentStatus('loading');
        }

        if (!manual) {
            timersRef.current.show = window.setTimeout(() => {
                if (attemptRef.current !== attempt) return;
                screenWasShownRef.current = true;
                setIsScreenVisible(true);
            }, SCREEN_DELAY_MS);
        }

        timersRef.current.progress = window.setInterval(() => {
            if (attemptRef.current !== attempt) return;
            setProgress((current) => Math.min(92, current + 2));
        }, PROGRESS_INTERVAL_MS);

        const requestHealth = async () => {
            if (attemptRef.current !== attempt) return;

            const controller = new AbortController();
            controllerRef.current = controller;

            try {
                await axiosInstance.get('/api/health', {
                    timeout: HEALTH_CHECK_TIMEOUT_MS,
                    signal: controller.signal
                });

                if (attemptRef.current !== attempt) return;
                setHealthReady(true);
                setHealthDelayed(false);
            } catch {
                if (attemptRef.current !== attempt || controller.signal.aborted) return;

                setHealthReady(false);
                setHealthDelayed(true);

                screenWasShownRef.current = true;
                setIsScreenVisible(true);

                timersRef.current.retry = window.setTimeout(requestHealth, AUTO_RETRY_DELAY_MS);
            }
        };

        requestHealth();
    }, [clearTimers, waitForCriticalContent]);

    useEffect(() => {
        checkServer();

        return () => {
            attemptRef.current += 1;
            controllerRef.current?.abort();
            clearTimers();
        };
    }, [checkServer, clearTimers]);

    useEffect(() => {
        startupReadyRef.current = isReady;
        if (!isReady) return;

        clearTimers();
        setProgress(100);

        if (screenWasShownRef.current) {
            timersRef.current.hide = window.setTimeout(() => {
                setIsScreenVisible(false);
            }, READY_SCREEN_DELAY_MS);
        } else {
            setIsScreenVisible(false);
        }
    }, [clearTimers, isReady]);

    const retry = useCallback(() => {
        if (waitForCriticalContent) setRetryToken((current) => current + 1);
        checkServer({ manual: true });
    }, [checkServer, waitForCriticalContent]);

    return {
        status,
        progress,
        connectionDelayed,
        isScreenVisible,
        retryToken,
        reportCriticalContentStatus,
        retry
    };
};

export default useServerWarmup;
