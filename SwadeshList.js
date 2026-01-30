/**
 * Swadesh List - 100 Basic English Words
 * 
 * The Swadesh list is a compilation of basic vocabulary items used in lexicostatistics
 * and glottochronology. These words are chosen because they are:
 * - Universal across languages
 * - Resistant to borrowing
 * - Stable over time
 * - Basic concepts that all humans use
 * 
 * This list can be used as a baseline for comparing vocabulary usage patterns
 * in authorship attribution and style analysis.
 */

export const swadesh100 = [
    // Pronouns and basic words
    "I", "you", "we", "this", "that", "who", "what", "not", "all", "many",
    
    // Numbers
    "one", "two", "big", "long", "small",
    
    // Body parts
    "person", "fish", "bird", "dog", "louse", "tree", "seed", "leaf", "root", "bark",
    "skin", "meat", "blood", "bone", "fat", "egg", "horn", "tail", "feather", "hair",
    "head", "ear", "eye", "nose", "mouth", "tooth", "tongue", "claw", "foot", "knee",
    "hand", "belly", "neck", "breasts", "heart", "liver",
    
    // Actions
    "drink", "eat", "bite", "see", "hear", "know", "sleep", "die", "kill", "swim",
    "fly", "walk", "come", "lie", "sit", "stand", "give", "say", "sun", "moon",
    "star", "water", "rain", "stone", "sand", "earth", "cloud", "smoke", "fire",
    "ash", "burn", "road", "mountain", "red", "green", "yellow", "white", "black",
    "night", "day", "year", "warm", "cold", "full", "new", "good", "round", "dry",
    "name"
];

/**
 * Swadesh List - Extended 207 Words
 * More comprehensive list including additional basic concepts
 */
export const swadesh207 = [
    // Pronouns and basic words
    "I", "you", "we", "this", "that", "who", "what", "not", "all", "many",
    "some", "other", "one", "two", "three", "four", "five",
    
    // Body parts
    "person", "fish", "bird", "dog", "louse", "snake", "worm", "tree", "seed", "leaf",
    "root", "bark", "skin", "meat", "blood", "bone", "fat", "egg", "horn", "tail",
    "feather", "hair", "head", "ear", "eye", "nose", "mouth", "tooth", "tongue",
    "fingernail", "foot", "leg", "knee", "hand", "wing", "belly", "guts", "neck",
    "back", "breast", "heart", "liver",
    
    // Actions and verbs
    "drink", "eat", "bite", "see", "hear", "know", "sleep", "die", "kill", "swim",
    "fly", "walk", "come", "lie", "sit", "stand", "give", "say", "sun", "moon",
    "star", "water", "rain", "stone", "sand", "earth", "cloud", "smoke", "fire",
    "ash", "burn", "road", "mountain", "red", "green", "yellow", "white", "black",
    "night", "day", "year", "warm", "cold", "full", "new", "good", "round", "dry",
    "name",
    
    // Extended vocabulary
    "man", "woman", "child", "husband", "wife", "mother", "father", "animal",
    "snake", "worm", "louse", "tree", "forest", "stick", "fruit", "flower", "grass",
    "rope", "skin", "meat", "fat", "blood", "bone", "egg", "horn", "tail",
    "feather", "hair", "head", "ear", "eye", "nose", "mouth", "tooth", "tongue",
    "fingernail", "foot", "leg", "knee", "hand", "wing", "belly", "guts", "neck",
    "back", "breast", "heart", "liver", "drink", "eat", "bite", "see", "hear",
    "know", "sleep", "die", "kill", "swim", "fly", "walk", "come", "lie", "sit",
    "stand", "give", "say", "sun", "moon", "star", "water", "rain", "stone", "sand",
    "earth", "cloud", "smoke", "fire", "ash", "burn", "road", "mountain", "red",
    "green", "yellow", "white", "black", "night", "day", "year", "warm", "cold",
    "full", "new", "good", "round", "dry", "name", "and", "if", "because", "at"
];

/**
 * Function words subset - words that indicate style rather than content
 * These are particularly useful for authorship attribution
 */
export const functionWords = [
    "the", "a", "an", "and", "or", "but", "if", "because", "when", "where",
    "who", "what", "which", "that", "this", "these", "those", "I", "you", "he",
    "she", "it", "we", "they", "is", "are", "was", "were", "be", "been", "being",
    "have", "has", "had", "do", "does", "did", "will", "would", "could", "should",
    "may", "might", "must", "can", "to", "of", "in", "on", "at", "for", "with",
    "by", "from", "as", "about", "into", "through", "during", "including", "against",
    "among", "throughout", "despite", "towards", "upon", "concerning", "to", "of",
    "in", "on", "at", "for", "with", "by", "from", "as", "about", "into"
];

/**
 * Check if a word is in the Swadesh list
 */
export const isSwadeshWord = (word, list = swadesh100) => {
    return list.includes(word.toLowerCase());
};

/**
 * Filter text to only Swadesh words (useful for style analysis)
 */
export const filterToSwadesh = (words, list = swadesh100) => {
    const swadeshSet = new Set(list.map(w => w.toLowerCase()));
    return words.filter(word => swadeshSet.has(word.toLowerCase()));
};

/**
 * Calculate what percentage of text consists of Swadesh words
 */
export const swadeshPercentage = (words, list = swadesh100) => {
    if (words.length === 0) return 0;
    const swadeshCount = filterToSwadesh(words, list).length;
    return (swadeshCount / words.length) * 100;
};

