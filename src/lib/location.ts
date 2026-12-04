interface Coordinates {
  latitude: number
  longitude: number
}

const DISTRICT_COORDINATES: Record<string, Coordinates> = {
  dhaka: { latitude: 23.8103, longitude: 90.4125 },
  gazipur: { latitude: 23.9999, longitude: 90.4203 },
  narayanganj: { latitude: 23.6238, longitude: 90.5 },
  tangail: { latitude: 24.2513, longitude: 89.9167 },
  chattogram: { latitude: 22.3569, longitude: 91.7832 },
  "cox's bazar": { latitude: 21.4272, longitude: 92.0058 },
  'cox’s bazar': { latitude: 21.4272, longitude: 92.0058 },
  cumilla: { latitude: 23.4607, longitude: 91.1809 },
  khulna: { latitude: 22.8456, longitude: 89.5403 },
  jessore: { latitude: 23.1664, longitude: 89.2081 },
  rajshahi: { latitude: 24.3745, longitude: 88.6042 },
  bogura: { latitude: 24.8465, longitude: 89.3773 },
  sylhet: { latitude: 24.8949, longitude: 91.8687 },
  moulvibazar: { latitude: 24.4829, longitude: 91.7774 },
  barishal: { latitude: 22.701, longitude: 90.3535 },
  patuakhali: { latitude: 22.3596, longitude: 90.3299 },
  rangpur: { latitude: 25.7439, longitude: 89.2752 },
  dinajpur: { latitude: 25.6217, longitude: 88.6354 },
  mymensingh: { latitude: 24.7471, longitude: 90.4203 },
  netrokona: { latitude: 24.8103, longitude: 90.7279 },
}

const AREA_COORDINATES: Record<string, Coordinates> = {
  gulshan: { latitude: 23.7936, longitude: 90.4143 },
  banani: { latitude: 23.7934, longitude: 90.4043 },
  baridhara: { latitude: 23.8069, longitude: 90.4212 },
  uttara: { latitude: 23.8759, longitude: 90.3795 },
  dhanmondi: { latitude: 23.7461, longitude: 90.3742 },
  mirpur: { latitude: 23.8069, longitude: 90.3687 },
  mohammadpur: { latitude: 23.7573, longitude: 90.3587 },
  bashundhara: { latitude: 23.8223, longitude: 90.4264 },
  motijheel: { latitude: 23.7339, longitude: 90.4177 },
  khilgaon: { latitude: 23.7517, longitude: 90.4263 },
  badda: { latitude: 23.7806, longitude: 90.4265 },
  rampura: { latitude: 23.7628, longitude: 90.4201 },
  shantinagar: { latitude: 23.7381, longitude: 90.4159 },
  tejgaon: { latitude: 23.7639, longitude: 90.3945 },
  agrabad: { latitude: 22.3263, longitude: 91.7986 },
  panchlaish: { latitude: 22.3595, longitude: 91.8347 },
}

function normalize(value: string) {
  return value.trim().toLowerCase()
}

function jitter(seed: string) {
  let hash = 0
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) % 1000
  }
  return ((hash % 200) - 100) / 10_000
}

/**
 * Approximate coordinates for a property based on its area, district and city.
 * The small deterministic offset keeps markers for different listings apart.
 */
export function getApproximateCoordinates({
  division,
  district,
  city,
  area,
}: {
  division: string
  district: string
  city: string
  area: string
}): Coordinates {
  const areaMatch = AREA_COORDINATES[normalize(area)]
  const districtMatch =
    DISTRICT_COORDINATES[normalize(district)] ??
    DISTRICT_COORDINATES[normalize(city)] ??
    DISTRICT_COORDINATES[normalize(division)]

  const base = areaMatch ?? districtMatch ?? { latitude: 23.8103, longitude: 90.4125 }
  const offset = jitter(`${area}|${city}|${district}`)

  return {
    latitude: Number((base.latitude + offset).toFixed(4)),
    longitude: Number((base.longitude + offset).toFixed(4)),
  }
}
