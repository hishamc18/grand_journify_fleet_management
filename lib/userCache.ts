interface CachedCars {
  data: { _id: string; vehicleNumber: string; vehicleName: string }[];
  fetchedAt: number;
}
interface CachedSession { userId: string; name: string; }
interface HistoryPage {
  reports: unknown[];
  hasMore: boolean;
  fetchedAt: number;
}

const CARS_TTL    = 5 * 60 * 1000;
const HISTORY_TTL = 30 * 1000;

let carsCache:    CachedCars | null = null;
let sessionCache: CachedSession | null = null;
let lastCarId:    string | null = null;
const historyPageCache = new Map<number, HistoryPage>();

export const cache = {
  getCars: () => {
    if (!carsCache) return null;
    if (Date.now() - carsCache.fetchedAt > CARS_TTL) { carsCache = null; return null; }
    return carsCache.data;
  },
  setCars: (data: CachedCars['data']) => {
    carsCache = { data, fetchedAt: Date.now() };
  },

  // No users cache — always fresh so deleted users disappear immediately
  getUsers: () => null,
  setUsers: (_data: unknown) => {},

  getSession:   () => sessionCache,
  setSession:   (s: CachedSession | null) => { sessionCache = s; },
  clearSession: () => { sessionCache = null; },

  getLastCarId: () => lastCarId,
  setLastCarId: (id: string) => { lastCarId = id; },

  getHistoryPage: (page: number) => {
    const cached = historyPageCache.get(page);
    if (!cached) return null;
    if (Date.now() - cached.fetchedAt > HISTORY_TTL) {
      historyPageCache.delete(page);
      return null;
    }
    return cached;
  },
  setHistoryPage: (page: number, reports: unknown[], hasMore: boolean) => {
    historyPageCache.set(page, { reports, hasMore, fetchedAt: Date.now() });
  },
  invalidateHistory: () => { historyPageCache.clear(); },
};