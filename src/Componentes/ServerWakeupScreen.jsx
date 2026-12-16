import React, { useCallback, useEffect, useRef, useState } from 'react';
import LogoGaddyel from '../Activos/Imagenes/Logo-Gaddyel.png';
import bata2 from '../Activos/Imagenes/PantallaCarga/bata-2.jpg';
import bata from '../Activos/Imagenes/PantallaCarga/bata.jpg';
import campo from '../Activos/Imagenes/PantallaCarga/campo.jpg';
import pareo2 from '../Activos/Imagenes/PantallaCarga/pareo-2.jpg';
import pareo3 from '../Activos/Imagenes/PantallaCarga/pareo-3.jpg';
import pareo4 from '../Activos/Imagenes/PantallaCarga/pareo-4.jpg';
import pareo from '../Activos/Imagenes/PantallaCarga/pareo.jpg';
import toallas2 from '../Activos/Imagenes/PantallaCarga/toallas-2.jpg';
import toallas3 from '../Activos/Imagenes/PantallaCarga/toallas-3.jpg';
import toallas from '../Activos/Imagenes/PantallaCarga/toallas.jpg';
import vinchas from '../Activos/Imagenes/PantallaCarga/vinchas.jpg';

const slides = [
    {
        src: bata2,
        alt: 'Bata de Satén',
        title: 'Batas de Satén',
        description: 'Batas de Satén de alta calidad para ofrecer comodidad y estilo en tu espacio.'
    },
    {
        src: bata,
        alt: 'Bata de Satén',
        title: 'Batas de Satén',
        description: 'Batas de Satén de alta calidad para ofrecer comodidad y estilo en tu espacio.'
    },
    {
        src: campo,
        alt: 'Campo (baberito)',
        title: 'Blanquería profesional para spa',
        description: 'Baberito de alta calidad para ofrecer comodidad y estilo en tu espacio.'
    },
    {
        src: pareo2,
        alt: 'Pareo',
        title: 'Blanquería profesional para spa',
        description: 'Pareo de alta calidad para ofrecer comodidad y estilo en tu espacio.'
    },
    {
        src: pareo3,
        alt: 'Pareo',
        title: 'Blanquería profesional para spa',
        description: 'Pareo de alta calidad para ofrecer comodidad y estilo en tu espacio.'
    },
    {
        src: pareo4,
        alt: 'Pareo',
        title: 'Blanquería profesional para spa',
        description: 'Pareo de alta calidad para ofrecer comodidad y estilo en tu espacio.'
    },
    {
        src: pareo,
        alt: 'Pareo',
        title: 'Blanquería profesional para spa',
        description: 'Pareo de alta calidad para ofrecer comodidad y estilo en tu espacio.'
    },
    {
        src: toallas2,
        alt: 'Toallas',
        title: 'Blanquería profesional para spa',
        description: 'Toallas de alta calidad para ofrecer comodidad y estilo en tu espacio.'
    },
    {
        src: toallas3,
        alt: 'Toallas',
        title: 'Blanquería profesional para spa',
        description: 'Toallas de alta calidad para ofrecer comodidad y estilo en tu espacio.'
    },
    {
        src: toallas,
        alt: 'Toallas',
        title: 'Blanquería profesional para spa',
        description: 'Toallas de alta calidad para ofrecer comodidad y estilo en tu espacio.'
    },
    {
        src: vinchas,
        alt: 'Vinchas',
        title: 'Blanquería profesional para spa',
        description: 'Vinchas de alta calidad para ofrecer comodidad y estilo en tu espacio.'
    }

];

const ServerWakeupScreen = ({ status, progress, connectionDelayed, onRetry }) => {
    const [activeSlide, setActiveSlide] = useState(0);
    const [isPaused, setIsPaused] = useState(false);
    const [isDocumentVisible, setIsDocumentVisible] = useState(true);
    const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
    const touchStartXRef = useRef(null);

    const goToSlide = useCallback((index) => {
        const nextIndex = (index + slides.length) % slides.length;
        setActiveSlide(nextIndex);
    }, []);

    const goNext = useCallback(() => goToSlide(activeSlide + 1), [activeSlide, goToSlide]);
    const goPrevious = useCallback(() => goToSlide(activeSlide - 1), [activeSlide, goToSlide]);

    useEffect(() => {
        const updateVisibility = () => setIsDocumentVisible(!document.hidden);
        document.addEventListener('visibilitychange', updateVisibility);
        return () => document.removeEventListener('visibilitychange', updateVisibility);
    }, []);

    useEffect(() => {
        const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
        const updateMotionPreference = () => setPrefersReducedMotion(motionQuery.matches);
        updateMotionPreference();
        motionQuery.addEventListener?.('change', updateMotionPreference);
        return () => motionQuery.removeEventListener?.('change', updateMotionPreference);
    }, []);

    useEffect(() => {
        if (isPaused || prefersReducedMotion || !isDocumentVisible) return undefined;
        const interval = window.setInterval(goNext, 2000);
        return () => window.clearInterval(interval);
    }, [goNext, isDocumentVisible, isPaused, prefersReducedMotion]);

    const handleTouchStart = (event) => {
        touchStartXRef.current = event.touches[0]?.clientX ?? null;
    };

    const handleTouchEnd = (event) => {
        if (touchStartXRef.current === null) return;
        const distance = touchStartXRef.current - (event.changedTouches[0]?.clientX ?? touchStartXRef.current);
        if (Math.abs(distance) > 45) {
            distance > 0 ? goNext() : goPrevious();
            setIsPaused(true);
        }
        touchStartXRef.current = null;
    };

    const isReady = status === 'ready';
    const currentSlide = slides[activeSlide];

    return (
        <section
            className="fixed inset-0 z-[100] overflow-y-auto bg-slate-50 text-slate-800 dark:bg-slate-950 dark:text-slate-100"
            role="dialog"
            aria-modal="true"
            aria-labelledby="server-wakeup-title"
            aria-describedby="server-wakeup-description"
        >
            <div className="mx-auto flex min-h-[100svh] w-full max-w-[1440px] flex-col px-4 py-4 sm:px-8 sm:py-6 lg:px-12 lg:py-8">
                <header className="flex items-center justify-between border-b border-slate-200/80 pb-3 dark:border-slate-800 sm:pb-5">
                    <div className="flex items-center gap-3">
                        <img src={LogoGaddyel} alt="Gaddyel" className="h-11 w-14 object-contain sm:h-14 sm:w-16" />
                        <span className="hidden text-xs font-semibold tracking-[0.12em] text-indigo-950 dark:text-indigo-200 sm:block">BLANQUERÍA PROFESIONAL</span>
                    </div>
                    <p className="hidden text-xs font-semibold tracking-[0.16em] text-slate-500 dark:text-slate-400 md:block">
                        ESTÉTICA · SPA ·
                    </p>
                    <p className="text-[10px] font-semibold tracking-[0.12em] text-slate-500 dark:text-slate-400 md:hidden">ESTÉTICA · SPA</p>
                </header>

                <div className="grid flex-1 content-center gap-5 py-5 sm:gap-8 sm:py-8 lg:grid-cols-[1fr_0.94fr] lg:grid-rows-[auto_auto] lg:items-center lg:gap-x-12 lg:gap-y-6 lg:py-10">
                    <div className="order-1 flex flex-col">
                        <p className="mb-2 text-[11px] font-bold tracking-[0.2em] text-indigo-700 dark:text-indigo-400 sm:mb-4 sm:text-xs">
                            Diseños exclusivos para tu Gabinete
                        </p>
                        <h1 id="server-wakeup-title" className="max-w-2xl text-[clamp(2rem,7vw,4.2rem)] font-semibold leading-[1.05] tracking-[-0.045em] text-slate-800 dark:text-slate-100">
                            Blanquería profesional para centros de estética y spa
                        </h1>
                        <p id="server-wakeup-description" className="mt-3 max-w-xl text-sm leading-6 text-slate-600 dark:text-slate-300 sm:mt-5 sm:text-base sm:leading-7">
                            Vinchas Personalizadas, Toallas bordadas y todo lo que necesitas para cuidar cada detalle de tu espacio.
                        </p>

                        <div className="mt-4 flex flex-wrap gap-2 sm:mt-6" aria-label="Productos Gaddyel">
                            {['Vinchas para skincare', 'Toallas bordadas', 'Diseños exclusivos'].map((item) => (
                                <span key={item} className="rounded-full border border-indigo-100 bg-white/90 px-3 py-1.5 text-[11px] font-semibold text-indigo-900 shadow-sm dark:border-indigo-900 dark:bg-slate-900/90 dark:text-indigo-200 sm:px-4 sm:py-2 sm:text-xs">
                                    {item}
                                </span>
                            ))}
                        </div>

                    </div>

                    <div className="order-2 lg:col-start-2 lg:row-span-2 lg:row-start-1">
                        <div
                            className="group relative aspect-[1.42/1] overflow-hidden rounded-[24px] bg-slate-200 shadow-[0_24px_70px_-38px_rgba(15,23,42,0.5)] sm:aspect-[1.65/1] lg:aspect-[0.92/1] lg:rounded-[32px]"
                            role="region"
                            aria-roledescription="carrusel"
                            aria-label="Productos y textiles Gaddyel"
                            onTouchStart={handleTouchStart}
                            onTouchEnd={handleTouchEnd}
                        >
                            <img
                                key={currentSlide.src}
                                src={currentSlide.src}
                                alt={currentSlide.alt}
                                className="absolute inset-0 h-full w-full object-cover transition-opacity duration-500 motion-reduce:transition-none"
                                loading={activeSlide === 0 ? 'eager' : 'lazy'}
                                fetchPriority={activeSlide === 0 ? 'high' : 'auto'}
                                draggable="false"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/10 to-slate-950/10" aria-hidden="true" />

                            <button
                                type="button"
                                onClick={() => setIsPaused((paused) => !paused)}
                                disabled={prefersReducedMotion}
                                className="absolute right-3 top-3 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/50 bg-black/25 text-white backdrop-blur-sm transition hover:bg-black/45 focus:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:cursor-not-allowed disabled:opacity-75 sm:right-5 sm:top-5"
                                aria-label={prefersReducedMotion
                                    ? 'Reproducción automática desactivada por la preferencia de movimiento reducido'
                                    : isPaused
                                        ? 'Reanudar carrusel'
                                        : 'Pausar carrusel'}
                            >
                                {isPaused || prefersReducedMotion ? (
                                    <svg viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                                        <path d="M6.3 2.84A1.5 1.5 0 0 0 4 4.11v11.78a1.5 1.5 0 0 0 2.3 1.27l9.34-5.89a1.5 1.5 0 0 0 0-2.54L6.3 2.84Z" />
                                    </svg>
                                ) : (
                                    <svg viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                                        <path d="M5 4a2 2 0 0 1 2-2h1a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4Zm7 0a2 2 0 0 1 2-2h1a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2V4Z" />
                                    </svg>
                                )}
                            </button>

                            <button
                                type="button"
                                onClick={goPrevious}
                                className="absolute left-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/50 bg-black/25 text-white backdrop-blur-sm transition hover:bg-black/45 focus:outline-none focus-visible:ring-2 focus-visible:ring-white sm:left-5"
                                aria-label="Imagen anterior"
                            >
                                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="m15 18-6-6 6-6" />
                                </svg>
                            </button>
                            <button
                                type="button"
                                onClick={goNext}
                                className="absolute right-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/50 bg-black/25 text-white backdrop-blur-sm transition hover:bg-black/45 focus:outline-none focus-visible:ring-2 focus-visible:ring-white sm:right-5"
                                aria-label="Imagen siguiente"
                            >
                                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="m9 18 6-6-6-6" />
                                </svg>
                            </button>

                            <div className="absolute inset-x-0 bottom-0 z-10 px-5 pb-5 pt-16 text-white sm:px-7 sm:pb-7">
                                <p className="text-[10px] font-bold tracking-[0.18em] text-white/80 sm:text-xs">HECHO PARA EL BIENESTAR</p>
                                <h2 className="mt-1 text-lg font-semibold leading-tight sm:text-2xl">{currentSlide.title}</h2>
                                <p className="mt-1 max-w-lg text-xs leading-5 text-white/85 sm:text-sm sm:leading-6">{currentSlide.description}</p>
                                <div className="mt-4 flex items-center justify-center gap-2" aria-label={`Imagen ${activeSlide + 1} de ${slides.length}`}>
                                    {slides.map((slide, index) => (
                                        <button
                                            key={slide.title}
                                            type="button"
                                            onClick={() => goToSlide(index)}
                                            className={`h-2 rounded-full transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 ${index === activeSlide ? 'w-7 bg-white' : 'w-2 bg-white/60 hover:bg-white/90'}`}
                                            aria-label={`Mostrar imagen ${index + 1}: ${slide.title}`}
                                            aria-current={index === activeSlide ? 'true' : undefined}
                                        />
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="order-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_16px_50px_-32px_rgba(15,23,42,0.3)] dark:border-slate-800 dark:bg-slate-900 sm:rounded-3xl sm:p-6 lg:col-start-1 lg:row-start-2">
                        <div className="flex items-start gap-3">
                            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300" aria-hidden="true">
                                {isReady ? (
                                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
                                        <path strokeLinecap="round" strokeLinejoin="round" d="m5 12 4 4L19 6" />
                                    </svg>
                                ) : (
                                    <svg viewBox="0 0 24 24" className="h-5 w-5 animate-spin motion-reduce:animate-none" fill="none" stroke="currentColor" strokeWidth="2">
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 3a9 9 0 1 0 9 9" />
                                    </svg>
                                )}
                            </span>
                            <div className="min-w-0 flex-1">
                                    <p className="text-[10px] font-bold tracking-[0.17em] text-slate-500 dark:text-slate-400 sm:text-[11px]">
                                        {isReady ? 'CATÁLOGO LISTO' : 'PREPARANDO TU EXPERIENCIA'}
                                </p>
                                    <p className="mt-1 text-sm font-semibold text-slate-800 dark:text-slate-100 sm:text-base" role="status" aria-live="polite">
                                        {isReady ? 'Conexión lista. Entrando al sitio…' : 'Estamos conectando el catálogo…'}
                                </p>
                                    <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400 sm:text-sm">
                                        {isReady
                                            ? 'Ya podés explorar productos, medidas y opciones de personalización.'
                                            : connectionDelayed
                                                ? 'Estamos esperando los productos y las imágenes para mostrarte el catálogo completo.'
                                                : 'Enseguida vas a poder ver productos, medidas y opciones de personalización.'}
                                </p>
                            </div>
                        </div>

                        <div
                            className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800 sm:mt-5"
                            role="progressbar"
                            aria-label="Preparando el sitio de Gaddyel"
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={progress}
                            aria-valuetext={isReady ? 'Catálogo listo' : 'Conectando con el catálogo'}
                        >
                            <div className="relative h-full rounded-full bg-gradient-to-r from-indigo-500 to-indigo-700 transition-[width] duration-500 ease-out motion-reduce:transition-none" style={{ width: `${progress}%` }}>
                                {!isReady && <span className="gaddyel-progress-sheen absolute inset-y-0 left-0 w-1/3 rounded-full bg-gradient-to-r from-transparent via-white/80 to-transparent" aria-hidden="true" />}
                            </div>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                            <p className="text-[10px] text-slate-400 sm:text-xs">
                                {isReady ? 'Ya está todo preparado.' : 'La página se abrirá automáticamente cuando el catálogo esté listo.'}
                            </p>
                            <div className="flex items-center gap-2">
                                {connectionDelayed && !isReady && (
                                    <button
                                        type="button"
                                        onClick={onRetry}
                                        className="rounded-full px-3 py-2 text-xs font-semibold text-indigo-800 transition hover:bg-indigo-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                                    >
                                        Reintentar carga
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                <footer className="flex items-center justify-center gap-2 border-t border-slate-200/80 pt-3 text-center text-[10px] text-slate-400 dark:border-slate-800 sm:pt-4 sm:text-xs">
                    <span className="h-1.5 w-1.5 rounded-full bg-indigo-600" aria-hidden="true" />
                    <span>Si la conexión está lista al ingresar, esta pantalla no aparece.</span>
                </footer>
            </div>
        </section>
    );
};

export default ServerWakeupScreen;
