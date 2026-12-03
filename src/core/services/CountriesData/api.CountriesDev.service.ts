import { CountriesData } from '@/core/domain/models/CountriesData';
import { Country } from '@/core/domain/models/Country';
import { CountriesDataService } from '@/core/domain/services/CountriesData.service';
import { getParsedStringName } from '@/core/utils';
import { getCountryQuestionTypes } from '@/core/utils/countryUtils';

interface ApiContriesDevItem {
  cioc: string;
  flag: string;
  name: string;
  flags: {
    png: string;
    svg: string;
  };
  latlng: [number, number];
  region: string;
  borders: string[];
  capital: string;
  demonym: string;
  languages: Array<{
    name: string;
    iso639_1: string;
    iso639_2: string;
    nativeName: string;
  }>;
  subregion: string;
  timezones: string[];
  alpha2Code: string;
  alpha3Code: string;
  currencies: Array<{
    code: string;
    name: string;
    symbol: string;
  }>;
  nativeName: string;
  population: number;
  independent: boolean;
  numericCode: string;
  altSpellings: string[];
  callingCodes: string[];
  translations: Record<string, string>;
  populationDensity: number;
}

export default class ApiCountriesDevService implements CountriesDataService {
  private async fetchInfo() {
    const countriesResponse = await fetch('https://countries.dev/countries');
    const countries: Array<ApiContriesDevItem> = await countriesResponse.json();

    const regionsResponse = await fetch('https://countries.dev/regions');
    const regions: Array<string> = await regionsResponse.json();

    return {
      countries,
      regions,
    };
  }

  public async getData(): Promise<CountriesData> {
    const info = await this.fetchInfo();

    const result: CountriesData = {
      countries: {},
      regions: {},
    };

    info.countries.forEach((item) => {
      const id = item.alpha3Code;
      const regionParsedName = getParsedStringName(item.region);
      const subRegionName = getParsedStringName(item.subregion);

      if (!regionParsedName || !subRegionName) return;

      // Is new country
      if (!Object.hasOwn(result.countries, id)) {
        result.countries[id] = this.getCountry(item);
      }

      // Is new region
      if (!Object.hasOwn(result.regions, regionParsedName)) {
        result.regions[regionParsedName] = this.getCountryRegion(item);
      } else {
        result.regions[regionParsedName].subRegions[subRegionName] = {
          id: getParsedStringName(item.subregion),
          name: item.subregion,
        };
      }
    });

    return result;
  }

  private getCountry(item: ApiContriesDevItem): Country {
    return {
      borders: item.borders || [],
      capital: item.capital,
      flag: item.flags.png,
      id: item.alpha3Code,
      name: item.name,
      region: item.region,
      subregion: item.subregion,
      population: item.population,
      questions: getCountryQuestionTypes(item),
    };
  }

  private getCountryRegion(item: ApiContriesDevItem) {
    return {
      id: getParsedStringName(item.region),
      name: item.region,
      subRegions: {
        [getParsedStringName(item.subregion)]: {
          id: getParsedStringName(item.subregion),
          name: item.subregion,
        },
      },
    };
  }
}
