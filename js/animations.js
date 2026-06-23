/**
 * Cinematic Biometric Platform - Animations & Cursor
 */

export class AnimationManager {
    constructor() {
        this.cursor = document.querySelector('.custom-cursor');
        this.interactiveElements = document.querySelectorAll('a, button, .interactive');
        
        this.initCursor();
        this.initHeadingSplits();
    }

    /**
     * Initializes the premium custom cursor.
     */
    initCursor() {
        if (!this.cursor) return;

        // Hide default cursor on desktop
        if (window.matchMedia('(pointer: fine)').matches) {
            document.body.style.cursor = 'none';
        } else {
            this.cursor.style.display = 'none';
            return;
        }

        const cursorPosition = { x: 0, y: 0 };
        const mousePosition = { x: 0, y: 0 };

        window.addEventListener('mousemove', (e) => {
            mousePosition.x = e.clientX;
            mousePosition.y = e.clientY;
        }, { passive: true });

        // Smooth cursor follow (lerping)
        const updateCursor = () => {
            cursorPosition.x += (mousePosition.x - cursorPosition.x) * 0.15;
            cursorPosition.y += (mousePosition.y - cursorPosition.y) * 0.15;
            
            this.cursor.style.transform = `translate3d(${cursorPosition.x}px, ${cursorPosition.y}px, 0) translate(-50%, -50%)`;
            requestAnimationFrame(updateCursor);
        };
        updateCursor();

        // Hover expansions
        const handleMouseEnter = () => {
            this.cursor.classList.add('active');
        };
        const handleMouseLeave = () => {
            this.cursor.classList.remove('active');
        };

        this.interactiveElements.forEach((el) => {
            el.addEventListener('mouseenter', handleMouseEnter);
            el.addEventListener('mouseleave', handleMouseLeave);
        });

        // Click micro-animation
        window.addEventListener('mousedown', () => {
            this.cursor.style.transform += ' scale(0.8)';
        });
        window.addEventListener('mouseup', () => {
            this.cursor.style.transform = this.cursor.style.transform.replace(' scale(0.8)', '');
        });
    }

    /**
     * Re-queries interactive elements (e.g. if content is added dynamically)
     */
    refreshInteractiveCursor() {
        this.interactiveElements = document.querySelectorAll('a, button, .interactive');
        this.initCursor();
    }

    /**
     * Initializes SplitType typography reveals on target headings.
     */
    initHeadingSplits() {
        const headings = document.querySelectorAll('.split-heading');
        const splitInstance = window.SplitType || SplitType;
        
        if (!splitInstance) {
            console.warn('SplitType library is not loaded.');
            return;
        }

        headings.forEach((heading) => {
            // Split characters
            const text = new splitInstance(heading, { types: 'chars' });
            
            // Set initial state
            gsap.set(text.chars, { y: '105%', opacity: 0 });
        });
    }

    /**
     * Triggers the typography reveal when a section becomes active.
     * @param {HTMLElement} sectionElement - The section wrapper.
     */
    animateSectionIn(sectionElement) {
        if (!sectionElement) return;

        const heading = sectionElement.querySelector('.split-heading');
        const bodyText = sectionElement.querySelector('.fade-up-text');
        const ctaButton = sectionElement.querySelector('.cta-btn');

        const tl = gsap.timeline();

        if (heading) {
            const splitInstance = window.SplitType || SplitType;
            if (splitInstance) {
                // Re-fetch character nodes
                const chars = heading.querySelectorAll('.char');
                if (chars.length > 0) {
                    tl.to(chars, {
                        y: '0%',
                        opacity: 1,
                        duration: 1.2,
                        stagger: 0.02,
                        ease: 'power3.out'
                    }, 0);
                }
            }
        }

        if (bodyText) {
            tl.fromTo(bodyText, 
                { y: 20, opacity: 0 },
                { y: 0, opacity: 1, duration: 1.0, ease: 'power3.out' },
                0.3
            );
        }

        if (ctaButton) {
            tl.fromTo(ctaButton,
                { y: 15, opacity: 0 },
                { y: 0, opacity: 1, duration: 0.8, ease: 'power3.out' },
                0.5
            );
        }
    }

    /**
     * Fades out the loader screen with elegance.
     * @param {HTMLElement} loaderElement - The loader wrapper.
     */
    animateLoaderOut(loaderElement) {
        if (!loaderElement) return;

        return new Promise((resolve) => {
            gsap.timeline({
                onComplete: () => {
                    loaderElement.style.display = 'none';
                    resolve();
                }
            })
            .to(loaderElement.querySelector('.loader-content'), {
                opacity: 0,
                y: -30,
                duration: 0.8,
                ease: 'power3.inOut'
            })
            .to(loaderElement, {
                opacity: 0,
                duration: 1.0,
                ease: 'power3.inOut'
            }, '-=0.4');
        });
    }
}
