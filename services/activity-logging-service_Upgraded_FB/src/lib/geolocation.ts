/**
 * IP Geolocation Service
 *
 * Provides IP address to geographic location lookup with caching and rate limiting.
 * Supports both free (ip-api.com) and premium (MaxMind GeoIP2) providers.
 */

export interface LocationData {
  city: string | null;
  country: string | null;
  countryCode: string | null;
}

// In-memory cache for IP lookups (consider using Redis in production)
const locationCache = new Map<string, { data: LocationData; timestamp: number }>();
const CACHE_TTL = 24 * 60 * 60 * 1000; // 24 hours in milliseconds
const CACHE_MAX_SIZE = 10000; // Maximum number of cached entries

// Rate limiting
let lastRequestTime = 0;
const MIN_REQUEST_INTERVAL = 1000; // 1 second between requests

/**
 * Clean old entries from cache to prevent memory bloat
 */
function cleanCache(): void {
  const now = Date.now();
  const entries = Array.from(locationCache.entries());

  // Remove expired entries
  for (const [ip, cached] of entries) {
    if (now - cached.timestamp > CACHE_TTL) {
      locationCache.delete(ip);
    }
  }

  // If still over max size, remove oldest entries
  if (locationCache.size > CACHE_MAX_SIZE) {
    const sortedEntries = entries.sort((a, b) => a[1].timestamp - b[1].timestamp);
    const toRemove = sortedEntries.slice(0, locationCache.size - CACHE_MAX_SIZE);
    for (const [ip] of toRemove) {
      locationCache.delete(ip);
    }
  }
}

/**
 * Check if an IP address is private/local
 *
 * @param ipAddress - IP address to check
 * @returns True if the IP is private/local
 */
function isPrivateIP(ipAddress: string): boolean {
  if (!ipAddress || ipAddress === 'unknown') return true;

  // IPv4 private ranges
  if (
    ipAddress === '127.0.0.1' ||
    ipAddress === '::1' ||
    ipAddress.startsWith('192.168.') ||
    ipAddress.startsWith('10.') ||
    ipAddress.startsWith('172.')
  ) {
    return true;
  }

  // Check for IPv6 local addresses
  if (ipAddress.startsWith('fe80:') || ipAddress.startsWith('::1')) {
    return true;
  }

  return false;
}

/**
 * Lookup IP address location using ip-api.com (free, no API key required)
 * Rate limit: 45 requests per minute for free tier
 *
 * @param ipAddress - IP address to lookup
 * @returns Location data or null if lookup fails
 */
export async function lookupIPLocation(ipAddress: string): Promise<LocationData | null> {
  // Skip lookup for invalid or private IPs
  if (isPrivateIP(ipAddress)) {
    return null;
  }

  // Check cache first
  const cached = locationCache.get(ipAddress);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data;
  }

  try {
    // Rate limiting: ensure minimum interval between requests
    const now = Date.now();
    const timeSinceLastRequest = now - lastRequestTime;
    if (timeSinceLastRequest < MIN_REQUEST_INTERVAL) {
      await new Promise((resolve) =>
        setTimeout(resolve, MIN_REQUEST_INTERVAL - timeSinceLastRequest)
      );
    }
    lastRequestTime = Date.now();

    // Use ip-api.com free API (no key required, 45 req/min limit)
    const response = await fetch(
      `http://ip-api.com/json/${ipAddress}?fields=status,message,country,countryCode,city`,
      {
        signal: AbortSignal.timeout(5000), // 5 second timeout
      }
    );

    if (!response.ok) {
      console.warn(`[Geolocation] API returned non-OK status: ${response.status}`);
      return null;
    }

    const data = await response.json();

    if (data.status === 'fail') {
      console.debug(`[Geolocation] Failed for ${ipAddress}: ${data.message}`);
      return null;
    }

    const locationData: LocationData = {
      city: data.city || null,
      country: data.country || null,
      countryCode: data.countryCode || null,
    };

    // Cache the result
    locationCache.set(ipAddress, {
      data: locationData,
      timestamp: Date.now(),
    });

    // Periodically clean cache (1% chance on each lookup)
    if (Math.random() < 0.01) {
      cleanCache();
    }

    return locationData;
  } catch (error) {
    // Log but don't throw - geolocation is a non-critical feature
    console.debug(`[Geolocation] Failed to lookup IP location for ${ipAddress}:`, error);
    return null;
  }
}

/**
 * Lookup IP location using MaxMind GeoIP2 API (premium, requires API key)
 *
 * @param ipAddress - IP address to lookup
 * @param apiKey - MaxMind API key
 * @returns Location data or null if lookup fails
 */
export async function lookupIPLocationMaxMind(
  ipAddress: string,
  apiKey: string
): Promise<LocationData | null> {
  if (isPrivateIP(ipAddress) || !apiKey) {
    return null;
  }

  // Check cache first
  const cached = locationCache.get(ipAddress);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data;
  }

  try {
    const response = await fetch(`https://geoip.maxmind.com/geoip/v2.1/city/${ipAddress}`, {
      headers: {
        Authorization: `Basic ${Buffer.from(`${apiKey}:`).toString('base64')}`,
      },
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) {
      console.warn(`[Geolocation] MaxMind API returned status: ${response.status}`);
      return null;
    }

    const data = await response.json();

    const locationData: LocationData = {
      city: data.city?.names?.en || null,
      country: data.country?.names?.en || null,
      countryCode: data.country?.iso_code || null,
    };

    // Cache the result
    locationCache.set(ipAddress, {
      data: locationData,
      timestamp: Date.now(),
    });

    return locationData;
  } catch (error) {
    console.debug(`[Geolocation] MaxMind lookup failed for ${ipAddress}:`, error);
    return null;
  }
}

/**
 * Format location data for display
 *
 * @param location - Location data
 * @returns Formatted string like "London, UK" or null
 */
export function formatLocation(location: LocationData | null): string | null {
  if (!location) {
    return null;
  }

  const parts: string[] = [];
  if (location.city) {
    parts.push(location.city);
  }
  if (location.countryCode) {
    parts.push(location.countryCode);
  } else if (location.country) {
    parts.push(location.country);
  }

  return parts.length > 0 ? parts.join(', ') : null;
}

/**
 * Get cache statistics
 *
 * @returns Cache statistics
 */
export function getCacheStats(): {
  size: number;
  maxSize: number;
  hitRate: number;
} {
  return {
    size: locationCache.size,
    maxSize: CACHE_MAX_SIZE,
    hitRate: 0, // Would need to track hits/misses for accurate calculation
  };
}

/**
 * Clear the location cache
 */
export function clearCache(): void {
  locationCache.clear();
}
