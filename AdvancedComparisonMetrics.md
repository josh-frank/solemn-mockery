# Advanced Comparison Metrics for Zipf Profile Analysis

## Current Metrics (Basic)
The current `compareProfiles` function uses:
1. **Zipf Parameter Distance** - Euclidean distance between (a, b) parameters
2. **Vocabulary Richness** - Difference in unique/total word ratios
3. **Statistical Similarity** - Mean and std dev of residuals
4. **Residual Pattern** - Comparison at key ranks (1, 5, 10, 20, 50, 100)

## Proposed Advanced Metrics

### 1. **Rank-Frequency Curve Analysis**
Instead of just comparing parameters, analyze the entire curve shape:
- **Kolmogorov-Smirnov Test**: Compare the cumulative distribution functions
- **Curve Smoothness**: Measure how "smooth" vs "jagged" the frequency curve is
- **Power Law Fit Quality**: R² value for how well data fits Zipf's law
- **Deviation Points**: Identify specific ranks where profiles diverge most

### 2. **Vocabulary Overlap Metrics**
Compare actual word usage, not just statistics:
- **Jaccard Similarity**: Overlap of top N words between profiles
- **Cosine Similarity**: Vector similarity of word frequency distributions
- **Word Rank Correlation**: Spearman correlation of word rankings
- **Unique Word Ratio**: How many words appear in one profile but not the other

### 3. **Residual Distribution Analysis**
Go beyond mean/std dev:
- **Residual Skewness**: Is the distribution left/right skewed?
- **Residual Kurtosis**: How "peaky" vs "flat" is the distribution?
- **Outlier Detection**: Identify words with unusually high/low residuals
- **Residual Clustering**: Are deviations clustered at certain rank ranges?

### 4. **Temporal/Sequential Patterns**
If you have multiple texts from an author:
- **Consistency Over Time**: How stable is the profile across texts?
- **Style Drift Detection**: Identify when writing style changes
- **Topic Influence**: Separate style from topic-specific vocabulary

### 5. **Multi-Scale Analysis**
Analyze at different granularities:
- **Short vs Long Word Patterns**: Compare 1-3 letter vs 4+ letter words
- **Function Word Analysis**: Focus on "the", "and", "of", etc. (style markers)
- **Content Word Analysis**: Focus on nouns/verbs (topic markers)
- **N-gram Patterns**: Bigrams/trigrams in addition to unigrams

### 6. **Entropy-Based Metrics**
Measure information content and predictability:
- **Shannon Entropy**: Measure of vocabulary diversity
- **Relative Entropy (KL Divergence)**: How different are the distributions?
- **Conditional Entropy**: Predictability of next word given previous
- **Perplexity**: How "surprised" is the model by the text?

### 7. **Statistical Tests**
Formal hypothesis testing:
- **Chi-Square Test**: Compare frequency distributions
- **Mann-Whitney U Test**: Compare residual distributions
- **Anderson-Darling Test**: Test if residuals follow expected distribution
- **Bootstrap Confidence Intervals**: Uncertainty quantification

### 8. **Machine Learning Features**
Extract features for ML-based comparison:
- **Feature Vectors**: Combine all metrics into a single vector
- **Principal Component Analysis**: Reduce dimensionality
- **Anomaly Detection**: Flag texts that are statistical outliers
- **Clustering**: Group similar profiles together

### 9. **Domain-Specific Metrics**
For authorship/AI detection:
- **AI-Like Patterns**: Known characteristics of LLM-generated text
- **Human-Like Patterns**: Characteristics of human writing
- **Plagiarism Indicators**: Sudden style shifts within a text
- **Translation Artifacts**: Patterns suggesting translated text

### 10. **Confidence Scoring**
Not just similarity, but how confident:
- **Sample Size Adjustment**: Larger texts = more reliable
- **Baseline Stability**: How consistent is the baseline profile?
- **Metric Agreement**: Do all metrics agree or conflict?
- **Uncertainty Propagation**: Error bars on similarity scores

## Implementation Priority

**High Priority (Most Impactful):**
1. Rank-frequency curve analysis (K-S test, curve smoothness)
2. Vocabulary overlap (Jaccard, cosine similarity)
3. Residual distribution analysis (skewness, kurtosis)
4. Entropy-based metrics (Shannon, KL divergence)

**Medium Priority:**
5. Multi-scale analysis (function vs content words)
6. Statistical tests (chi-square, Mann-Whitney)
7. Confidence scoring

**Lower Priority (Research/Experimental):**
8. Temporal patterns (if you have time-series data)
9. ML features (if building a classifier)
10. Domain-specific patterns (requires training data)

## Example Enhanced Comparison Function Structure

```javascript
export const advancedCompareProfiles = (testProfile, baselineProfile) => {
    return {
        // Current metrics
        basicSimilarity: compareProfiles(testProfile, baselineProfile),
        
        // Advanced metrics
        curveAnalysis: {
            kolmogorovSmirnov: calculateKS(testProfile, baselineProfile),
            curveSmoothness: calculateSmoothness(testProfile),
            rSquared: calculateRSquared(testProfile)
        },
        
        vocabularyOverlap: {
            jaccard: calculateJaccard(testProfile, baselineProfile),
            cosine: calculateCosine(testProfile, baselineProfile),
            rankCorrelation: calculateSpearman(testProfile, baselineProfile)
        },
        
        residualAnalysis: {
            skewness: calculateSkewness(testProfile),
            kurtosis: calculateKurtosis(testProfile),
            outliers: detectOutliers(testProfile)
        },
        
        entropyMetrics: {
            shannon: calculateShannon(testProfile),
            klDivergence: calculateKL(testProfile, baselineProfile),
            perplexity: calculatePerplexity(testProfile)
        },
        
        confidence: {
            sampleSize: testProfile.vocabulary.totalWords,
            baselineStability: baselineProfile.consistency?.zipfBConsistency,
            metricAgreement: calculateAgreement(...)
        }
    };
};
```

