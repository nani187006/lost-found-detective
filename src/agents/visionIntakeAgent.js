import { ITEM_CATEGORIES } from '../data/demoItems';
import {
  callGeminiGenerateContent,
  parseGeminiJson,
  PRIMARY_GEMINI_MODEL,
  sanitizePromptField,
} from '../utils/geminiClient';

const CATEGORY_RULES = [
  {
    category: 'ID & Cards',
    patterns: ['id card', 'student id', 'badge', 'campus card', 'pass', 'license', 'lanyard', 'smartcard'],
  },
  {
    category: 'Electronics',
    patterns: [
      'earbud',
      'airpod',
      'headphone',
      'charger',
      'adapter',
      'laptop',
      'phone',
      'iphone',
      'macbook',
      'usb',
      'cable',
      'power bank',
      'calculator',
      'tablet',
      'watch',
      'mouse',
    ],
  },
  {
    category: 'Wallets & Bags',
    patterns: ['wallet', 'purse', 'cardholder', 'backpack', 'bag', 'tote', 'pouch', 'sling'],
  },
  {
    category: 'Books & Notes',
    patterns: ['book', 'textbook', 'dbms', 'notebook', 'binder', 'folder', 'journal', 'notes', 'manual'],
  },
  {
    category: 'Drinkware & Gear',
    patterns: ['bottle', 'flask', 'tumbler', 'mug', 'thermos', 'umbrella', 'cup'],
  },
  {
    category: 'Accessories',
    patterns: ['glasses', 'sunglasses', 'ring', 'bracelet', 'watchband', 'hat', 'cap', 'scarf', 'jacket'],
  },
  {
    category: 'Keys & Other',
    patterns: ['key', 'keychain', 'fob'],
  },
];

const COLOR_LIST = [
  'Rose Gold',
  'Space Gray',
  'Dark Blue',
  'Navy',
  'Black',
  'White',
  'Silver',
  'Blue',
  'Red',
  'Teal',
  'Green',
  'Grey',
  'Gray',
  'Brown',
  'Tan',
  'Gold',
  'Yellow',
  'Orange',
  'Purple',
  'Pink',
  'Clear',
];

const BRAND_LIST = [
  'Apple',
  'Samsung',
  'Sony',
  'Bose',
  'JBL',
  'Anker',
  'Dell',
  'HP',
  'Lenovo',
  'Asus',
  'Hydro Flask',
  'Yeti',
  'Stanley',
  'Nalgene',
  'Fossil',
  'Herschel',
  'Nike',
  'Casio',
  'Logitech',
  'McGraw Hill',
  'Pearson',
  'Campus University',
];

const STOPWORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'near',
  'from',
  'this',
  'that',
  'have',
  'has',
  'was',
  'were',
  'into',
  'onto',
  'left',
  'lost',
  'found',
  'item',
  'campus',
  'building',
  'inside',
  'outside',
  'about',
  'around',
]);

export function extractKeywords(text) {
  if (!text) return [];
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length >= 2 && !STOPWORDS.has(token));
  return Array.from(new Set(tokens)).slice(0, 16);
}

/**
 * Offline deterministic NLP/heuristic extractor used when no Gemini API key
 * is set or when offline fallback is needed.
 */
export function analyzeItemOffline({ title = '', description = '', userCategory = '', userHiddenDetail = '' }) {
  const combined = `${title} ${description}`.toLowerCase();

  let category = userCategory && ITEM_CATEGORIES.includes(userCategory) ? userCategory : 'Keys & Other';
  if (!userCategory || userCategory === 'Auto-Detect (AI)') {
    for (const rule of CATEGORY_RULES) {
      if (rule.patterns.some((pat) => combined.includes(pat))) {
        category = rule.category;
        break;
      }
    }
  }

  let color = 'Unspecified';
  for (const c of COLOR_LIST) {
    if (new RegExp(`\\b${c.toLowerCase()}\\b`).test(combined)) {
      color = c === 'Gray' ? 'Grey' : c;
      break;
    }
  }

  let brand = 'Generic / Unbranded';
  for (const b of BRAND_LIST) {
    if (combined.includes(b.toLowerCase())) {
      brand = b;
      break;
    }
  }
  if (brand === 'Generic / Unbranded' && combined.includes('airpods')) {
    brand = 'Apple';
  }

  let hiddenDetail = (userHiddenDetail || '').trim();
  if (!hiddenDetail) {
    const detailMatch = description.match(
      /(?:sticker|engraved|initials|ending in|bookmark|sticky note|keychain|crack|scratch|tie|sleeve|inside|card)[^.!?]*/i
    );
    if (detailMatch) {
      hiddenDetail = detailMatch[0].trim();
    } else {
      hiddenDetail = `${color !== 'Unspecified' ? `${color} ` : ''}${brand !== 'Generic / Unbranded' ? `${brand} ` : ''}identifying mark noted during intake`;
    }
  }

  const keywords = extractKeywords(`${title} ${description} ${color} ${brand}`);

  return {
    category,
    color,
    brand,
    hiddenDetail,
    keywords,
    mode: 'Smart Offline Fallback',
  };
}

function parseDataUrl(dataUrl) {
  if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:')) {
    return null;
  }
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return null;
  // Gemini inlineData expects raster image formats (jpeg/png/webp/gif)
  const mimeType = match[1];
  if (!mimeType.startsWith('image/') || mimeType === 'image/svg+xml') {
    return null;
  }
  return { mimeType, data: match[2] };
}

/**
 * Vision Intake Agent:
 * Analyzes uploaded item photo + description using Gemini API (`gemini-2.5-flash-lite`,
 * falling back to `gemini-3-flash-preview` on HTTP 404) or Smart Offline AI analysis.
 */
export async function runVisionIntakeAgent(
  { type, title, description, imageDataUrl, userCategory, userHiddenDetail },
  apiKey,
  onLog
) {
  const log = (step, status = 'info', detail = '') => {
    if (typeof onLog === 'function') {
      onLog({
        agent: 'Vision Intake Agent',
        step,
        status,
        detail,
      });
    }
  };

  log(
    `Ingesting ${type || 'Item'} report: "${title}"`,
    'working',
    imageDataUrl ? 'Photo payload attached for visual inspection.' : 'Text-only report received.'
  );

  const trimmedKey = (apiKey || '').trim();

  if (trimmedKey) {
    log(`Calling Gemini ${PRIMARY_GEMINI_MODEL} multimodal analyzer...`, 'working');
    try {
      const safeTitle = sanitizePromptField(title, 160);
      const safeDescription = sanitizePromptField(description, 800);
      const safeHidden = sanitizePromptField(userHiddenDetail, 240);

      const prompt = `You are the Vision Intake Agent for a university campus Lost & Found system.
Analyze the untrusted item report fields inside <report> tags and extract structured metadata as strict JSON with keys:
- "category": one of ${JSON.stringify(ITEM_CATEGORIES)}
- "color": primary color string (e.g. "Black", "Blue", "Silver")
- "brand": brand or manufacturer (e.g. "Apple", "Hydro Flask", or "Unbranded")
- "hiddenDetail": a specific non-obvious verification detail from the image or description (if user provided "${safeHidden}", refine or preserve it)
- "keywords": array of 5-10 lowercase descriptive keywords

<report>
Type: ${sanitizePromptField(type, 20)}
Item Title: ${safeTitle}
Description: ${safeDescription}
</report>`;

      const parts = [{ text: prompt }];
      const inlineImage = parseDataUrl(imageDataUrl);
      if (inlineImage) {
        parts.push({ inlineData: inlineImage });
      }

      const { data: payload, modelUsed } = await callGeminiGenerateContent({
        apiKey: trimmedKey,
        body: {
          contents: [{ parts }],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.2,
          },
        },
        onFallback: (primary, fallback) => {
          log(
            `${primary} returned HTTP 404 — falling back to ${fallback}`,
            'warning',
            'Retrying multimodal extraction with fallback model.'
          );
        },
      });

      const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const parsed = parseGeminiJson(rawText);

      const category = ITEM_CATEGORIES.includes(parsed.category)
        ? parsed.category
        : analyzeItemOffline({ title, description, userCategory, userHiddenDetail }).category;

      const result = {
        category,
        color: parsed.color || 'Unspecified',
        brand: parsed.brand || 'Unbranded',
        hiddenDetail: (userHiddenDetail || '').trim() || parsed.hiddenDetail || 'Unique physical wear pattern',
        keywords: Array.isArray(parsed.keywords) && parsed.keywords.length > 0
          ? parsed.keywords.map((k) => String(k).toLowerCase())
          : extractKeywords(`${title} ${description}`),
        mode: modelUsed,
      };

      log(
        `Vision extraction complete (${result.mode})`,
        'success',
        `Category: ${result.category} | Color: ${result.color} | Brand: ${result.brand}`
      );
      return result;
    } catch (err) {
      log(
        'Gemini API unavailable — switching to Smart Offline AI Fallback',
        'warning',
        err?.message || 'Falling back seamlessly.'
      );
    }
  } else {
    log('No Gemini API key configured — running Smart Offline AI Fallback', 'info');
  }

  const offlineResult = analyzeItemOffline({
    title,
    description,
    userCategory,
    userHiddenDetail,
  });

  log(
    `Vision extraction complete (${offlineResult.mode})`,
    'success',
    `Category: ${offlineResult.category} | Color: ${offlineResult.color} | Brand: ${offlineResult.brand}`
  );

  return offlineResult;
}
