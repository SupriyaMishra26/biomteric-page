/**
 * Cinematic Biometric Platform - Canvas & Three.js Renderer
 */

export class CanvasRenderer {
    constructor(canvasElement) {
        this.canvas = canvasElement;
        this.ctx = this.canvas.getContext('2d');
        this.currentImage = null;
        
        // High DPI resizing
        this.resize = this.resize.bind(this);
        window.addEventListener('resize', this.resize);
        this.resize();
    }

    /**
     * Resizes the canvas to match display size with retina support.
     */
    resize() {
        const dpr = window.devicePixelRatio || 1;
        const rect = this.canvas.getBoundingClientRect();
        
        this.canvas.width = rect.width * dpr;
        this.canvas.height = rect.height * dpr;
        
        // Redraw current image if available
        if (this.currentImage) {
            this.draw(this.currentImage, true);
        }
    }

    /**
     * Draws an image centered and scaled like 'object-fit: cover'.
     * @param {HTMLImageElement} img - The image to draw.
     * @param {boolean} force - Force redraw even if image is the same.
     */
    draw(img, force = false) {
        if (!img) return;
        if (this.currentImage === img && !force) return;

        this.currentImage = img;
        
        // Clear canvas
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        // object-fit: cover scaling logic
        const scale = Math.max(
            this.canvas.width / img.width,
            this.canvas.height / img.height
        );

        const x = (this.canvas.width - img.width * scale) / 2;
        const y = (this.canvas.height - img.height * scale) / 2;

        this.ctx.drawImage(
            img,
            x,
            y,
            img.width * scale,
            img.height * scale
        );
    }

    /**
     * Clean up listeners.
     */
    destroy() {
        window.removeEventListener('resize', this.resize);
    }
}

export class ThreeBackground {
    constructor(canvasElement) {
        this.canvas = canvasElement;
        this.mouse = { x: 0, y: 0, targetX: 0, targetY: 0 };
        this.scrollProgress = 0;
        this.scrollVelocity = 0;
        this.targetScrollVelocity = 0;
        
        this.init();
        this.createParticles();
        this.animate = this.animate.bind(this);
        this.onMouseMove = this.onMouseMove.bind(this);
        this.resize = this.resize.bind(this);
        
        window.addEventListener('mousemove', this.onMouseMove, { passive: true });
        window.addEventListener('resize', this.resize);
        
        // Start loop
        this.animate();
    }

    init() {
        const width = this.canvas.clientWidth;
        const height = this.canvas.clientHeight;

        // Scene
        this.scene = new THREE.Scene();
        
        // Camera
        this.camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 1000);
        this.camera.position.z = 5;

        // Renderer
        this.renderer = new THREE.WebGLRenderer({
            canvas: this.canvas,
            antialias: true,
            alpha: true // Transparent background to layer on black body
        });
        
        this.resize();
    }

    createParticles() {
        const particleCount = window.innerWidth < 768 ? 400 : 1200;
        const geometry = new THREE.BufferGeometry();
        const positions = new Float32Array(particleCount * 3);
        const velocities = new Float32Array(particleCount);
        const sizes = new Float32Array(particleCount);

        for (let i = 0; i < particleCount * 3; i += 3) {
            // Spread particles in a 3D box space
            positions[i] = (Math.random() - 0.5) * 12;     // X
            positions[i + 1] = (Math.random() - 0.5) * 12; // Y
            positions[i + 2] = (Math.random() - 0.5) * 10; // Z (depth)

            velocities[i / 3] = 0.002 + Math.random() * 0.005;
            sizes[i / 3] = 1.0 + Math.random() * 2.5;
        }

        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        
        // Materials (subtle light blue ambient dots)
        // Canvas particle texture
        const pCanvas = document.createElement('canvas');
        pCanvas.width = 16;
        pCanvas.height = 16;
        const pCtx = pCanvas.getContext('2d');
        const grad = pCtx.createRadialGradient(8, 8, 0, 8, 8, 8);
        grad.addColorStop(0, 'rgba(0, 212, 255, 1)');
        grad.addColorStop(0.3, 'rgba(0, 212, 255, 0.4)');
        grad.addColorStop(1, 'rgba(0, 212, 255, 0)');
        pCtx.fillStyle = grad;
        pCtx.fillRect(0, 0, 16, 16);
        const texture = new THREE.CanvasTexture(pCanvas);

        this.particleMaterial = new THREE.PointsMaterial({
            size: 0.12,
            map: texture,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            opacity: 0.65
        });

        this.particleSystem = new THREE.Points(geometry, this.particleMaterial);
        this.scene.add(this.particleSystem);
        this.velocities = velocities;
        this.sizes = sizes;
    }

    onMouseMove(e) {
        // Convert to normalized coordinates (-1 to 1)
        this.mouse.targetX = (e.clientX / window.innerWidth) * 2 - 1;
        this.mouse.targetY = -(e.clientY / window.innerHeight) * 2 + 1;
    }

    updateScroll(progress, velocity = 0) {
        this.scrollProgress = progress;
        // Normalize velocity value
        this.targetScrollVelocity = Math.min(Math.abs(velocity) / 800, 4.0);
    }

    animate() {
        this.animationFrameId = requestAnimationFrame(this.animate);

        // Smooth mouse move lerp
        this.mouse.x += (this.mouse.targetX - this.mouse.x) * 0.05;
        this.mouse.y += (this.mouse.targetY - this.mouse.y) * 0.05;

        // Smooth scroll velocity lerp and decay
        this.scrollVelocity += (this.targetScrollVelocity - this.scrollVelocity) * 0.1;
        this.targetScrollVelocity *= 0.92; // Decay factor

        // Parallax effect + scroll-speed warp on camera
        this.camera.position.x = this.mouse.x * 0.4;
        this.camera.position.y = this.mouse.y * 0.4;
        
        // Stretch FOV based on scroll speed to give warp speed tunnel feel
        const baseFov = 75;
        this.camera.fov = baseFov + this.scrollVelocity * 8;
        this.camera.updateProjectionMatrix();
        
        this.camera.lookAt(this.scene.position);

        // Animate particles
        const positions = this.particleSystem.geometry.attributes.position.array;
        const count = positions.length;

        for (let i = 0; i < count; i += 3) {
            const index = i / 3;
            // Float upward faster based on progress and velocity
            positions[i + 1] += this.velocities[index] * (1 + this.scrollProgress * 2.0 + this.scrollVelocity * 15.0);
            
            // Subtle wave motion
            positions[i] += Math.sin(positions[i + 1] + index) * 0.001;

            // Reset if out of bounds
            if (positions[i + 1] > 6) {
                positions[i + 1] = -6;
                positions[i] = (Math.random() - 0.5) * 12;
            }
        }

        // Apply scroll-driven rotation and sway
        this.particleSystem.rotation.y = this.scrollProgress * Math.PI * 0.5 + this.mouse.x * 0.1;
        this.particleSystem.rotation.z = this.scrollProgress * Math.PI * 0.15;

        this.particleSystem.geometry.attributes.position.needsUpdate = true;

        this.renderer.render(this.scene, this.camera);
    }

    resize() {
        const width = this.canvas.parentElement.clientWidth;
        const height = this.canvas.parentElement.clientHeight;
        
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        
        this.renderer.setSize(width, height, false);
    }

    destroy() {
        cancelAnimationFrame(this.animationFrameId);
        window.removeEventListener('mousemove', this.onMouseMove);
        window.removeEventListener('resize', this.resize);
        this.renderer.dispose();
    }
}
