/**
 * Cinematic Biometric Platform - Utilities
 */

/**
 * Pads a number with leading zeros.
 * @param {number} num - The number to pad.
 * @param {number} size - The desired string length.
 * @returns {string} The padded number string.
 */
export function pad(num, size) {
    let s = num + "";
    while (s.length < size) s = "0" + s;
    return s;
}

/**
 * Throttle a function execution.
 * @param {Function} func - The function to throttle.
 * @param {number} limit - The time limit in ms.
 * @returns {Function} Throttled function.
 */
export function throttle(func, limit) {
    let inThrottle;
    return function() {
        const args = arguments;
        const context = this;
        if (!inThrottle) {
            func.apply(context, args);
            inThrottle = true;
            setTimeout(() => (inThrottle = false), limit);
        }
    };
}

/**
 * Debounce a function execution.
 * @param {Function} func - The function to debounce.
 * @param {number} delay - The delay in ms.
 * @returns {Function} Debounced function.
 */
export function debounce(func, delay) {
    let timeoutId;
    return function() {
        const args = arguments;
        const context = this;
        clearTimeout(timeoutId);
        timeoutId = setTimeout(() => {
            func.apply(context, args);
        }, delay);
    };
}

/**
 * Maps a value from one range to another.
 * @param {number} value - The input value.
 * @param {number} inMin - Lower bound of input range.
 * @param {number} inMax - Upper bound of input range.
 * @param {number} outMin - Lower bound of output range.
 * @param {number} outMax - Upper bound of output range.
 * @returns {number} The mapped value.
 */
export function mapRange(value, inMin, inMax, outMin, outMax) {
    return ((value - inMin) * (outMax - outMin)) / (inMax - inMin) + outMin;
}

/**
 * Linearly interpolates between two numbers.
 * @param {number} start - Start value.
 * @param {number} end - End value.
 * @param {number} amt - Interpolation factor (0 to 1).
 * @returns {number} Interpolated value.
 */
export function lerp(start, end, amt) {
    return (1 - amt) * start + amt * end;
}
