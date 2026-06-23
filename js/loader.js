/**
 * Cinematic Biometric Platform - Asset Loader
 */
import { pad } from './utils.js';

export class AssetLoader {
    constructor() {
        this.sequences = {
            scene1: [],
            scene2: [],
            scene3: [],
            scene4: []
        };
        
        // Metadata: folder path, start index, frame count
        this.metadata = {
            scene1: { path: './scene1', count: 120 },
            scene2: { path: './scene2', count: 120 },
            scene3: { path: './scene3', count: 100 },
            scene4: { path: './scene4', count: 100 }
        };

        this.totalImages = Object.values(this.metadata).reduce((acc, curr) => acc + curr.count, 0);
        this.loadedCount = 0;
    }

    /**
     * Preloads all image sequences.
     * @param {Function} onProgress - Callback for loading progress (percentage, loadedCount).
     * @returns {Promise<Object>} Resolves with the loaded sequences object.
     */
    preloadAll(onProgress) {
        return new Promise((resolve, reject) => {
            const loadQueue = [];

            // Build queue
            Object.entries(this.metadata).forEach(([sceneKey, config]) => {
                for (let i = 1; i <= config.count; i++) {
                    loadQueue.push({
                        sceneKey,
                        index: i,
                        url: `${config.path}/ezgif-frame-${pad(i, 3)}.jpg`
                    });
                }
            });

            let activeLoads = 0;
            const maxConcurrence = 12; // Speed up load concurrency
            let queueIndex = 0;

            const loadNext = () => {
                if (queueIndex >= loadQueue.length && activeLoads === 0) {
                    resolve(this.sequences);
                    return;
                }

                while (activeLoads < maxConcurrence && queueIndex < loadQueue.length) {
                    const item = loadQueue[queueIndex++];
                    activeLoads++;

                    const img = new Image();
                    img.onload = () => {
                        this.sequences[item.sceneKey][item.index - 1] = img;
                        this.loadedCount++;
                        activeLoads--;
                        
                        if (onProgress) {
                            const progress = Math.min((this.loadedCount / this.totalImages) * 100, 100);
                            onProgress(progress, this.loadedCount);
                        }
                        
                        loadNext();
                    };
                    img.onerror = () => {
                        console.error(`Failed to load frame: ${item.url}`);
                        // Fallback: insert blank frame or null so sequence length is preserved
                        this.sequences[item.sceneKey][item.index - 1] = null;
                        this.loadedCount++;
                        activeLoads--;

                        if (onProgress) {
                            const progress = Math.min((this.loadedCount / this.totalImages) * 100, 100);
                            onProgress(progress, this.loadedCount);
                        }

                        loadNext();
                    };
                    img.src = item.url;
                }
            };

            loadNext();
        });
    }

    /**
     * Get preloaded sequence by key.
     * @param {string} sceneKey - E.g. 'scene1'
     * @returns {HTMLImageElement[]} Array of loaded images.
     */
    getSequence(sceneKey) {
        return this.sequences[sceneKey];
    }
}
