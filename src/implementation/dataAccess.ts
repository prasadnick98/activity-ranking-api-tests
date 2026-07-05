import locations from '../dataRepository/locations.json';
import errors from '../dataRepository/errors.json';

export type LocationKey = keyof typeof locations;
export type ErrorKey = keyof typeof errors;

export interface LocationData {
  name: string;
  expectedName?: string;
  locationId?: number;
  minResults?: number;
}

export interface ErrorData {
  name?: string;
  locationId?: number | string;
  status: number;
}

export function getLocationData(key: string): LocationData {
  // key matches the string in the feature file, e.g. "manchester"
  const data = locations[key as LocationKey];
  if (!data) {
    throw new Error(`Unknown location test data key: "${key}"`);
  }
  return data;
}

export function getErrorData(key: string): ErrorData {
  const data = errors[key as ErrorKey];
  if (!data) {
    throw new Error(`Unknown error test data key: "${key}"`);
  }
  return data;
}
