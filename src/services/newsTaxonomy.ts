import type { NewsCategory } from '../types';

export interface NewsCategoryOption {
  id: NewsCategory;
  label: string;
  labelEn: string;
}

export const NEWS_CATEGORY_OPTIONS: NewsCategoryOption[] = [
  { id: 'THAILAND', label: 'ข่าวไทย', labelEn: 'Thailand' },
  { id: 'ASIA', label: 'เอเชีย', labelEn: 'Asia Pacific' },
  { id: 'GLOBAL', label: 'ข่าวโลก', labelEn: 'World' },
  { id: 'CENTRAL_BANKS', label: 'ธนาคารกลาง', labelEn: 'Central Banks' },
  { id: 'ECONOMY', label: 'เศรษฐกิจ', labelEn: 'Economy' },
  { id: 'CORPORATE', label: 'ธุรกิจและบริษัท', labelEn: 'Business & Corporate' },
  { id: 'FOREX_MACRO', label: 'ค่าเงินและมหภาค', labelEn: 'FX & Macro' },
  { id: 'ENERGY_COMMODITIES', label: 'พลังงานและสินค้าโภคภัณฑ์', labelEn: 'Energy & Commodities' },
  { id: 'GEOPOLITICS', label: 'ภูมิรัฐศาสตร์และการค้า', labelEn: 'Geopolitics & Trade' },
  { id: 'TECHNOLOGY_AI', label: 'เทคโนโลยีและ AI', labelEn: 'Technology & AI' },
  { id: 'CRYPTO', label: 'สินทรัพย์ดิจิทัล', labelEn: 'Digital Assets' },
  { id: 'PROJECT_EXPANSION', label: 'โครงการและการลงทุนภาคธุรกิจ', labelEn: 'Projects & Expansion' },
];

const LEGACY_CATEGORY_MAP: Partial<Record<NewsCategory, NewsCategory>> = {
  MSN_MONEY: 'THAILAND',
  YAHOO_WORLD: 'GLOBAL',
  MACRO: 'ECONOMY',
  FOREX: 'FOREX_MACRO',
  MITRADE: 'ECONOMY',
};

export function canonicalNewsCategory(category?: NewsCategory): NewsCategory | undefined {
  if (!category) return undefined;
  return LEGACY_CATEGORY_MAP[category] || category;
}

export function inferNewsCategory(
  title: string,
  summary: string | undefined,
  fallback: NewsCategory
): NewsCategory {
  const text = `${title || ''} ${summary || ''}`.toLocaleLowerCase();

  const rules: Array<{ category: NewsCategory; patterns: RegExp[] }> = [
    {
      category: 'CRYPTO',
      patterns: [/\bbitcoin\b|\bethereum\b|\bcrypto(currency)?\b|\bblockchain\b|\btokenization\b|\bสินทรัพย์ดิจิทัล\b|\bคริปโต\b/i],
    },
    {
      category: 'CENTRAL_BANKS',
      patterns: [/\bfederal reserve\b|\bfed\b|\becb\b|\bboj\b|\bboe\b|\bbank of thailand\b|\bcentral bank\b|\bmonetary policy\b|\bpolicy rate\b|\bธนาคารกลาง\b|\bกนง\b|\bดอกเบี้ยนโยบาย\b/i],
    },
    {
      category: 'ENERGY_COMMODITIES',
      patterns: [/\bcrude oil\b|\bbrent\b|\bwti\b|\bnatural gas\b|\bopec\b|\bgold price\b|\bcopper\b|\benergy supply\b|\bน้ำมันดิบ\b|\bก๊าซธรรมชาติ\b|\bทองคำ\b|\bพลังงาน\b/i],
    },
    {
      category: 'TECHNOLOGY_AI',
      patterns: [/\bartificial intelligence\b|\bgenerative ai\b|\bsemiconductor\b|\bchipmaker\b|\bdata center\b|\bcybersecurity\b|\bmachine learning\b|\bปัญญาประดิษฐ์\b|\bชิป\b|\bดาต้าเซ็นเตอร์\b/i],
    },
    {
      category: 'GEOPOLITICS',
      patterns: [/\bgeopolitic\w*\b|\bsanction\w*\b|\btariff\w*\b|\btrade war\b|\bborder conflict\b|\bdiplomatic crisis\b|\bภูมิรัฐศาสตร์\b|\bมาตรการคว่ำบาตร\b|\bภาษีนำเข้า\b|\bสงครามการค้า\b/i],
    },
    {
      category: 'FOREX_MACRO',
      patterns: [/\bforex\b|\bexchange rate\b|\bus dollar\b|\bdollar index\b|\byen\b|\beuro\b|\bbaht\b|\bcurrency\b|\bค่าเงินบาท\b|\bอัตราแลกเปลี่ยน\b|\bเงินเฟ้อ\b|\bจีดีพี\b/i],
    },
    {
      category: 'PROJECT_EXPANSION',
      patterns: [/\bcapex\b|\bexpansion project\b|\bnew factory\b|\binfrastructure project\b|\bdata center project\b|\bโครงการก่อสร้าง\b|\bขยายโรงงาน\b|\bเมกะโปรเจกต์\b/i],
    },
  ];

  for (const rule of rules) {
    if (rule.patterns.some((pattern) => pattern.test(text))) return rule.category;
  }

  return fallback;
}

export function newsCategoryLabel(category?: NewsCategory): string {
  if (!category) return 'ไม่ระบุหมวด';
  const canonical = canonicalNewsCategory(category);
  return NEWS_CATEGORY_OPTIONS.find((item) => item.id === canonical)?.label || 'ข่าวทั่วไป';
}
