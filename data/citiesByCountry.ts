// Cities (population >= 15,000, or national capitals, from GeoNames'
// cities15000 dataset) for every country in COUNTRY_CODES, keyed by iso2.
// Generated from https://download.geonames.org/export/dump/cities15000.zip
// (CC BY 4.0, https://www.geonames.org), sorted by population (largest
// first) so the most relevant cities surface first in the CitySelect
// dropdown before the user even searches.
//
// Each country's list lives in its own ./cities/<ISO2>.json file and is
// code-split by Vite (import.meta.glob), so picking a country only downloads
// that one country's cities instead of bundling all ~240 countries' worth of
// data into the initial page load.
const cityModules = import.meta.glob<string[]>('./cities/*.json', { import: 'default' });

export async function loadCitiesForCountry(iso2: string): Promise<string[]> {
  const loader = cityModules[`./cities/${iso2}.json`];
  if (!loader) return [];
  return loader();
}

export const OTHER_CITY_VALUE = '__other__';
