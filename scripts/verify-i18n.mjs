import { TRANSLATIONS } from '../src/i18n/index.ts';
import { getSharedLinkStrings } from '../src/i18n/sharedLinkLabels.ts';
import { getSubscriptionTranslations } from '../src/i18n/subscriptionTranslations.ts';
import { getInspectorTranslations } from '../src/i18n/translations.ts';

const LOCALE_CODES = ['en', 'ar', 'fr', 'es', 'tr', 'de', 'ru', 'hi', 'zh'];

function collectLeafPaths(obj, prefix = '') {
  const map = new Map();
  if (Array.isArray(obj)) {
    map.set(`${prefix}.__length`, obj.length);
    obj.forEach((item, idx) => {
      const sub = collectLeafPaths(item, `${prefix}[${idx}]`);
      for (const [k, v] of sub.entries()) map.set(k, v);
    });
    return map;
  }
  if (obj && typeof obj === 'object') {
    for (const [key, val] of Object.entries(obj)) {
      const nextPrefix = prefix ? `${prefix}.${key}` : key;
      if (val !== null && typeof val === 'object') {
        const sub = collectLeafPaths(val, nextPrefix);
        for (const [k, v] of sub.entries()) map.set(k, v);
      } else {
        map.set(nextPrefix, val);
      }
    }
    return map;
  }
  map.set(prefix, obj);
  return map;
}

function validateRegistry(name, getForLang, extraChecks) {
  const enObj = getForLang('en');
  const enLeaves = collectLeafPaths(enObj);
  let failed = false;

  for (const code of LOCALE_CODES) {
    const localeObj = getForLang(code);
    const leaves = collectLeafPaths(localeObj);

    const missing = [];
    const empty = [];
    const extra = [];

    for (const [keyPath, enVal] of enLeaves.entries()) {
      if (!leaves.has(keyPath)) {
        missing.push(keyPath);
        continue;
      }
      const val = leaves.get(keyPath);
      if (typeof enVal === 'string') {
        if (typeof val !== 'string' || val.trim().length === 0) {
          empty.push(keyPath);
        }
      } else if (typeof enVal === 'number' && typeof val !== 'number') {
        empty.push(keyPath);
      }
    }

    for (const keyPath of leaves.keys()) {
      if (!enLeaves.has(keyPath)) {
        extra.push(keyPath);
      }
    }

    if (extraChecks) {
      const err = extraChecks(code, localeObj, enObj, leaves);
      if (err) {
        failed = true;
        console.error(`[FAIL] ${name} (${code}): ${err}`);
      }
    }

    if (missing.length || empty.length || extra.length) {
      failed = true;
      console.error(`[FAIL] ${name} (${code}) validation failed:`, {
        missing,
        empty,
        extra,
      });
    } else {
      console.log(`[PASS] ${name} [${code}]: ${leaves.size} keys verified`);
    }
  }

  return !failed;
}

const ok1 = validateRegistry(
  'VAULTIX Core Locales',
  (code) => TRANSLATIONS[code],
  (code, localeObj, _enObj, leaves) => {
    const expectedDir = code === 'ar' ? 'RTL' : 'LTR';
    if (localeObj.meta?.directionLabel !== expectedDir) {
      return `meta.directionLabel="${localeObj.meta?.directionLabel}" expected "${expectedDir}"`;
    }
    if (code === 'en') {
      for (const [k, v] of leaves.entries()) {
        if (typeof v === 'string' && /[\u0600-\u06FF]/.test(v)) {
          return `English locale contains Arabic at ${k}: ${v}`;
        }
      }
    }
    return null;
  }
);

const ok2 = validateRegistry(
  'Inspector Translations',
  (code) => getInspectorTranslations(code),
  (code, localeObj, enObj) => {
    if (code !== 'en' && localeObj.inspector?.title === enObj.inspector?.title) {
      return `inspector.title fell back to English ("${localeObj.inspector?.title}")`;
    }
    return null;
  }
);

const ok3 = validateRegistry(
  'Subscription Translations',
  (code) => getSubscriptionTranslations(code),
  (code, localeObj, enObj) => {
    if (code !== 'en' && localeObj.pricing?.title === enObj.pricing?.title) {
      return `pricing.title fell back to English ("${localeObj.pricing?.title}")`;
    }
    return null;
  }
);

const ok4 = validateRegistry(
  'Shared Link Scanner Strings',
  (code) => getSharedLinkStrings(code),
  (code, localeObj, enObj) => {
    if (code !== 'en' && localeObj.subtitle === enObj.subtitle) {
      return `subtitle fell back to English ("${localeObj.subtitle}")`;
    }
    return null;
  }
);

if (!ok1 || !ok2 || !ok3 || !ok4) {
  process.exit(1);
}

console.log(`\nAll 4 VAULTIX i18n registries verified 100% across all ${LOCALE_CODES.length} languages.`);
