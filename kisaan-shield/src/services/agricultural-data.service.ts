import { fetchLiveWeather } from './weather.service';
import { fetchLiveMandiPrices } from './mandi-data.service';
import { fetchGovernmentServicesDirectory } from './government-data.service';
import { searchAuthoritativeAgriculture } from './agricultural-search.service';

export interface DataProviderMeta {
  id: string;
  name: string;
  category: 'weather' | 'mandi' | 'government' | 'search';
  officialUrl: string;
  requiresServerKey: boolean;
}

export const AGRICULTURAL_SOURCE_REGISTRY: DataProviderMeta[] = [
  {
    id: 'open-meteo',
    name: 'Open-Meteo Meteorological API',
    category: 'weather',
    officialUrl: 'https://open-meteo.com/',
    requiresServerKey: false,
  },
  {
    id: 'agmarknet-datagov',
    name: 'AGMARKNET / data.gov.in Daily Mandi Prices',
    category: 'mandi',
    officialUrl: 'https://agmarknet.gov.in/',
    requiresServerKey: true,
  },
  {
    id: 'gov-directory',
    name: 'Verified Indian Government Agricultural Portals',
    category: 'government',
    officialUrl: 'https://agricoop.nic.in/',
    requiresServerKey: false,
  },
  {
    id: 'agri-search',
    name: 'Authoritative Domain Search (ICAR / KVK / Govt)',
    category: 'search',
    officialUrl: 'https://icar.org.in/',
    requiresServerKey: true,
  },
];

export const agriculturalDataService = {
  registry: AGRICULTURAL_SOURCE_REGISTRY,
  getWeather: fetchLiveWeather,
  getMandiPrices: fetchLiveMandiPrices,
  getGovServices: fetchGovernmentServicesDirectory,
  search: searchAuthoritativeAgriculture,
};
