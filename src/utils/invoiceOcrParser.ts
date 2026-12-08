import { normalizeString } from '@/utils/normalization';
import { Material } from '@/integrations/supabase/types';

export type CatalogMaterialOption = Material & {
  isSupplierAssociated?: boolean;
  supplier_code?: string;
  last_price?: number;
  estimated_price?: number;
};

export interface ExtractedLineItem {
  id: string;
  originalText: string;
  rawMaterialName: string;
  quantity: number;
  unitName: string;
  unitPrice: number;
  matchedMaterial: CatalogMaterialOption | null;
  status: 'matched' | 'partial' | 'unmatched';
}

export interface InvoiceHeaderInfo {
  supplierName?: string;
  rif?: string;
  invoiceNumber?: string;
  issueDate?: string;
  serialMachine?: string;
}

export const UNIT_REGEX: Record<string, RegExp> = {
  KG: /\b(kg|kgs|kilo|kilos|kilogramo|kilogramos)\b/i,
  LT: /\b(lt|lts|litro|litros)\b/i,
  UND: /\b(und|unds|unid|unids|unidad|unidades|pza|pzas|pz|pieza|piezas)\b/i,
  MT: /\b(mt|mts|metro|metros)\b/i,
  GR: /\b(gr|grs|gramo|gramos)\b/i,
  CAJA: /\b(caja|cajas|cja|cjas)\b/i,
  PQTE: /\b(paquete|paquetes|pqte|pqtes|pack)\b/i,
};

export const normalizeText = (str: string): string => {
  return normalizeString(str || '');
};

export const parseVenNumber = (str: string | undefined | null): number => {
  if (!str) return 0;
  let clean = str.trim().replace(/[^\d.,]/g, '');
  if (!clean) return 0;

  if (clean.includes('.') && clean.includes(',')) {
    clean = clean.replace(/\./g, '').replace(',', '.');
  } else if (clean.includes(',')) {
    clean = clean.replace(',', '.');
  } else if (clean.includes('.')) {
    const parts = clean.split('.');
    if (
      parts.length === 2 &&
      parts[1].length === 3 &&
      parseInt(parts[0], 10) > 0 &&
      parseInt(parts[0], 10) < 1000
    ) {
      clean = parts[0] + parts[1];
    }
  }

  const num = parseFloat(clean);
  return isNaN(num) ? 0 : num;
};

export const sanitizeOcrDigits = (str: string): string => {
  return str
    .replace(/[Oo]/g, '0')
    .replace(/[Il|]/g, '1')
    .replace(/[Ss]/g, '5')
    .replace(/[Bb]/g, '8')
    .replace(/[^\d]/g, '');
};

export const matchMaterialInCatalog = (
  rawText: string,
  catalog: CatalogMaterialOption[]
): { material: CatalogMaterialOption | null; status: 'matched' | 'partial' | 'unmatched' } => {
  if (!rawText || catalog.length === 0) {
    return { material: null, status: 'unmatched' };
  }

  const cleanQuery = normalizeText(rawText)
    .replace(/[^a-z0-9\u00C0-\u00FF]+/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const queryWords = cleanQuery.split(/\s+/).filter((w) => w.length > 2);

  let bestMatch: CatalogMaterialOption | null = null;
  let bestScore = 0;

  for (const m of catalog) {
    const cleanName = normalizeText(m.name || '')
      .replace(/[^a-z0-9\u00C0-\u00FF]+/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const cleanCode = normalizeText(m.code || '')
      .replace(/[^a-z0-9\u00C0-\u00FF]+/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const cleanSupplierCode = normalizeText(m.supplier_code || '')
      .replace(/[^a-z0-9\u00C0-\u00FF]+/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const aliases = (m.search_aliases || []).map((a) =>
      normalizeText(a).replace(/[^a-z0-9\u00C0-\u00FF]+/gi, ' ').trim()
    );

    if (
      cleanName === cleanQuery ||
      (cleanCode && cleanCode === cleanQuery) ||
      (cleanSupplierCode && cleanSupplierCode === cleanQuery)
    ) {
      return { material: m, status: 'matched' };
    }

    if (aliases.some((a) => a === cleanQuery)) {
      return { material: m, status: 'matched' };
    }

    let score = 0;

    if (cleanName.length >= 3 && cleanQuery.includes(cleanName)) {
      score += 80;
    }

    if (cleanCode && cleanCode.length >= 3 && cleanQuery.includes(cleanCode)) {
      score += 45;
    }
    if (cleanSupplierCode && cleanSupplierCode.length >= 3 && cleanQuery.includes(cleanSupplierCode)) {
      score += 50;
    }

    const matWords = cleanName.split(/\s+/).filter((w) => w.length > 2);
    if (matWords.length > 0) {
      let matchedWordsCount = 0;
      matWords.forEach((w) => {
        if (queryWords.includes(w) || cleanQuery.includes(w)) {
          matchedWordsCount++;
          score += 20;
        }
      });

      if (matchedWordsCount === matWords.length) {
        score += 40;
      } else if (matWords.length > 1 && matchedWordsCount < matWords.length) {
        const unmatched = matWords.length - matchedWordsCount;
        score -= unmatched * 25;
      }
    }

    aliases.forEach((alias) => {
      if (alias.length >= 3 && cleanQuery.includes(alias)) {
        score += 40;
      }
    });

    if (m.isSupplierAssociated) {
      score += 70;
    }

    if (score > bestScore) {
      bestScore = score;
      bestMatch = m;
    }
  }

  if (bestMatch && bestScore >= 35) {
    return { material: bestMatch, status: 'matched' };
  } else if (bestMatch && bestScore >= 15) {
    return { material: bestMatch, status: 'partial' };
  }

  return { material: null, status: 'unmatched' };
};

export const parseSeniatTicketText = (
  text: string,
  catalog: CatalogMaterialOption[]
): {
  detectedRif: string;
  detectedSupplier: string;
  detectedInvNumber: string;
  detectedDate: string;
  detectedSerial: string;
  parsedLines: ExtractedLineItem[];
} => {
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  // 1. EMISOR RIF EXTRACTION
  let detectedRif = '';
  for (let i = 0; i < Math.min(12, lines.length); i++) {
    const line = lines[i];
    if (/cliente|comprador|tente:|razon social del cliente/i.test(line)) break;

    const rifHeaderMatch = line.match(
      /(?:RIF|R\.?I\.?F\.?|N\.?I\.?F\.?)[\s:#-]*([JVGPEjvgpe\]|1]?)\s*[-:]?\s*([0-9OoIlSsBb\s-]{7,15})/i
    );
    if (rifHeaderMatch) {
      let rawLetter = (rifHeaderMatch[1] || 'J').toUpperCase();
      if (rawLetter === ']' || rawLetter === '|' || rawLetter === '1') rawLetter = 'J';
      if (!['J', 'V', 'G', 'E', 'P'].includes(rawLetter)) rawLetter = 'J';

      const digits = sanitizeOcrDigits(rifHeaderMatch[2]);
      if (digits.length >= 7 && digits.length <= 10) {
        detectedRif = `${rawLetter}-${digits}`;
        break;
      }
    }
  }

  if (!detectedRif) {
    for (let i = 0; i < Math.min(10, lines.length); i++) {
      const line = lines[i];
      if (/cliente|comprador|tente:/i.test(line)) break;
      const genericRifMatch = line.match(/\b([JVGPEjvgpe])-?(\d{7,9})(?:-(\d))?\b/i);
      if (genericRifMatch) {
        const letter = genericRifMatch[1].toUpperCase();
        const body = genericRifMatch[2];
        const check = genericRifMatch[3];
        detectedRif = check ? `${letter}-${body}-${check}` : `${letter}-${body}`;
        break;
      }
    }
  }

  // 2. INVOICE NUMBER EXTRACTION
  let detectedInvNumber = '';
  for (let i = 0; i < Math.min(25, lines.length); i++) {
    const line = lines[i];
    if (/factura|fact\.?\b|doc\.?\s*fiscal|comprobante\s*fiscal/i.test(line)) {
      const sameLineMatch = line.match(
        /(?:factura|fact|doc\.?\s*fiscal|comprobante\s*fiscal)[\s:#.N°n°nro]*([0-9]{4,10})\b/i
      );
      if (sameLineMatch) {
        detectedInvNumber = sameLineMatch[1];
        break;
      }

      const numbersOnLine = Array.from(line.matchAll(/\b([0-9]{4,10})\b/g)).map((m) => m[1]);
      if (numbersOnLine.length > 0) {
        detectedInvNumber = numbersOnLine[0];
        break;
      }

      if (i + 1 < lines.length) {
        const nextLine = lines[i + 1].trim();
        const nextLineMatch =
          nextLine.match(/^([0-9]{4,10})$/) || nextLine.match(/\b([0-9]{4,10})\b/);
        if (nextLineMatch && !/fecha|hora|rif|cliente|ci|control|serial/i.test(nextLine)) {
          detectedInvNumber = nextLineMatch[1];
          break;
        }
      }
    }
  }

  if (!detectedInvNumber) {
    for (let i = 0; i < Math.min(20, lines.length); i++) {
      const line = lines[i];
      if (/control|rif|ci|telf|telefono|fecha|serial|z\d|subtotal|total/i.test(line)) continue;
      const paddedMatch = line.match(/\b(00[0-9]{4,8})\b/);
      if (paddedMatch) {
        detectedInvNumber = paddedMatch[1];
        break;
      }
    }
  }

  if (!detectedInvNumber) {
    for (let i = 0; i < Math.min(20, lines.length); i++) {
      const line = lines[i];
      if (/control|rif|ci|telf|telefono|fecha|serial|z\d/i.test(line)) continue;
      const nroMatch = line.match(/(?:nro|n°|num|no)[\s.:#]*([0-9]{4,10})/i);
      if (nroMatch) {
        detectedInvNumber = nroMatch[1];
        break;
      }
    }
  }

  // 3. DATE EXTRACTION
  let detectedDate = '';
  const dateMatch = text.match(/\b(?:fecha|fec)?[\s:#]*(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})\b/i);
  if (dateMatch) {
    const [, day, month, year] = dateMatch;
    const fullYear = year.length === 2 ? `20${year}` : year;
    detectedDate = `${fullYear}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  }

  // 4. FISCAL SERIAL & SUPPLIER
  let detectedSerial = '';
  const serialMatch = text.match(/\b([Zz]\d[A-Za-z0-9]{7,11})\b/);
  if (serialMatch) detectedSerial = serialMatch[1].toUpperCase();

  let detectedSupplier = '';
  for (let i = 0; i < Math.min(8, lines.length); i++) {
    const line = lines[i];
    if (
      line.length > 3 &&
      !line.match(/seniat|sentat|factura|rif|fecha|control|página|cliente|dir:|telf/i)
    ) {
      if (!detectedSupplier && line.match(/[A-Z]{3,}/)) {
        detectedSupplier = line;
      }
    }
  }

  // 5. PARSE LINE ITEMS
  const parsedLines: ExtractedLineItem[] = [];
  let itemStartIndex = 0;
  for (let i = 0; i < Math.min(25, lines.length); i++) {
    const l = lines[i];
    if (/fecha|hora|factura:\s*[0-9]|condicion|dep:\s*\d|vend(?:edor)?\s*:/i.test(l)) {
      itemStartIndex = i + 1;
    }
  }

  let itemEndIndex = lines.length;
  for (let i = itemStartIndex; i < lines.length; i++) {
    const l = lines[i];
    if (
      /^(subttl|subtotal|bi\s|iva|transferencia|efectivo|pago|total\s*(?:bs|\$|:|\d|$)|mu\s|z\d|serial)/i.test(
        l
      )
    ) {
      itemEndIndex = i;
      break;
    }
  }

  const itemLines = lines.slice(itemStartIndex, itemEndIndex);

  for (let i = 0; i < itemLines.length; i++) {
    const line = itemLines[i];
    if (line.match(/^(factura|fecha|hora|-{3,})/i)) continue;

    const qtyPriceMatch = line.match(
      /\b(\d+(?:[.,]\d+)?)\s*(kg|lts|lt|und|pza|caja|pqte|mts|gr)?\s*(?:x|\*)\s*(?:bs\.?|\$)?\s*([0-9]{1,3}(?:\.[0-9]{3})*(?:,[0-9]{1,2})?|[0-9]+(?:[.,][0-9]{1,2})?)/i
    );

    if (qtyPriceMatch) {
      const qty = parseVenNumber(qtyPriceMatch[1]) || 1;
      const unitName = (qtyPriceMatch[2] || 'UND').toUpperCase();
      const uPrice = parseVenNumber(qtyPriceMatch[3]);

      const nextLine = itemLines[i + 1] || '';
      let rawMaterial = nextLine
        .replace(/\((?:G|6|E|R|A|B)\)/gi, '')
        .replace(/(?:bs\.?|\$)?\s*[0-9]{1,3}(?:\.[0-9]{3})*(?:,[0-9]{1,2})?\s*[a-z0-9]?$/i, '')
        .replace(/\b(\d+[.,]\d{2}|\d+\.\d{3},\d{2})\b/g, '')
        .replace(/[^\w\s\u00C0-\u00FF-]/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim();

      if (rawMaterial.length > 1) {
        const matched = matchMaterialInCatalog(rawMaterial, catalog);
        parsedLines.push({
          id: `extracted-${i}-${Date.now()}`,
          originalText: `${line} \n ${nextLine}`,
          rawMaterialName: rawMaterial,
          quantity: qty,
          unitName,
          unitPrice: uPrice,
          matchedMaterial: matched.material,
          status: matched.status,
        });
        i++;
        continue;
      }
    }

    if (/\d/.test(line)) {
      let quantity = 1;
      let unitName = 'UND';
      let unitPrice = 0;

      for (const [uName, pattern] of Object.entries(UNIT_REGEX)) {
        if (pattern.test(line)) {
          unitName = uName;
          break;
        }
      }

      const qtyM = line.match(
        /\b(\d+(?:[.,]\d+)?)\s*(?:x|\*|kg|lts|lt|und|pza|caja|pqte|mts|gr)\b/i
      );
      if (qtyM) {
        quantity = parseVenNumber(qtyM[1]) || 1;
      }

      const priceMatches = line.match(
        /\b([0-9]{1,3}(?:\.[0-9]{3})*(?:,[0-9]{1,2})?|[0-9]+(?:[.,][0-9]{1,2})?)\b/g
      );
      if (priceMatches && priceMatches.length > 0) {
        unitPrice = parseVenNumber(priceMatches[0]);
      }

      const rawMaterial = line
        .replace(/^(item|art|cod|código|descripción|cant|p\.u|total)\b/gi, '')
        .replace(/\b(\d+(?:[.,]\d+)?)\s*(?:x|\*|kg|lts|lt|und|pza|caja|pqte|mts|gr)\b/gi, '')
        .replace(/\((?:G|6|E|R|A|B)\)/gi, '')
        .replace(/(?:bs\.?|\$)?\s*[0-9]{1,3}(?:\.[0-9]{3})*(?:,[0-9]{1,2})?\s*[a-z0-9]?$/i, '')
        .replace(/\b(\d+[.,]\d{2}|\d+\.\d{3},\d{2})\b/g, '')
        .replace(/[^\w\s\u00C0-\u00FF-]/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim();

      if (
        rawMaterial.length > 2 &&
        !rawMaterial.match(/^(seniat|sentat|subtotal|total|fecha|cliente|factura|tente)/i)
      ) {
        const matched = matchMaterialInCatalog(rawMaterial, catalog);
        parsedLines.push({
          id: `extracted-${i}-${Date.now()}`,
          originalText: line,
          rawMaterialName: rawMaterial,
          quantity,
          unitName,
          unitPrice,
          matchedMaterial: matched.material,
          status: matched.status,
        });
      }
    }
  }

  return {
    detectedRif,
    detectedSupplier,
    detectedInvNumber,
    detectedDate,
    detectedSerial,
    parsedLines,
  };
};
