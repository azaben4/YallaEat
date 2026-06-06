import { restaurants as fallbackRestaurants } from '../src/data/restaurants.js';

const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';
const OVERPASS_URL = 'https://overpass-api.de/api/interpreter';
const DEFAULT_SEARCH_RADIUS_METERS = 7000;
const MAX_SEARCH_RADIUS_METERS = 15000;
const MAX_RESULTS = 60;

export async function searchRestaurants(filters = {}) {
  try {
    const hasUserCoordinates = hasCoordinates(filters.latitude, filters.longitude);
    const coordinates = hasUserCoordinates
      ? {
          lat: Number(filters.latitude),
          lon: Number(filters.longitude),
          radius: getSearchRadius(filters.radius),
          area: filters.area || 'Current location',
        }
      : await findAreaCoordinates(filters);

    const places = await findNearbyFoodPlaces(coordinates);
    const matchingPlaces = rankPlacesByCuisine(places, filters.cuisine);

    if (matchingPlaces.length === 0) {
      return getFallbackResults(filters);
    }

    return matchingPlaces
      .slice(0, MAX_RESULTS)
      .map((place) => toOpenStreetMapResult(place, coordinates.area));
  } catch (error) {
    console.error('OpenStreetMap search failed:', error);
    return getFallbackResults(filters);
  }
}

export default async function handler(request, response) {
  const requestUrl = new URL(request.url, 'http://localhost');
  const filters = Object.fromEntries(requestUrl.searchParams);
  const restaurants = await searchRestaurants(filters);

  response.statusCode = 200;
  response.setHeader('Content-Type', 'application/json');
  response.end(JSON.stringify({ restaurants }));
}

async function findAreaCoordinates(filters) {
  const city = filters.city || 'Riyadh';
  const area = filters.area || city;
  const query = `${area}, ${city}, Saudi Arabia`;
  const requestUrl = new URL(NOMINATIM_URL);

  requestUrl.searchParams.set('q', query);
  requestUrl.searchParams.set('format', 'json');
  requestUrl.searchParams.set('limit', '1');
  requestUrl.searchParams.set('countrycodes', 'sa');
  requestUrl.searchParams.set('viewbox', '46.3,25.1,47.1,24.3');
  requestUrl.searchParams.set('bounded', '1');

  const response = await fetch(requestUrl, {
    headers: {
      'User-Agent': 'YallaEat/0.1 local development restaurant search',
    },
  });

  if (!response.ok) {
    throw new Error(`Nominatim failed with status ${response.status}`);
  }

  const data = await response.json();
  const firstResult = data[0];

  if (!firstResult) {
    throw new Error(`No coordinates found for ${query}`);
  }

  return {
    lat: Number(firstResult.lat),
    lon: Number(firstResult.lon),
    radius: getSearchRadius(filters.radius),
    area,
  };
}

async function findNearbyFoodPlaces({ lat, lon, radius }) {
  const query = `
    [out:json][timeout:25];
    (
      node["amenity"="restaurant"](around:${radius},${lat},${lon});
      node["amenity"="cafe"](around:${radius},${lat},${lon});
      node["amenity"="fast_food"](around:${radius},${lat},${lon});
      node["amenity"="food_court"](around:${radius},${lat},${lon});
      node["amenity"="ice_cream"](around:${radius},${lat},${lon});
      node["shop"="bakery"](around:${radius},${lat},${lon});
      way["amenity"="restaurant"](around:${radius},${lat},${lon});
      way["amenity"="cafe"](around:${radius},${lat},${lon});
      way["amenity"="fast_food"](around:${radius},${lat},${lon});
      way["amenity"="food_court"](around:${radius},${lat},${lon});
      way["amenity"="ice_cream"](around:${radius},${lat},${lon});
      way["shop"="bakery"](around:${radius},${lat},${lon});
      relation["amenity"="restaurant"](around:${radius},${lat},${lon});
      relation["amenity"="cafe"](around:${radius},${lat},${lon});
      relation["amenity"="fast_food"](around:${radius},${lat},${lon});
      relation["amenity"="food_court"](around:${radius},${lat},${lon});
      relation["amenity"="ice_cream"](around:${radius},${lat},${lon});
      relation["shop"="bakery"](around:${radius},${lat},${lon});
    );
    out center;
  `;

  const response = await fetch(OVERPASS_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
      'User-Agent': 'YallaEat/0.1 local development restaurant search',
    },
    body: new URLSearchParams({ data: query }).toString(),
  });

  if (!response.ok) {
    throw new Error(`Overpass failed with status ${response.status}`);
  }

  const data = await response.json();
  return removeDuplicatePlaces(data.elements.filter((place) => place.tags?.name));
}

function rankPlacesByCuisine(places, selectedCuisine) {
  return places
    .map((place, index) => ({
      place,
      index,
      score: cuisineScore(place, selectedCuisine),
    }))
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map((rankedPlace) => rankedPlace.place);
}

function toOpenStreetMapResult(place, selectedArea) {
  const tags = place.tags;
  const lat = place.lat ?? place.center?.lat;
  const lon = place.lon ?? place.center?.lon;
  const cuisine = toTitleCase(tags.cuisine || tags.amenity || tags.shop || 'Food');
  const name = tags['name:en'] || tags.name;

  return {
    id: `osm-${place.type}-${place.id}`,
    name,
    address: formatAddress(tags, selectedArea),
    rating: null,
    priceLevel: 'unknown',
    googleMapsUrl: buildGoogleMapsUrl(name, selectedArea, lat, lon),
    description: `Nearby food place in ${selectedArea || 'Riyadh'}.`,
    cuisine,
    area: selectedArea || 'Riyadh',
  };
}

function cuisineScore(place, selectedCuisine) {
  if (!selectedCuisine) {
    return 1;
  }

  const amenity = place.tags?.amenity;
  const cuisine = place.tags?.cuisine;
  const shop = place.tags?.shop;

  if (cuisineMatches(cuisine || '', amenity || shop || '', selectedCuisine)) {
    return 3;
  }

  if (!cuisine) {
    return 2;
  }

  return 1;
}

function cuisineMatches(cuisine, amenity, selectedCuisine) {
  const selected = normalizeText(selectedCuisine);
  const osmCuisine = normalizeText(cuisine);
  const osmAmenity = normalizeText(amenity || '');

  if (selected === 'cafe') {
    return osmAmenity === 'cafe' || osmCuisine.includes('coffee');
  }

  if (selected === 'burger') {
    return osmCuisine.includes('burger') || osmCuisine.includes('hamburger');
  }

  return osmCuisine.includes(selected);
}

function removeDuplicatePlaces(places) {
  const uniquePlaces = [];

  places.forEach((place) => {
    const isDuplicate = uniquePlaces.some((existingPlace) => {
      return (
        normalizeText(existingPlace.tags.name) === normalizeText(place.tags.name) &&
        distanceBetweenPlaces(existingPlace, place) < 60
      );
    });

    if (!isDuplicate) {
      uniquePlaces.push(place);
    }
  });

  return uniquePlaces;
}

function distanceBetweenPlaces(firstPlace, secondPlace) {
  const first = getPlaceCoordinates(firstPlace);
  const second = getPlaceCoordinates(secondPlace);

  if (!first || !second) {
    return Number.POSITIVE_INFINITY;
  }

  const latDistance = (first.lat - second.lat) * 111_000;
  const lonDistance =
    (first.lon - second.lon) * 111_000 * Math.cos(((first.lat + second.lat) / 2) * (Math.PI / 180));

  return Math.sqrt(latDistance ** 2 + lonDistance ** 2);
}

function getPlaceCoordinates(place) {
  const lat = place.lat ?? place.center?.lat;
  const lon = place.lon ?? place.center?.lon;

  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return null;
  }

  return { lat, lon };
}

function formatAddress(tags, selectedArea) {
  const addressParts = [
    tags['addr:street'],
    tags['addr:housenumber'],
    tags['addr:district'] || selectedArea,
    tags['addr:city'] || 'Riyadh',
  ].filter(Boolean);

  return addressParts.length > 0 ? addressParts.join(', ') : `${selectedArea || 'Riyadh'}, Riyadh`;
}

function buildGoogleMapsUrl(placeName, area, lat, lon) {
  const hasCoordinates = Number.isFinite(lat) && Number.isFinite(lon);
  const query = hasCoordinates ? `${lat},${lon}` : `${placeName} ${area || 'Riyadh'} Riyadh`;

  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

function hasCoordinates(latitude, longitude) {
  return Number.isFinite(Number(latitude)) && Number.isFinite(Number(longitude));
}

function getSearchRadius(radius) {
  const requestedRadius = Number(radius);

  if (!Number.isFinite(requestedRadius)) {
    return DEFAULT_SEARCH_RADIUS_METERS;
  }

  return Math.min(Math.max(requestedRadius, DEFAULT_SEARCH_RADIUS_METERS), MAX_SEARCH_RADIUS_METERS);
}

function getFallbackResults(filters) {
  return fallbackRestaurants
    .filter((restaurant) => {
      return (
        (!filters.city || restaurant.city === filters.city) &&
        (!filters.area || restaurant.area === filters.area) &&
        (!filters.cuisine || restaurant.cuisine === filters.cuisine) &&
        (!filters.budget || restaurant.budget === filters.budget)
      );
    })
    .map(toFallbackResult);
}

function toFallbackResult(restaurant) {
  return {
    id: `fallback-${restaurant.id}`,
    name: restaurant.name,
    address: restaurant.address,
    rating: restaurant.rating,
    priceLevel: budgetToPriceLevel(restaurant.budget),
    googleMapsUrl: restaurant.googleMapsUrl,
    description: restaurant.description,
    cuisine: restaurant.cuisine,
    area: restaurant.area,
  };
}

function budgetToPriceLevel(budget) {
  if (budget === 'low') return 1;
  if (budget === 'medium') return 2;
  return 3;
}

function normalizeText(value) {
  return value.toLowerCase().replaceAll('_', ' ');
}

function toTitleCase(value) {
  return value
    .split(/[_;,\s]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}
