export const config = {
  baseUrl: process.env.API_BASE_URL ?? 'http://localhost:3000',
};

export const endpoints = {
  search: '/v1/locations/search',
  rank: '/v1/activities/rank',
};

export const activities = [
  'Skiing',
  'Surfing',
  'Outdoor Sightseeing',
  'Indoor Sightseeing',
] as const;

export const locationResultFields = ['id', 'name', 'country', 'latitude', 'longitude'] as const;

export const weatherKeywords = [
  // used to check reasoning actually mentions weather, not just generic text
  'temperature',
  'temp',
  'rain',
  'snow',
  'wind',
  'clear',
  'storm',
  'cloud',
  '°c',
  '°f',
  'precipitation',
  'warm',
  'cold',
  'mild',
];
