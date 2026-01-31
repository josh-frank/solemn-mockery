/**
 * Calculates Ljung-Box Q-statistic for autocorrelation in residuals
 * Tests whether residuals are independent (random) or autocorrelated (patterned)
 * 
 * High Q = residuals are autocorrelated (human-like linguistic patterns)
 * Low Q = residuals are independent (AI-like smoothness)
 * 
 * @param {Array} results - Results from calculateResiduals (must have 'residual' property)
 * @param {number} maxLag - Maximum lag to test (default 10, use min(10, n/5))
 * @returns {Object} { Q: float, degreesOfFreedom: int, pValue: float (approximate) }
 */
export const ljungBox = (results, maxLag = null) => {
    const residuals = results.map(r => r.residual);
    const n = residuals.length;
    
    // Auto-determine maxLag if not provided (rule of thumb: n/5, capped at 10)
    if (maxLag === null) {
        maxLag = Math.min(10, Math.floor(n / 5));
    }
    
    // Need at least 2*maxLag observations
    if (n < 2 * maxLag) {
        return {
            Q: null,
            degreesOfFreedom: maxLag,
            interpretation: 'Insufficient data for Ljung-Box test'
        };
    }
    
    // Calculate mean of residuals
    const mean = residuals.reduce((sum, r) => sum + r, 0) / n;
    
    // Calculate variance (denominator for autocorrelation)
    let variance = 0;
    for (let i = 0; i < n; i++) {
        const diff = residuals[i] - mean;
        variance += diff * diff;
    }
    
    // Calculate Q-statistic
    let Q = 0;
    
    for (let lag = 1; lag <= maxLag; lag++) {
        // Calculate autocorrelation at this lag
        let numerator = 0;
        
        for (let i = 0; i < n - lag; i++) {
            numerator += (residuals[i] - mean) * (residuals[i + lag] - mean);
        }
        
        const autocorr = numerator / variance;
        
        // Add to Q-statistic (Ljung-Box formula)
        Q += (autocorr * autocorr) / (n - lag);
    }
    
    Q = n * (n + 2) * Q;
    
    // Approximate p-value using chi-squared distribution
    // (This is a simplified approximation - for exact p-values use a stats library)
    const degreesOfFreedom = maxLag;
    const pValue = approximateChiSquaredPValue(Q, degreesOfFreedom);
    
    return {
        Q: parseFloat(Q.toFixed(4)),
        degreesOfFreedom,
        pValue: parseFloat(pValue.toFixed(4)),
        interpretation: interpretLjungBox(Q, pValue)
    };
};

/**
 * Approximate chi-squared p-value (upper tail)
 * This is a rough approximation - use a proper stats library for production
 * @param {number} x - Chi-squared statistic
 * @param {number} df - Degrees of freedom
 * @returns {number} Approximate p-value
 */
const approximateChiSquaredPValue = (x, df) => {
    // Very rough approximation using normal distribution
    // For better accuracy, use a proper chi-squared library
    
    if (x <= 0) return 1.0;
    
    // Use Wilson-Hilferty transformation for approximation
    const mean = df;
    const stdDev = Math.sqrt(2 * df);
    const z = (x - mean) / stdDev;
    
    // Standard normal CDF approximation (upper tail)
    if (z > 6) return 0.0;
    if (z < -6) return 1.0;
    
    // Simple normal approximation
    const pValue = 0.5 * (1 - Math.tanh(z / Math.sqrt(2)));
    
    return Math.max(0, Math.min(1, pValue));
};

/**
 * Interprets Ljung-Box test results
 * @param {number} Q - Q-statistic
 * @param {number} pValue - p-value
 * @returns {string} Human-readable interpretation
 */
const interpretLjungBox = (Q, pValue) => {
    if (pValue < 0.01) {
        return 'Strong autocorrelation detected (p < 0.01) - highly patterned residuals';
    } else if (pValue < 0.05) {
        return 'Significant autocorrelation (p < 0.05) - patterned residuals';
    } else if (pValue < 0.10) {
        return 'Weak autocorrelation (p < 0.10) - some pattern in residuals';
    } else {
        return 'No significant autocorrelation (p > 0.10) - random residuals';
    }
};
