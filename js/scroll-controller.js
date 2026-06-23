/**
 * Cinematic Biometric Platform - Scroll Controller
 */

export class ScrollController {
    constructor(options) {
        this.container = options.containerSelector;
        this.loader = options.loader;
        this.renderer = options.renderer;
        this.threeBg = options.threeBg;
        this.onSectionChange = options.onSectionChange;
        
        this.activeSequence = 'scene1';
        this.activeFrame = 0;

        this.initLenis();
        this.initScrollTrigger();
        this.setupNarrativeTimeline();
    }

    /**
     * Initializes Lenis smooth scrolling.
     */
    initLenis() {
        this.lenis = new Lenis({
            duration: 1.4,
            easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), // premium easeOutExpo
            direction: 'vertical',
            gestureDirection: 'vertical',
            smooth: true,
            mouseMultiplier: 1.0,
            touchMultiplier: 1.5,
            infinite: false,
        });

        // Sync ScrollTrigger with Lenis
        this.lenis.on('scroll', ScrollTrigger.update);

        gsap.ticker.add((time) => {
            this.lenis.raf(time * 1000);
        });

        gsap.ticker.lagSmoothing(0);
    }

    /**
     * Maps scroll progress to image sequence frames and updates renderer.
     */
    updateSequence(progress, velocity = 0) {
        let sequenceKey = 'scene1';
        let frameIndex = 0;
        let totalFrames = 120;

        // Sync with Three.js background passing velocity
        if (this.threeBg) {
            this.threeBg.updateScroll(progress, velocity);
        }

        // Segment mapping (0.0 to 1.0 mapped to 4 scenes)
        if (progress < 0.25) {
            sequenceKey = 'scene1';
            const norm = progress / 0.25;
            frameIndex = Math.min(Math.floor(norm * 120), 119);
            totalFrames = 120;
        } else if (progress < 0.50) {
            sequenceKey = 'scene2';
            const norm = (progress - 0.25) / 0.25;
            frameIndex = Math.min(Math.floor(norm * 120), 119);
            totalFrames = 120;
        } else if (progress < 0.75) {
            sequenceKey = 'scene3';
            const norm = (progress - 0.50) / 0.25;
            frameIndex = Math.min(Math.floor(norm * 100), 99);
            totalFrames = 100;
        } else {
            sequenceKey = 'scene4';
            const norm = Math.min((progress - 0.75) / 0.25, 1.0);
            frameIndex = Math.min(Math.floor(norm * 100), 99);
            totalFrames = 100;
        }

        this.activeSequence = sequenceKey;
        this.activeFrame = frameIndex;

        const sequence = this.loader.getSequence(sequenceKey);
        if (sequence && sequence[frameIndex]) {
            this.renderer.draw(sequence[frameIndex]);
        }

        // Update HUD Overlays
        this.updateHUD(sequenceKey, frameIndex, totalFrames, progress);
    }

    /**
     * Update High-Tech HUD telemetry DOM nodes
     */
    updateHUD(sequenceKey, frameIndex, totalFrames, progress) {
        const hudSeq = document.getElementById('hud-seq-name');
        const hudFrame = document.getElementById('hud-frame-num');
        const hudTotal = document.getElementById('hud-frame-total');
        const hudStatus = document.getElementById('hud-sys-status');
        const hudReadout = document.getElementById('hud-scanner-readout');
        const hudQuality = document.getElementById('hud-quality-metric');
        const hudLatency = document.getElementById('hud-latency');
        const hudReticle = document.getElementById('hud-scanner-reticle');

        if (!hudSeq) return; // HUD not loaded yet

        const frameStr = String(frameIndex + 1).padStart(3, '0');
        
        hudSeq.textContent = sequenceKey.toUpperCase();
        hudFrame.textContent = frameStr;
        hudTotal.textContent = String(totalFrames).padStart(3, '0');

        // Dynamic metrics using sine fluctuation for realistic noise
        const timeFactor = Date.now() * 0.003;
        if (hudLatency) {
            const latVal = Math.round(11 + Math.sin(timeFactor) * 2 + Math.random() * 2);
            hudLatency.textContent = `${latVal}ms`;
        }

        // State machine based on active sequence
        if (hudStatus && hudReadout && hudReticle) {
            hudReticle.className = 'hud-scanner'; // Reset state classes
            
            if (sequenceKey === 'scene1') {
                hudStatus.textContent = 'SCANNING_INIT';
                hudReadout.textContent = 'SCANNER READY - ENCOUNTERING TARGET';
                if (hudQuality) hudQuality.textContent = '100.0%';
            } else if (sequenceKey === 'scene2') {
                hudStatus.textContent = 'LIVENESS_CHECKING';
                hudReadout.textContent = 'ANALYZING LIVENESS - FACE SCAN ACTIVE';
                hudReticle.classList.add('scanning');
                if (hudQuality) {
                    const qVal = (98.2 + Math.sin(progress * 100) * 0.8).toFixed(1);
                    hudQuality.textContent = `${qVal}%`;
                }
            } else if (sequenceKey === 'scene3') {
                hudStatus.textContent = 'NEURAL_MATCHING';
                hudReadout.textContent = 'COMPARING EMBEDDINGS - SEARCHING RECORD ARCHIVES';
                hudReticle.classList.add('matching');
                if (hudQuality) {
                    const qVal = (99.4 + Math.sin(progress * 150) * 0.3).toFixed(1);
                    hudQuality.textContent = `${qVal}%`;
                }
            } else if (sequenceKey === 'scene4') {
                hudStatus.textContent = 'ACCESS_SECURED';
                hudReadout.textContent = 'BIOMETRIC SIGNATURE MATCHED - ENTRY APPROVED';
                if (hudQuality) hudQuality.textContent = '100.0%';
            }
        }
    }

    /**
     * Setup the GSAP ScrollTrigger sequence mapping with inertia.
     */
    initScrollTrigger() {
        const proxy = { progress: 0 };
        
        this.mainTrigger = ScrollTrigger.create({
            trigger: this.container,
            start: "top top",
            end: "bottom bottom",
            scrub: 0.8, // Smooth glide inertia
            onUpdate: (self) => {
                const vel = self.getVelocity();
                // Instantly update on high speed scrolls to prevent desync
                if (Math.abs(vel) > 1500) {
                    this.updateSequence(self.progress, vel);
                    proxy.progress = self.progress;
                }
            }
        });

        // Use GSAP to animate the progress proxy to get smooth frame scrubbing
        gsap.to(proxy, {
            progress: 1,
            ease: "none",
            scrollTrigger: {
                trigger: this.container,
                start: "top top",
                end: "bottom bottom",
                scrub: 1.2, // Adds a premium lag to the image frame switches
            },
            onUpdate: () => {
                const vel = this.mainTrigger ? this.mainTrigger.getVelocity() : 0;
                this.updateSequence(proxy.progress, vel);
            }
        });
    }

    /**
     * Binds text cards fade-in and fade-out to scroll progress.
     */
    setupNarrativeTimeline() {
        const sections = [
            { id: '#sec-hero' },
            { id: '#sec-quality' },
            { id: '#sec-liveness' },
            { id: '#sec-identity' },
            { id: '#sec-office' },
            { id: '#sec-cta' }
        ];

        sections.forEach((sec, idx) => {
            const card = document.querySelector(sec.id + ' .content-card');
            if (!card) return;

            // Set initial state
            if (idx === 0) {
                gsap.set(card, { opacity: 1, y: 0 });
            } else {
                gsap.set(card, { opacity: 0.05, y: 40 });
            }

            // Create individual ScrollTriggers for entering and leaving the viewport
            ScrollTrigger.create({
                trigger: sec.id,
                start: "top 75%", // Starts fading in when top of section is 75% down the viewport
                end: "bottom 25%", // Fades out when bottom of section passes 25% down the viewport
                onEnter: () => {
                    if (idx !== 0) {
                        gsap.to(card, { opacity: 1, y: 0, duration: 1.0, ease: "power2.out" });
                    }
                    if (this.onSectionChange) this.onSectionChange(sec.id, 'enter');
                },
                onLeave: () => {
                    // Fade out to top
                    gsap.to(card, { opacity: 0.05, y: -40, duration: 0.8, ease: "power2.in" });
                    if (this.onSectionChange) this.onSectionChange(sec.id, 'leave');
                },
                onEnterBack: () => {
                    // Fade back in from top
                    gsap.to(card, { opacity: 1, y: 0, duration: 1.0, ease: "power2.out" });
                    if (this.onSectionChange) this.onSectionChange(sec.id, 'enter');
                },
                onLeaveBack: () => {
                    // Fade out to bottom
                    if (idx !== 0) {
                        gsap.to(card, { opacity: 0.05, y: 40, duration: 0.8, ease: "power2.in" });
                    }
                    if (this.onSectionChange) this.onSectionChange(sec.id, 'leave');
                }
            });
        });
    }
}
