import { useEffect, RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function useGsapSectionReveal(
  sectionRef: RefObject<HTMLElement | null>,
  selector = '[data-reveal]'
) {
  useEffect(() => {
    const container = sectionRef.current;
    if (!container) return;

    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        const targets = gsap.utils.toArray<HTMLElement>(selector, container);
        if (targets.length === 0) return;

        gsap.fromTo(
          targets,
          { autoAlpha: 0, y: 26, scale: 0.985 },
          {
            autoAlpha: 1,
            y: 0,
            scale: 1,
            duration: 0.72,
            stagger: 0.09,
            ease: 'power3.out',
            clearProps: 'transform,opacity,visibility',
            scrollTrigger: {
              trigger: container,
              start: 'top 84%',
              once: true,
            },
          }
        );
      }, container);

      return () => ctx.revert();
    });

    return () => mm.revert();
  }, [sectionRef, selector]);
}

export function useGsapHeroEntrance(
  containerRef: RefObject<HTMLElement | null>,
  selector = '[data-hero-stagger]',
) {
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        const targets = gsap.utils.toArray<HTMLElement>(selector, container);
        if (targets.length === 0) return;

        gsap.fromTo(
          targets,
          { autoAlpha: 0, y: 20 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.68,
            stagger: 0.08,
            ease: 'power3.out',
            clearProps: 'transform,opacity,visibility',
          },
        );
      }, container);

      return () => ctx.revert();
    });

    return () => mm.revert();
  }, [containerRef, selector]);
}

export { gsap, ScrollTrigger };
