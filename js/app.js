/**
 * Cinematic Biometric Platform - Application Orchestrator
 */

import { AssetLoader } from './loader.js';
import { CanvasRenderer, ThreeBackground } from './renderer.js';
import { ScrollController } from './scroll-controller.js';
import { AnimationManager } from './animations.js';

class App {
    constructor() {
        this.loaderScreen = document.getElementById('loader-screen');
        this.loaderProgress = document.getElementById('loader-progress');
        this.loaderBar = document.getElementById('loader-bar-fill');
        
        this.init();
    }

    async init() {
        try {
            // Register GSAP ScrollTrigger plugin
            gsap.registerPlugin(ScrollTrigger);

            // 1. Instantiate the preloader
            const loader = new AssetLoader();
            
            // 2. Preload assets
            const assets = await loader.preloadAll((percent) => {
                const roundedPercent = Math.round(percent);
                this.loaderProgress.textContent = `${roundedPercent}%`;
                if (this.loaderBar) {
                    this.loaderBar.style.width = `${roundedPercent}%`;
                }
            });

            // 3. Initialize renderers
            const mainCanvas = document.getElementById('sequence-canvas');
            const bgCanvas = document.getElementById('three-bg-canvas');
            
            const renderer = new CanvasRenderer(mainCanvas);
            const threeBg = new ThreeBackground(bgCanvas);
            
            // Render first frame immediately
            const firstFrame = loader.getSequence('scene1')[0];
            if (firstFrame) {
                renderer.draw(firstFrame);
            }

            // 4. Initialize animation systems
            const animations = new AnimationManager();

            // 5. Initialize scroll-bound logic
            const scrollController = new ScrollController({
                containerSelector: '.scroll-container',
                loader,
                renderer,
                threeBg,
                onSectionChange: (sectionId, action) => {
                    if (action === 'enter') {
                        const targetEl = document.querySelector(sectionId);
                        animations.animateSectionIn(targetEl);
                    }
                }
            });

            // 6. Refresh interactive cursor targets
            animations.refreshInteractiveCursor();

            // 7. Transition loader screen out and reveal site
            await animations.animateLoaderOut(this.loaderScreen);

            // Trigger initial heading reveal for hero section
            const heroSection = document.querySelector('#sec-hero');
            animations.animateSectionIn(heroSection);

            console.log('Cinematic Biometric Platform successfully initialized.');
        } catch (error) {
            console.error('Initialization error:', error);
            // Fallback display if failure happens
            if (this.loaderProgress) {
                this.loaderProgress.textContent = 'SYSTEM INITIALIZATION FAILURE';
            }
        }
    }
}

// Instantiate App when DOM is loaded
window.addEventListener('DOMContentLoaded', () => {
    window.appInstance = new App();
});
