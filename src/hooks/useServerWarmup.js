import { useCallback, useEffect, useRef, useState } from 'react';

const SCREEN_DELAY_MS = 700;
const READY_SCREEN_DELAY_MS = 350;
const PROGRESS_INTERVAL_MS = 550;
const LONG_WAIT_MS = 15000;

const needsStartupData = (pathname) => {
    const path = pathname.replace(/\/+$/, '') || '/';
    return path === '/' || path === '/catalogo' || /^\/catalogo\/[^/]+$/.test(path);
};

/**
 * The first usable response from the current page releases the startup screen.
 * Once released, normal navigation uses the loading states of each page.
 */
const useServerWarmup = (pathname) => {
    const [isReady, setIsReady] = useState(() => !needsStartupData(pathname));
    const [isScreenVisible, setIsScreenVisible] = useState(false);
    const [connectionDelayed, setConnectionDelayed] = useState(false);
    const [progress, setProgress] = useState(5);
    const [retryToken, setRetryToken] = useState(0);
    const readyRef = useRef(isReady);
    const screenShownRef = useRef(false);
    const pathnameRef = useRef(pathname);
    pathnameRef.current = pathname;

    const reportCriticalContentStatus = useCallback((nextStatus) => {
        if (readyRef.current || pathnameRef.current !== pathname) return;

        if (nextStatus === 'ready') {
            readyRef.current = true;
            setConnectionDelayed(false);
            setIsReady(true);
        } else if (nextStatus === 'error') {
            setConnectionDelayed(true);
        }
    }, [pathname]);

    useEffect(() => {
        if (!isReady && !needsStartupData(pathname)) {
            readyRef.current = true;
            setIsReady(true);
        }
    }, [isReady, pathname]);

    useEffect(() => {
        if (isReady) return undefined;

        const showTimer = window.setTimeout(() => {
            screenShownRef.current = true;
            setIsScreenVisible(true);
        }, SCREEN_DELAY_MS);
        const delayedTimer = window.setTimeout(() => setConnectionDelayed(true), LONG_WAIT_MS);
        const progressTimer = window.setInterval(() => {
            setProgress((current) => Math.min(92, current + 2));
        }, PROGRESS_INTERVAL_MS);

        return () => {
            window.clearTimeout(showTimer);
            window.clearTimeout(delayedTimer);
            window.clearInterval(progressTimer);
        };
    }, [isReady, pathname, retryToken]);

    useEffect(() => {
        if (!isReady) return undefined;

        setProgress(100);
        if (!screenShownRef.current) {
            setIsScreenVisible(false);
            return undefined;
        }

        const hideTimer = window.setTimeout(() => setIsScreenVisible(false), READY_SCREEN_DELAY_MS);
        return () => window.clearTimeout(hideTimer);
    }, [isReady]);

    const retry = useCallback(() => {
        if (readyRef.current) return;
        screenShownRef.current = true;
        setIsScreenVisible(true);
        setConnectionDelayed(false);
        setProgress(8);
        setRetryToken((current) => current + 1);
    }, []);

    return {
        status: isReady ? 'ready' : 'checking',
        isStarting: !isReady,
        progress,
        connectionDelayed,
        isScreenVisible,
        retryToken,
        reportCriticalContentStatus,
        retry
    };
};

export default useServerWarmup;
