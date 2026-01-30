export const tokenize = text => text.toLowerCase()
  .replace(/[^\w\s']/g, ' ')  // Remove punctuation except apostrophes
  .replace(/(^|\s)'+/g, '$1')  // Remove apostrophes at start of words
  .replace(/'+(\s|$)/g, '$1')  // Remove apostrophes at end of words
  .replace(/\s+/g, ' ')  // Normalize whitespace
  .split(/\s+/)
  .filter(word => word.length > 0);

export const countFrequencies = words => {
  const freqMap = {};
  // Use for...of for better performance
  for (const word of words) freqMap[word] = (freqMap[word] || 0) + 1;
  return Object.entries(freqMap)
      .sort((a, b) => b[1] - a[1])
      .map(([word, frequency], index) => ({ rank: index + 1, word, frequency, }));
};

export const zipfFunction = (rank, a, b) => a / (rank ** b);

export const fitZipf = rankedWords => {
    // Simple curve fitting using least squares
    // Using log-log linear regression
    const n = rankedWords.length;
    
    // Calculate sums in a single pass
    let sumLogR = 0, sumLogF = 0, sumLogRLogF = 0, sumLogR2 = 0;
    
    for (const item of rankedWords) {
        const logR = Math.log(item.rank);
        const logF = Math.log(item.frequency);
        sumLogR += logR;
        sumLogF += logF;
        sumLogRLogF += logR * logF;
        sumLogR2 += logR * logR;
    }
    
    // Linear regression on log-log scale
    const denominator = n * sumLogR2 - sumLogR * sumLogR;
    const b = -(n * sumLogRLogF - sumLogR * sumLogF) / denominator;
    const a = Math.exp((sumLogF + b * sumLogR) / n);
    
    return { a, b };
}

export const calculateResiduals = (rankedWords, params) => {
    return rankedWords.map(item => {
        const predicted = zipfFunction(item.rank, params.a, params.b);
        const residual = item.frequency - predicted;
        return {
            ...item,
            predicted: predicted,
            residual: residual,
            absResidual: Math.abs(residual),
            pctError: (residual / item.frequency) * 100
        };
    });
};

export const calculateStats = results => {
    // Single-pass calculation for better performance
    let sum = 0;
    let maxResidual = -Infinity;
    let minResidual = Infinity;
    let maxResidualRank = 0;
    let minResidualRank = 0;
    
    for (const r of results) {
        const residual = r.residual;
        sum += residual;
        
        if (residual > maxResidual) {
            maxResidual = residual;
            maxResidualRank = r.rank;
        }
        if (residual < minResidual) {
            minResidual = residual;
            minResidualRank = r.rank;
        }
    }
    
    const mean = sum / results.length;
    
    // Second pass for variance
    let sumSquaredDiff = 0;
    for (const r of results) {
        const diff = r.residual - mean;
        sumSquaredDiff += diff * diff;
    }
    
    const variance = sumSquaredDiff / results.length;
    const stdDev = Math.sqrt(variance);
    
    return {
        mean: mean.toFixed(4),
        stdDev: stdDev.toFixed(4),
        maxResidual: maxResidual.toFixed(4),
        maxResidualRank,
        minResidual: minResidual.toFixed(4),
        minResidualRank
    };
}