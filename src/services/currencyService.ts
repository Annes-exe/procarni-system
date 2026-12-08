
import { exchangeRateService } from '@/integrations/supabase/services/exchangeRateService';

export interface CurrencyRate {
  moneda: string;
  nombre: string;
  valor: number;
  promedio: number;
  fechaActualizacion: string;
}

export interface HistoryRate {
  fecha: string;
  valor: number;
  promedio: number;
}

const BASE_URL = 'https://ve.dolarapi.com/v1';

export const parseLocalDate = (dateStr: string) => {
  try {
    const cleanStr = dateStr.substring(0, 10);
    const [year, month, day] = cleanStr.split('-').map(Number);
    return new Date(year, month - 1, day);
  } catch (e) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return today;
  }
};

export const toLocalDateString = (d: Date): string => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const findRateForDate = (targetDate: Date, history: HistoryRate[]): HistoryRate | null => {
  const targetTime = targetDate.getTime();
  
  // 1. Try to find exact match
  const targetStr = toLocalDateString(targetDate);
  const exact = history.find(item => item.fecha.startsWith(targetStr));
  if (exact) return exact;

  // 2. If no exact match, find the closest preceding date
  let closestPreceding: HistoryRate | null = null;
  let minDiff = Infinity;
  
  for (const item of history) {
    const itemDate = parseLocalDate(item.fecha);
    const itemTime = itemDate.getTime();
    
    if (itemTime <= targetTime) {
      const diff = targetTime - itemTime;
      if (diff < minDiff) {
        minDiff = diff;
        closestPreceding = item;
      }
    }
  }
  
  return closestPreceding;
};

export const getEffectiveRate = (currentRate: CurrencyRate | null, history: HistoryRate[]) => {
  if (!currentRate) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const currentDateObj = parseLocalDate(currentRate.fechaActualizacion);

  if (currentDateObj.getTime() > today.getTime()) {
    return currentRate;
  }

  const futureHistoryRate = history.find(item => {
    const itemDate = parseLocalDate(item.fecha);
    return itemDate.getTime() > today.getTime();
  });

  if (futureHistoryRate) {
    return {
      ...currentRate,
      valor: futureHistoryRate.valor,
      promedio: futureHistoryRate.promedio,
      fechaActualizacion: `${futureHistoryRate.fecha}T00:00:00-04:00`
    };
  }

  return currentRate;
};

// Caché en memoria para evitar consultas redundantes en la misma sesión
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutos

interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

const memoryCache: {
  usdRate?: CacheEntry<CurrencyRate>;
  eurRate?: CacheEntry<CurrencyRate>;
  usdHistory?: CacheEntry<HistoryRate[]>;
  eurHistory?: CacheEntry<HistoryRate[]>;
} = {};

const mapDbRateToCurrencyRate = (dbRate: {
  rate: number;
  effective_date?: string | null;
  rate_date: string;
}, currency: 'USD' | 'EUR'): CurrencyRate => ({
  moneda: currency,
  nombre: 'Oficial',
  valor: Number(dbRate.rate),
  promedio: Number(dbRate.rate),
  fechaActualizacion: dbRate.effective_date || dbRate.rate_date,
});

const fetchRateFromExternalApi = async (currency: 'USD' | 'EUR'): Promise<CurrencyRate> => {
  const endpoint = currency === 'EUR' ? 'euros/oficial' : 'dolares/oficial';
  const response = await fetch(`${BASE_URL}/${endpoint}`);
  if (!response.ok) {
    throw new Error(`No se pudo obtener la tasa ${currency} desde la API`);
  }
  const data: CurrencyRate = await response.json();
  const rateVal = data?.promedio || data?.valor;
  if (!rateVal || rateVal <= 0) {
    throw new Error(`Tasa ${currency} inválida recibida de la API`);
  }
  return data;
};

const fetchHistoryFromExternalApi = async (currency: 'USD' | 'EUR'): Promise<HistoryRate[]> => {
  const endpoint = currency === 'EUR' ? 'historicos/euros/oficial' : 'historicos/dolares/oficial';
  const response = await fetch(`${BASE_URL}/${endpoint}`);
  if (!response.ok) {
    throw new Error(`No se pudo obtener el histórico ${currency} desde la API`);
  }
  const data: HistoryRate[] = await response.json();
  return Array.isArray(data) ? data.reverse() : [];
};

const getRateForCurrency = async (currency: 'USD' | 'EUR'): Promise<CurrencyRate> => {
  const now = Date.now();
  const cacheKey = currency === 'EUR' ? 'eurRate' : 'usdRate';
  const cached = memoryCache[cacheKey];

  if (cached && (now - cached.timestamp < CACHE_TTL_MS)) {
    return cached.data;
  }

  const todayStr = toLocalDateString(new Date());

  // 1. Consultar primero la tabla exchange_rates para la fecha de hoy
  const todayDbRate = await exchangeRateService.getRateByDate(todayStr, currency);
  if (todayDbRate) {
    const rateObj = mapDbRateToCurrencyRate(todayDbRate, currency);
    memoryCache[cacheKey] = { data: rateObj, timestamp: now };
    return rateObj;
  }

  // 2. Si la tasa de hoy no está en la tabla, intentar sincronizar en el servidor (Edge Function)
  const synced = await exchangeRateService.triggerServerSync();
  if (synced) {
    const syncedTodayRate = await exchangeRateService.getRateByDate(todayStr, currency);
    if (syncedTodayRate) {
      const rateObj = mapDbRateToCurrencyRate(syncedTodayRate, currency);
      memoryCache[cacheKey] = { data: rateObj, timestamp: now };
      return rateObj;
    }

    // En fines de semana o feriados, el servidor guarda la última tasa hábil publicada
    const syncedLatestRate = await exchangeRateService.getLatestRate(currency);
    if (syncedLatestRate) {
      const rateObj = mapDbRateToCurrencyRate(syncedLatestRate, currency);
      memoryCache[cacheKey] = { data: rateObj, timestamp: now };
      return rateObj;
    }
  }

  // 3. Consultar directamente a la API externa si la Edge Function no la obtuvo
  try {
    const apiData = await fetchRateFromExternalApi(currency);
    const rateDate = apiData.fechaActualizacion ? apiData.fechaActualizacion.substring(0, 10) : todayStr;
    const rateVal = apiData.promedio || apiData.valor;

    // Intentar guardar en BD en segundo plano si el usuario está autenticado
    exchangeRateService.upsertRate({
      rate_date: rateDate,
      currency,
      rate: rateVal,
      source: 'BCV',
      effective_date: apiData.fechaActualizacion
    }).catch(() => {});

    memoryCache[cacheKey] = { data: apiData, timestamp: now };
    return apiData;
  } catch (apiError) {
    console.error(`[currencyService] No se encontró tasa ${currency} en tabla ni en API:`, apiError);
    throw new Error(`No se encontró la tasa ${currency} del día en el servidor ni en la API.`);
  }
};

const getHistoryForCurrency = async (currency: 'USD' | 'EUR', limit = 365): Promise<HistoryRate[]> => {
  const now = Date.now();
  const cacheKey = currency === 'EUR' ? 'eurHistory' : 'usdHistory';
  const cached = memoryCache[cacheKey];

  if (cached && (now - cached.timestamp < CACHE_TTL_MS)) {
    return cached.data.slice(0, limit);
  }

  // 1. Consultar histórico centralizado en Supabase
  const dbHistory = await exchangeRateService.getHistory(currency, limit);
  if (dbHistory.length > 0) {
    const historyList: HistoryRate[] = dbHistory.map(item => ({
      fecha: item.effective_date || item.rate_date,
      valor: Number(item.rate),
      promedio: Number(item.rate)
    }));
    memoryCache[cacheKey] = { data: historyList, timestamp: now };
    return historyList;
  }

  // 2. Si la base de datos está vacía, sincronizar desde el servidor
  const synced = await exchangeRateService.triggerServerSync();
  if (synced) {
    const syncedHistory = await exchangeRateService.getHistory(currency, limit);
    if (syncedHistory.length > 0) {
      const historyList: HistoryRate[] = syncedHistory.map(item => ({
        fecha: item.effective_date || item.rate_date,
        valor: Number(item.rate),
        promedio: Number(item.rate)
      }));
      memoryCache[cacheKey] = { data: historyList, timestamp: now };
      return historyList;
    }
  }

  // 3. Fallback directo a la API externa
  try {
    const apiHistory = await fetchHistoryFromExternalApi(currency);
    memoryCache[cacheKey] = { data: apiHistory, timestamp: now };
    return apiHistory.slice(0, limit);
  } catch (apiError) {
    console.error(`[currencyService] History API fetch failed for ${currency}:`, apiError);
    return [];
  }
};

export const currencyService = {
  /**
   * Obtiene la tasa oficial USD (BCV): primero tabla exchange_rates, luego API.
   */
  getUsdRate: () => getRateForCurrency('USD'),

  /**
   * Obtiene la tasa oficial EUR (BCV): primero tabla exchange_rates, luego API.
   */
  getEurRate: () => getRateForCurrency('EUR'),

  /**
   * Obtiene el histórico de tasas USD almacenadas en Supabase (hasta 365 días por defecto).
   */
  getUsdHistory: (limit = 365) => getHistoryForCurrency('USD', limit),

  /**
   * Obtiene el histórico de tasas EUR almacenadas en Supabase (hasta 365 días por defecto).
   */
  getEurHistory: (limit = 365) => getHistoryForCurrency('EUR', limit),

  /**
   * Consulta directamente la API externa de histórico cuando la fecha no está en la tabla.
   */
  async fetchHistoryFromApi(currency: 'USD' | 'EUR'): Promise<HistoryRate[]> {
    try {
      const apiHistory = await fetchHistoryFromExternalApi(currency);
      const cacheKey = currency === 'EUR' ? 'eurHistory' : 'usdHistory';
      if (apiHistory.length > 0) {
        memoryCache[cacheKey] = { data: apiHistory, timestamp: Date.now() };
      }
      return apiHistory;
    } catch (error) {
      console.error(`[currencyService] Error fetching ${currency} history from API:`, error);
      return [];
    }
  },

  /**
   * Limpia la memoria caché local forzando una nueva lectura en la siguiente consulta.
   */
  clearCache() {
    delete memoryCache.usdRate;
    delete memoryCache.eurRate;
    delete memoryCache.usdHistory;
    delete memoryCache.eurHistory;
  }
};

