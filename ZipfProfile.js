import {
    tokenize,
    countFrequencies,
    fitZipf,
    calculateResiduals,
    calculateStats,
    zipfFunction,
} from './ZipfAnalyzer.js';
import { ljungBox } from './LjungBoxTester.js';
import { allPossibleWords } from './PossibleWords.js';
import {
    swadesh100,
    swadesh207,
    // filterToSwadesh,
} from './SwadeshList.js';

/**
 * Generates a random set of 200 words from the scrabble dictionary
 * This set remains fixed for a profile's lifecycle
 * @param {number} seed - Optional seed for reproducible randomness
 * @returns {Array<string>} Array of 200 lowercase words
 */
export const generateRandomWordSet = (seed = null) => {
    const words = [...allPossibleWords];
    
    if (seed !== null) {
        // Simple seeded shuffle for reproducibility
        let rng = seed;
        const seededRandom = () => {
            rng = (rng * 9301 + 49297) % 233280;
            return rng / 233280;
        };
        // Fisher-Yates shuffle with seeded random
        for (let i = words.length - 1; i > 0; i--) {
            const j = Math.floor(seededRandom() * (i + 1));
            [words[i], words[j]] = [words[j], words[i]];
        }
    } else {
        // Regular random shuffle
        words.sort(() => Math.random() - 0.5);
    }
    
    return words.slice(0, 200).map(w => w.toLowerCase());
};

/**
 * Helper function to create multiple text profiles with the same random word set
 * Use this when building a baseline profile from multiple texts
 * @param {Array<string>} texts - Array of texts to profile
 * @param {Array<string>} randomWordSet - Optional: random word set (generated if not provided)
 * @returns {Array<Object>} Array of profiles with consistent random word set
 */
export const createTextProfiles = (texts, randomWordSet = null) => {
    const randomSet = randomWordSet || generateRandomWordSet();
    return texts.map(text => createTextProfile(text, randomSet));
};

/**
 * Filters words to only include those in the filter set
 * @param {Array<string>} words - Words to filter
 * @param {Set<string>} filterSet - Set of allowed words (lowercase)
 * @returns {Array<string>} Filtered words
 */
const filterWords = (words, filterSet) => {
    return words.filter(word => filterSet.has(word.toLowerCase()));
};

/**
 * Calculates Kolmogorov-Smirnov statistic comparing empirical vs theoretical Zipf CDF
 * Lower values indicate better fit to Zipf's law
 * @param {Array} rankedWords - Array of {rank, word, frequency}
 * @param {Object} params - Zipf parameters {a, b}
 * @returns {number} K-S statistic (0-1, lower is better)
 */
const calculateKolmogorovSmirnov = (rankedWords, params) => {
    if (rankedWords.length === 0) return 1.0;
    
    const totalFrequency = rankedWords.reduce((sum, r) => sum + r.frequency, 0);
    const maxRank = rankedWords.length;
    
    // Calculate all predicted frequencies and normalize them
    // (Zipf predictions might not sum to total frequency, so we normalize)
    let totalPredicted = 0;
    const predictedFreqs = [];
    for (let rank = 1; rank <= maxRank; rank++) {
        const predicted = zipfFunction(rank, params.a, params.b);
        predictedFreqs.push(predicted);
        totalPredicted += predicted;
    }
    
    // Normalize predicted frequencies to match total frequency
    const normalizationFactor = totalFrequency / totalPredicted;
    
    // Build empirical CDF (cumulative sum of actual frequencies)
    const empiricalCDF = [];
    let cumulativeFreq = 0;
    rankedWords.forEach((r) => {
        cumulativeFreq += r.frequency;
        empiricalCDF.push({
            rank: r.rank,
            cumulativeProb: cumulativeFreq / totalFrequency
        });
    });
    
    // Build theoretical CDF (cumulative sum of normalized predicted frequencies)
    let maxDiff = 0;
    let cumulativePredicted = 0;
    
    empiricalCDF.forEach(emp => {
        // Sum normalized predicted frequencies from rank 1 to current rank
        cumulativePredicted = 0;
        for (let rank = 1; rank <= emp.rank; rank++) {
            cumulativePredicted += predictedFreqs[rank - 1] * normalizationFactor;
        }
        const theoreticalProb = cumulativePredicted / totalFrequency;
        
        // K-S statistic is the maximum absolute difference
        const diff = Math.abs(emp.cumulativeProb - theoreticalProb);
        if (diff > maxDiff) {
            maxDiff = diff;
        }
    });
    
    return maxDiff;
};

/**
 * Calculates curve smoothness - measures how smooth vs jagged the frequency curve is
 * Lower values = smoother curve (better fit to power law)
 * Higher values = more jagged (deviations from smooth power law)
 * @param {Array} rankedWords - Array of {rank, word, frequency}
 * @param {Array} results - Results from calculateResiduals
 * @returns {number} Smoothness metric (lower is smoother)
 */
const calculateCurveSmoothness = (rankedWords, results) => {
    if (rankedWords.length < 2) return 0;
    
    // Method 1: Variance of frequency differences between consecutive ranks
    // A smooth power law should have predictable differences
    const frequencyDiffs = [];
    for (let i = 1; i < rankedWords.length; i++) {
        const diff = Math.abs(rankedWords[i - 1].frequency - rankedWords[i].frequency);
        frequencyDiffs.push(diff);
    }
    
    if (frequencyDiffs.length === 0) return 0;
    
    const meanDiff = frequencyDiffs.reduce((a, b) => a + b, 0) / frequencyDiffs.length;
    const variance = frequencyDiffs.reduce((sum, d) => sum + Math.pow(d - meanDiff, 2), 0) / frequencyDiffs.length;
    const stdDev = Math.sqrt(variance);
    
    // Normalize by mean to get coefficient of variation
    // Lower = smoother (more predictable differences)
    const smoothness = meanDiff > 0 ? stdDev / meanDiff : 0;
    
    // Method 2: Second differences (rate of change of rate of change)
    // Smooth curves have small second differences
    if (rankedWords.length >= 3) {
        const secondDiffs = [];
        for (let i = 2; i < rankedWords.length; i++) {
            const firstDiff1 = rankedWords[i - 1].frequency - rankedWords[i - 2].frequency;
            const firstDiff2 = rankedWords[i].frequency - rankedWords[i - 1].frequency;
            const secondDiff = Math.abs(firstDiff2 - firstDiff1);
            secondDiffs.push(secondDiff);
        }
        
        if (secondDiffs.length > 0) {
            const meanSecondDiff = secondDiffs.reduce((a, b) => a + b, 0) / secondDiffs.length;
            // Combine both metrics (weighted average)
            return (smoothness * 0.6 + meanSecondDiff / (meanDiff + 1) * 0.4);
        }
    }
    
    return smoothness;
};

/**
 * Calculates R-squared (coefficient of determination) for Zipf's law fit
 * Measures how well the data fits the power law model
 * @param {Array} rankedWords - Array of {rank, word, frequency}
 * @param {Object} params - Zipf parameters {a, b}
 * @param {Array} results - Results from calculateResiduals
 * @returns {number} R² value (0-1, higher is better fit)
 */
const calculateRSquared = (rankedWords, params, results) => {
    if (rankedWords.length === 0) return 0;
    
    // Calculate mean of actual frequencies
    const meanFreq = rankedWords.reduce((sum, r) => sum + r.frequency, 0) / rankedWords.length;
    
    // Sum of squared residuals (SS_res)
    const ssRes = results.reduce((sum, r) => {
        const residual = r.frequency - r.predicted;
        return sum + (residual * residual);
    }, 0);
    
    // Total sum of squares (SS_tot)
    const ssTot = rankedWords.reduce((sum, r) => {
        const diff = r.frequency - meanFreq;
        return sum + (diff * diff);
    }, 0);
    
    // R² = 1 - (SS_res / SS_tot)
    // Higher R² = better fit (less unexplained variance)
    if (ssTot === 0) return 1.0;
    const rSquared = 1 - (ssRes / ssTot);
    
    return Math.max(0, Math.min(1, rSquared)); // Clamp to [0, 1]
};

/**
 * Creates a single sub-profile from filtered words
 * @param {Array<string>} words - Filtered words to analyze
 * @returns {Object} A sub-profile object
 */
const createSubProfile = words => {
    if (words.length < 10) {
        // Not enough words for meaningful analysis
        return null;
    }
    
    const rankedWords = countFrequencies(words);
    const params = fitZipf(rankedWords);
    const results = calculateResiduals(rankedWords, params);
    const stats = calculateStats(results);
    
    // Vocabulary richness metrics
    const totalWords = words.length;
    const uniqueWords = rankedWords.length;
    const vocabularyRichness = uniqueWords / totalWords;
    const avgWordLength = words.reduce((sum, w) => sum + w.length, 0) / totalWords;
    
    // Top word signatures (top 50 words)
    const topWords = rankedWords.slice(0, 50).map(r => ({
        rank: r.rank,
        frequency: r.frequency,
        frequencyRatio: r.frequency / totalWords
    }));
    
    // Residual pattern at key ranks (1, 5, 10, 20, 50, 100)
    const keyRanks = [1, 5, 10, 20, 50, 100];
    const residualPattern = keyRanks
        .filter(rank => rank <= rankedWords.length)
        .map(rank => {
            const item = results.find(r => r.rank === rank);
            return item ? {
                rank,
                residual: item.residual,
                residualRatio: item.residual / item.frequency,
                pctError: item.pctError
            } : null;
        })
        .filter(Boolean);
    
    // Kolmogorov-Smirnov test: Compare empirical CDF vs theoretical Zipf CDF
    const ksStatistic = calculateKolmogorovSmirnov(rankedWords, params);
    
    // Curve smoothness: Measure how smooth vs jagged the frequency curve is
    const smoothness = calculateCurveSmoothness(rankedWords, results);
    
    // R-squared: How well the data fits Zipf's law (power law fit quality)
    const rSquared = calculateRSquared(rankedWords, params, results);

    // Ljung-Box test: Test for autocorrelation in residuals
    const ljungBoxTest = ljungBox(results, 10);
    
    return {
        zipfParams: {
            a: params.a,
            b: params.b
        },
        vocabulary: {
            totalWords,
            uniqueWords,
            richness: vocabularyRichness,
            avgWordLength: avgWordLength.toFixed(2)
        },
        stats: {
            meanResidual: parseFloat(stats.mean),
            stdDevResidual: parseFloat(stats.stdDev),
            maxResidual: parseFloat(stats.maxResidual),
            maxResidualRank: stats.maxResidualRank,
            minResidual: parseFloat(stats.minResidual),
            minResidualRank: stats.minResidualRank
        },
        curveAnalysis: {
            kolmogorovSmirnov: ksStatistic,
            smoothness: smoothness,
            rSquared: rSquared,
            ljungBox: ljungBoxTest.Q,
            ljungBoxPValue: ljungBoxTest.pValue,
            ljungBoxInterpretation: ljungBoxTest.interpretation,
        },
        topWords,
        residualPattern
    };
};

/**
 * Creates a profile from a single text with multiple sub-profiles
 * @param {string} text - The input text to analyze
 * @param {Array<string>} randomWordSet - Optional: random word set (generated if not provided)
 * @returns {Object} A profile object with sub-profiles
 */
export const createTextProfile = (text, randomWordSet = null) => {
    const allWords = tokenize(text);
    
    // Generate random word set if not provided (first time creating profile)
    const randomSet = randomWordSet || generateRandomWordSet();
    const randomWordSet_lower = new Set(randomSet.map(w => w.toLowerCase()));
    
    // Create filter sets
    const swadesh100Set = new Set(swadesh100.map(w => w.toLowerCase()));
    const swadesh207Set = new Set(swadesh207.map(w => w.toLowerCase()));
    
    // Filter words for each sub-profile
    const fullCorpusWords = allWords;
    const shortSwadeshWords = filterWords(allWords, swadesh100Set);
    const fullSwadeshWords = filterWords(allWords, swadesh207Set);
    const randomWords = filterWords(allWords, randomWordSet_lower);
    
    // Create sub-profiles
    const fullCorpus = createSubProfile(fullCorpusWords);
    const shortSwadesh = createSubProfile(shortSwadeshWords);
    const fullSwadesh = createSubProfile(fullSwadeshWords);
    const random = createSubProfile(randomWords);
    
    return {
        // Store the random word set so it persists across profile lifecycle
        randomWordSet: randomSet,
        
        // Sub-profiles
        subProfiles: {
            fullCorpus,
            shortSwadesh,
            fullSwadesh,
            random
        },
        
        // Metadata
        timestamp: Date.now()
    };
};

/**
 * Interprets Ljung-Box from Q and p-value (for aggregated profiles)
 */
const interpretLjungBoxFromValues = (Q, pValue) => {
    if (Q === null || pValue === null) return 'Insufficient data';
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

/**
 * Aggregates a single sub-profile type across multiple text profiles
 * @param {Array<Object>} subProfiles - Array of sub-profiles of the same type
 * @param {Array<number>} weights - Weights for each profile
 * @returns {Object} Aggregated sub-profile
 */
const aggregateSubProfile = (subProfiles, weights) => {
    // Filter out null profiles (not enough words)
    const validProfiles = subProfiles.filter(p => p !== null);
    if (validProfiles.length === 0) return null;
    
    // Recalculate weights for valid profiles only
    const validWeights = weights.filter((_, i) => subProfiles[i] !== null);
    const validWeightSum = validWeights.reduce((a, b) => a + b, 0);
    const normalizedWeights = validWeights.map(w => w / validWeightSum);
    
    // Weighted averages
    const avgA = validProfiles.reduce((sum, p, i) => sum + p.zipfParams.a * normalizedWeights[i], 0);
    const avgB = validProfiles.reduce((sum, p, i) => sum + p.zipfParams.b * normalizedWeights[i], 0);
    const avgRichness = validProfiles.reduce((sum, p, i) => sum + p.vocabulary.richness * normalizedWeights[i], 0);
    const avgWordLength = validProfiles.reduce((sum, p, i) => 
        sum + parseFloat(p.vocabulary.avgWordLength) * normalizedWeights[i], 0);
    const avgMeanResidual = validProfiles.reduce((sum, p, i) => 
        sum + p.stats.meanResidual * normalizedWeights[i], 0);
    const avgStdDevResidual = validProfiles.reduce((sum, p, i) => 
        sum + p.stats.stdDevResidual * normalizedWeights[i], 0);
    
    // Aggregate top words
    const wordFrequencyMap = {};
    validProfiles.forEach((profile, profileIndex) => {
        profile.topWords.forEach(wordSig => {
            const key = wordSig.rank;
            if (!wordFrequencyMap[key]) {
                wordFrequencyMap[key] = {
                    rank: wordSig.rank,
                    totalFrequency: 0,
                    weightedFrequencyRatio: 0
                };
            }
            wordFrequencyMap[key].totalFrequency += wordSig.frequency;
            wordFrequencyMap[key].weightedFrequencyRatio += 
                wordSig.frequencyRatio * normalizedWeights[profileIndex];
        });
    });
    
    const aggregateTopWords = Object.values(wordFrequencyMap)
        .sort((a, b) => b.weightedFrequencyRatio - a.weightedFrequencyRatio)
        .slice(0, 50);
    
    // Aggregate residual patterns
    const residualPatternMap = {};
    validProfiles.forEach((profile, profileIndex) => {
        profile.residualPattern.forEach(pattern => {
            if (!residualPatternMap[pattern.rank]) {
                residualPatternMap[pattern.rank] = {
                    rank: pattern.rank,
                    residual: 0,
                    residualRatio: 0,
                    pctError: 0,
                    count: 0
                };
            }
            const entry = residualPatternMap[pattern.rank];
            entry.residual += pattern.residual * normalizedWeights[profileIndex];
            entry.residualRatio += pattern.residualRatio * normalizedWeights[profileIndex];
            entry.pctError += pattern.pctError * normalizedWeights[profileIndex];
            entry.count += 1;
        });
    });
    
    const aggregateResidualPattern = Object.values(residualPatternMap)
        .map(entry => ({
            rank: entry.rank,
            residual: entry.residual / entry.count,
            residualRatio: entry.residualRatio / entry.count,
            pctError: entry.pctError / entry.count
        }))
        .sort((a, b) => a.rank - b.rank);
    
    // Consistency metrics
    const zipfBConsistency = calculateConsistency(validProfiles.map(p => p.zipfParams.b));
    const richnessConsistency = calculateConsistency(validProfiles.map(p => p.vocabulary.richness));
    
    // Aggregate curve analysis metrics
    const avgKS = validProfiles.reduce((sum, p, i) => 
        sum + (p.curveAnalysis?.kolmogorovSmirnov ?? 1.0) * normalizedWeights[i], 0);
    const avgSmoothness = validProfiles.reduce((sum, p, i) => 
        sum + (p.curveAnalysis?.smoothness ?? 0) * normalizedWeights[i], 0);
    const avgRSquared = validProfiles.reduce((sum, p, i) => 
        sum + (p.curveAnalysis?.rSquared ?? 0) * normalizedWeights[i], 0);

    const avgLjungBox = validProfiles.reduce((sum, p, i) => 
        sum + (p.curveAnalysis?.ljungBox ?? 0) * normalizedWeights[i], 0);
    const avgLjungBoxPValue = validProfiles.reduce((sum, p, i) => 
        sum + (p.curveAnalysis?.ljungBoxPValue ?? 1.0) * normalizedWeights[i], 0);

    // For interpretation, take the most common one or generate new from average
    const avgLjungBoxInterpretation = interpretLjungBoxFromValues(avgLjungBox, avgLjungBoxPValue);
    
    return {
        zipfParams: { a: avgA, b: avgB },
        vocabulary: {
            avgRichness,
            avgWordLength: avgWordLength.toFixed(2),
            totalTexts: validProfiles.length
        },
        stats: {
            meanResidual: avgMeanResidual,
            stdDevResidual: avgStdDevResidual
        },
        curveAnalysis: {
            kolmogorovSmirnov: avgKS,
            smoothness: avgSmoothness,
            rSquared: avgRSquared,
            ljungBox: avgLjungBox,
            ljungBoxPValue: avgLjungBoxPValue,
            ljungBoxInterpretation: avgLjungBoxInterpretation,
        },
        topWords: aggregateTopWords,
        residualPattern: aggregateResidualPattern,
        consistency: {
            zipfBConsistency,
            richnessConsistency
        }
    };
};

/**
 * Creates an aggregate profile from multiple text profiles
 * Uses weighted average based on text length
 * @param {Array<Object>} textProfiles - Array of profiles from createTextProfile
 * @returns {Object} An aggregate profile with sub-profiles
 */
export const createAggregateProfile = textProfiles => {
    if (textProfiles.length === 0) {
        throw new Error('Cannot create aggregate profile from empty array');
    }
    
    // Use the random word set from the first profile (they should all share the same set)
    const randomWordSet = textProfiles[0].randomWordSet;
    
    // Calculate weights based on fullCorpus total words
    const totalWordsSum = textProfiles.reduce((sum, p) => {
        const fullCorpus = p.subProfiles.fullCorpus;
        return sum + (fullCorpus ? fullCorpus.vocabulary.totalWords : 0);
    }, 0);
    const weights = textProfiles.map(p => {
        const fullCorpus = p.subProfiles.fullCorpus;
        return fullCorpus ? fullCorpus.vocabulary.totalWords / totalWordsSum : 0;
    });
    
    // Aggregate each sub-profile type
    const subProfileTypes = ['fullCorpus', 'shortSwadesh', 'fullSwadesh', 'random'];
    const aggregatedSubProfiles = {};
    
    subProfileTypes.forEach(type => {
        const subProfiles = textProfiles.map(p => p.subProfiles[type]);
        aggregatedSubProfiles[type] = aggregateSubProfile(subProfiles, weights);
    });
    
    return {
        randomWordSet, // Preserve the random word set
        subProfiles: aggregatedSubProfiles,
        timestamp: Date.now()
    };
};

/**
 * Calculates consistency (coefficient of variation) of a metric across texts
 * Lower values = more consistent
 */
const calculateConsistency = values => {
    if (values.length < 2) return 0;
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const variance = values.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / values.length;
    const stdDev = Math.sqrt(variance);
    return mean !== 0 ? stdDev / mean : 0;
};

/**
 * Compares a single sub-profile pair
 * @param {Object} testSubProfile - Test sub-profile
 * @param {Object} baselineSubProfile - Baseline sub-profile
 * @returns {Object} Comparison results for this sub-profile
 */
const compareSubProfiles = (testSubProfile, baselineSubProfile) => {
    if (!testSubProfile || !baselineSubProfile) {
        return null; // Can't compare if either is missing
    }
    
    // Zipf parameter similarity
    const zipfDistance = Math.sqrt(
        Math.pow(testSubProfile.zipfParams.a - baselineSubProfile.zipfParams.a, 2) +
        Math.pow(testSubProfile.zipfParams.b - baselineSubProfile.zipfParams.b, 2)
    );
    const zipfSimilarity = 1 / (1 + zipfDistance / 100);
    
    // Vocabulary similarity
    // Handle both individual profiles (richness) and aggregate profiles (avgRichness)
    const testRichness = testSubProfile.vocabulary.richness ?? testSubProfile.vocabulary.avgRichness;
    const baselineRichness = baselineSubProfile.vocabulary.richness ?? baselineSubProfile.vocabulary.avgRichness;
    const richnessDiff = Math.abs(testRichness - baselineRichness);
    const richnessSimilarity = 1 / (1 + richnessDiff * 10);
    
    // Statistical similarity
    const meanResidualDiff = Math.abs(testSubProfile.stats.meanResidual - baselineSubProfile.stats.meanResidual);
    const stdDevDiff = Math.abs(testSubProfile.stats.stdDevResidual - baselineSubProfile.stats.stdDevResidual);
    const statsSimilarity = 1 / (1 + (meanResidualDiff + stdDevDiff) / 10);
    
    // Residual pattern similarity
    const testPatternMap = new Map(testSubProfile.residualPattern.map(p => [p.rank, p]));
    const baselinePatternMap = new Map(baselineSubProfile.residualPattern.map(p => [p.rank, p]));
    
    const commonRanks = [...testPatternMap.keys()].filter(rank => baselinePatternMap.has(rank));
    let patternSimilarity = 1;
    if (commonRanks.length > 0) {
        const patternDiffs = commonRanks.map(rank => {
            const test = testPatternMap.get(rank);
            const baseline = baselinePatternMap.get(rank);
            return Math.abs(test.residualRatio - baseline.residualRatio);
        });
        const avgPatternDiff = patternDiffs.reduce((a, b) => a + b, 0) / patternDiffs.length;
        patternSimilarity = 1 / (1 + avgPatternDiff * 5);
    }
    
    // Curve analysis similarity
    let curveSimilarity = 1;
    const testCurve = testSubProfile.curveAnalysis;
    const baselineCurve = baselineSubProfile.curveAnalysis;
    
    if (testCurve && baselineCurve) {
        // K-S similarity: smaller difference = more similar
        const ksDiff = Math.abs(testCurve.kolmogorovSmirnov - baselineCurve.kolmogorovSmirnov);
        const ksSimilarity = 1 / (1 + ksDiff * 5);
        
        // Smoothness similarity: smaller difference = more similar
        const smoothnessDiff = Math.abs(testCurve.smoothness - baselineCurve.smoothness);
        const smoothnessSimilarity = 1 / (1 + smoothnessDiff * 2);
        
        // R-squared similarity: smaller difference = more similar
        const rSquaredDiff = Math.abs(testCurve.rSquared - baselineCurve.rSquared);
        const rSquaredSimilarity = 1 / (1 + rSquaredDiff * 5);
        
        // Average of curve metrics
        curveSimilarity = (ksSimilarity + smoothnessSimilarity + rSquaredSimilarity) / 3;
    }
    
    // Overall similarity (weighted average, including curve analysis)
    const overallSimilarity = (
        zipfSimilarity * 0.25 +
        richnessSimilarity * 0.15 +
        statsSimilarity * 0.25 +
        patternSimilarity * 0.15 +
        curveSimilarity * 0.20
    );
    
    return {
        overallSimilarity: overallSimilarity.toFixed(4),
        componentSimilarities: {
            zipf: zipfSimilarity.toFixed(4),
            vocabulary: richnessSimilarity.toFixed(4),
            statistics: statsSimilarity.toFixed(4),
            residualPattern: patternSimilarity.toFixed(4),
            curveAnalysis: curveSimilarity.toFixed(4)
        },
        differences: {
            zipfDistance: zipfDistance.toFixed(4),
            richnessDiff: richnessDiff.toFixed(4),
            meanResidualDiff: meanResidualDiff.toFixed(4),
            stdDevDiff: stdDevDiff.toFixed(4)
        },
        curveAnalysis: testCurve && baselineCurve ? {
            kolmogorovSmirnov: {
                test: testCurve.kolmogorovSmirnov.toFixed(4),
                baseline: baselineCurve.kolmogorovSmirnov.toFixed(4),
                diff: Math.abs(testCurve.kolmogorovSmirnov - baselineCurve.kolmogorovSmirnov).toFixed(4)
            },
            smoothness: {
                test: testCurve.smoothness.toFixed(4),
                baseline: baselineCurve.smoothness.toFixed(4),
                diff: Math.abs(testCurve.smoothness - baselineCurve.smoothness).toFixed(4)
            },
            rSquared: {
                test: testCurve.rSquared.toFixed(4),
                baseline: baselineCurve.rSquared.toFixed(4),
                diff: Math.abs(testCurve.rSquared - baselineCurve.rSquared).toFixed(4)
            }
        } : null
    };
};

/**
 * Compares a test text profile against a baseline profile
 * Compares all sub-profiles and returns aggregate results
 * @param {Object} testProfile - Profile from createTextProfile
 * @param {Object} baselineProfile - Baseline profile (from createAggregateProfile or createTextProfile)
 * @returns {Object} Comparison results with similarity scores for each sub-profile
 */
export const compareProfiles = (testProfile, baselineProfile) => {
    const subProfileTypes = ['fullCorpus', 'shortSwadesh', 'fullSwadesh', 'random'];
    const subProfileComparisons = {};
    
    // Compare each sub-profile type
    subProfileTypes.forEach(type => {
        const testSub = testProfile.subProfiles[type];
        const baselineSub = baselineProfile.subProfiles[type];
        subProfileComparisons[type] = compareSubProfiles(testSub, baselineSub);
    });
    
    // Calculate overall similarity
    // Weight Random200 more heavily as it shows better discriminative power
    // Empirical observation: Random200 sub-profile consistently shows higher similarity
    // for same-author texts (e.g., 82% for Shakespeare plays vs 32-35% for full corpus).
    // This suggests Random200 captures authorial style independent of content/topic,
    // while full corpus is influenced by topic-specific vocabulary differences.
    const validComparisons = Object.values(subProfileComparisons).filter(c => c !== null);
    
    let overallSimilarity = '0.0000';
    if (validComparisons.length > 0) {
        // Weighted average: Random gets 40%, others share the remaining 60%
        const randomComp = subProfileComparisons.random;
        const otherComps = ['fullCorpus', 'shortSwadesh', 'fullSwadesh']
            .map(key => subProfileComparisons[key])
            .filter(c => c !== null);
        
        if (randomComp && otherComps.length > 0) {
            // Weighted: Random 40%, others 60% split equally
            const randomWeight = 0.4;
            const otherWeight = 0.6 / otherComps.length;
            const weightedSum = parseFloat(randomComp.overallSimilarity) * randomWeight +
                otherComps.reduce((sum, c) => sum + parseFloat(c.overallSimilarity) * otherWeight, 0);
            overallSimilarity = weightedSum.toFixed(4);
        } else {
            // Fallback to simple average if Random or others are missing
            overallSimilarity = (validComparisons.reduce((sum, c) => sum + parseFloat(c.overallSimilarity), 0) / validComparisons.length).toFixed(4);
        }
    }
    
    return {
        overallSimilarity,
        overallSimilarityUnweighted: validComparisons.length > 0
            ? (validComparisons.reduce((sum, c) => sum + parseFloat(c.overallSimilarity), 0) / validComparisons.length).toFixed(4)
            : '0.0000',
        subProfileComparisons,
        interpretation: interpretSimilarity(parseFloat(overallSimilarity))
    };
};

/**
 * Interprets similarity score
 * Adjusted thresholds based on empirical testing - Random200 sub-profile
 * shows higher discriminative power for same-author texts
 */
const interpretSimilarity = score => {
    if (score >= 0.75) return 'Very similar - likely same author';
    if (score >= 0.55) return 'Similar - possibly same author';
    if (score >= 0.40) return 'Moderately similar - uncertain, possibly same author';
    if (score >= 0.25) return 'Different - likely different author';
    return 'Very different - almost certainly different author';
};
