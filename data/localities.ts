import type { Locality } from "@/lib/types";
import { slugify } from "@/lib/utils";

type Row = [
  name: string,
  zone: Locality["zone"],
  lat: number,
  lng: number,
  rent2bhk: number,
  priceSqft: number,
  metro: string | null,
  line: string | null,
  metroKm: number,
  flood: Locality["flood_risk"],
  water: number,
  power: number,
  aqi: number,
  blurb: string,
];

const IMG = [
  "1545324418-cc1a3fa10c00",
  "1574362848149-11496d93a7c7",
  "1486406146926-c627a92ad1ab",
  "1600596542815-ffad4c1539a9",
  "1512917774080-9991f1c4c750",
  "1564013799919-ab600027ffc6",
  "1570129477492-45c003edd2be",
  "1580587771525-78b9dba3b914",
  "1600585154340-be6161a56a0c",
  "1613490493576-7fde63acd811",
];

const ROWS: Row[] = [
  // Central
  ["MG Road", "Central", 12.9756, 77.605, 52000, 21000, "MG Road", "Purple", 0.2, "low", 8, 9, 78, "The original CBD: boulevards, Church Street cafés and the Purple Line at your door."],
  ["Shivajinagar", "Central", 12.9857, 77.6057, 32000, 14500, "Cubbon Park", "Purple", 1.1, "medium", 7, 8, 92, "Dense, central and bustling — Russell Market, Commercial Street and quick hops everywhere."],
  ["Richmond Town", "Central", 12.96, 77.601, 48000, 19500, "MG Road", "Purple", 1.4, "low", 8, 9, 74, "Leafy colonial-era lanes, quiet bungalows and walkable access to the CBD."],
  ["Ulsoor", "Central", 12.981, 77.62, 42000, 17500, "Trinity", "Purple", 0.7, "low", 8, 9, 76, "Lakeside living with old-Bangalore charm, minutes from MG Road and Indiranagar."],
  ["Vasanth Nagar", "Central", 12.9918, 77.593, 55000, 22000, "Cubbon Park", "Purple", 1.6, "low", 9, 9, 70, "Premium, green and central — embassies, clubs and big old trees."],
  ["Frazer Town", "Central", 12.999, 77.615, 34000, 13500, "Shivajinagar", "Pink", 1.8, "medium", 7, 8, 88, "Food capital of East Bangalore — Mosque Road eats and heritage homes."],
  ["Cooke Town", "Central", 13.001, 77.623, 38000, 14800, "Shivajinagar", "Pink", 2.4, "low", 8, 8, 80, "Quiet, residential and well-kept, with old bungalows and broad roads."],
  ["Domlur", "Central", 12.961, 77.6387, 40000, 15500, "Indiranagar", "Purple", 1.9, "medium", 7, 8, 84, "Wedged between Indiranagar and Koramangala; great for EGL/Diamond District commuters."],
  ["Indiranagar", "Central", 12.9719, 77.6412, 55000, 19000, "Indiranagar", "Purple", 0.4, "low", 8, 9, 82, "100 Feet Road, 12th Main and the city's best restaurants on a metro line."],
  ["Wilson Garden", "Central", 12.948, 77.597, 30000, 13000, "Lalbagh", "Green", 1.6, "low", 7, 8, 86, "Compact and central, next to Lalbagh and the Hosur Road corridor."],
  // East
  ["Whitefield", "East", 12.9698, 77.75, 36000, 9800, "Whitefield (Kadugodi)", "Purple", 1.2, "medium", 5, 7, 96, "IT heartland with ITPL, malls and gated communities — now on the Purple Line."],
  ["ITPL", "East", 12.987, 77.737, 34000, 9600, "Hopefarm Channasandra", "Purple", 1.0, "medium", 5, 7, 98, "Walk-to-work living for ITPL and the EPIP zone tech parks."],
  ["Kadugodi", "East", 12.997, 77.76, 26000, 7400, "Whitefield (Kadugodi)", "Purple", 0.6, "medium", 4, 6, 99, "Value pocket at the Purple Line terminus with newer gated projects."],
  ["Hoodi", "East", 12.992, 77.716, 30000, 8600, "Hoodi", "Purple", 0.5, "high", 5, 7, 97, "Metro-connected and close to Whitefield parks; low-lying pockets flood in heavy rain."],
  ["Brookefield", "East", 12.9667, 77.7167, 33000, 9400, "Kundalahalli", "Purple", 1.3, "medium", 5, 7, 94, "Family-friendly with Brookefield Mall, good schools and ITPL access."],
  ["Kundalahalli", "East", 12.967, 77.716, 31000, 9000, "Kundalahalli", "Purple", 0.4, "medium", 5, 7, 95, "Right on the metro between Marathahalli and Whitefield."],
  ["Marathahalli", "East", 12.9592, 77.6974, 30000, 9200, "Kundalahalli", "Purple", 2.2, "high", 5, 7, 104, "ORR junction with endless PGs, food streets and tech-park access."],
  ["Mahadevapura", "East", 12.9915, 77.688, 29000, 8800, "Mahadevapura", "Purple", 0.6, "high", 5, 7, 100, "Phoenix Marketcity and Bagmane nearby; check flood history before you sign."],
  ["KR Puram", "East", 13.0076, 77.695, 24000, 7600, "KR Puram", "Purple", 0.5, "high", 5, 6, 106, "Rail + metro + ORR interchange; affordable with improving connectivity."],
  ["CV Raman Nagar", "East", 12.985, 77.663, 33000, 10500, "Baiyappanahalli", "Purple", 1.4, "medium", 6, 8, 90, "DRDO greenery and Bagmane Tech Park on your doorstep."],
  ["HAL Old Airport Road", "East", 12.958, 77.668, 38000, 12500, "Indiranagar", "Purple", 2.6, "medium", 7, 8, 92, "Embassy Golf Links corridor, Manipal hospital and quick ORR access."],
  ["Varthur", "East", 12.9406, 77.747, 24000, 6900, null, null, 4.8, "high", 4, 6, 101, "Lakeside value buys near Whitefield/Sarjapur; tanker dependence is common."],
  // ORR / South-East
  ["Bellandur", "ORR", 12.926, 77.6762, 38000, 10200, null, null, 3.5, "high", 5, 7, 108, "Ecospace and RMZ next door — ORR tech-park living, but plan for monsoon flooding."],
  ["Kadubeesanahalli", "ORR", 12.938, 77.696, 36000, 10000, null, null, 4.0, "high", 5, 7, 106, "Walk to Embassy Tech Village / Prestige Tech Park."],
  ["Sarjapur Road", "ORR", 12.91, 77.687, 34000, 8600, null, null, 6.5, "high", 4, 7, 99, "Big gated communities, international schools and Wipro's campus."],
  ["Sarjapur", "ORR", 12.86, 77.786, 22000, 5600, null, null, 14, "medium", 3, 6, 88, "Emerging plotted and villa developments; long-horizon buys."],
  ["Haralur", "ORR", 12.905, 77.665, 32000, 8400, null, null, 5.6, "medium", 4, 7, 97, "Between HSR and Sarjapur Road; newer apartments, tanker water is common."],
  ["HSR Layout", "ORR", 12.9116, 77.6474, 42000, 12500, "HSR Layout", "Yellow", 1.2, "medium", 6, 8, 94, "Startup central — wide sector roads, parks and the Yellow Line."],
  ["Agara", "ORR", 12.924, 77.646, 38000, 11800, "HSR Layout", "Yellow", 1.9, "high", 6, 8, 96, "Lake-adjacent between HSR and Koramangala; quick ORR access."],
  ["Koramangala", "ORR", 12.9352, 77.6245, 50000, 16500, "Silk Board", "Yellow", 2.4, "medium", 7, 9, 90, "Bangalore's startup and nightlife hub — blocks 1 to 8, all walkable."],
  ["Bommanahalli", "ORR", 12.902, 77.623, 24000, 8200, "Bommanahalli", "Yellow", 0.4, "medium", 5, 7, 102, "Affordable and now on the Yellow Line toward Electronic City."],
  ["Electronic City", "ORR", 12.8452, 77.6602, 22000, 6200, "Electronic City", "Yellow", 0.6, "low", 5, 7, 95, "Infosys, Wipro and the Yellow Line — strong rental yields."],
  ["Bommasandra", "ORR", 12.816, 77.696, 18000, 5200, "Bommasandra", "Yellow", 0.5, "low", 4, 6, 97, "Industrial belt terminus with budget homes and the Yellow Line."],
  // South
  ["Jayanagar", "South", 12.925, 77.5938, 42000, 15800, "Jayanagar", "Green", 0.8, "low", 8, 9, 76, "Planned, green and timeless — 4th Block shopping and tree-lined crosses."],
  ["JP Nagar", "South", 12.9063, 77.5857, 34000, 12200, "JP Nagar", "Green", 1.1, "low", 7, 8, 80, "Residential, family-first and well served by the Green Line."],
  ["BTM Layout", "South", 12.9166, 77.6101, 28000, 10500, "BTM Layout", "Yellow", 0.7, "medium", 6, 8, 98, "Budget-friendly hub between Koramangala and JP Nagar; PG capital."],
  ["Basavanagudi", "South", 12.9422, 77.575, 36000, 15000, "National College", "Green", 0.6, "low", 8, 9, 72, "Old Bangalore at its best — Gandhi Bazaar, Bull Temple and DVG Road."],
  ["Banashankari", "South", 12.9255, 77.5468, 28000, 11500, "Banashankari", "Green", 0.7, "low", 7, 8, 78, "Calm South Bangalore living with temples, parks and the Green Line."],
  ["Uttarahalli", "South", 12.905, 77.543, 20000, 7800, "Yelachenahalli", "Green", 2.2, "low", 6, 7, 82, "Affordable, quieter and growing along Kanakapura Road."],
  ["Bannerghatta Road", "South", 12.879, 77.603, 30000, 9400, null, null, 4.2, "medium", 5, 7, 92, "Hospitals, IIM-B and malls; Pink Line stretch under way."],
  ["Begur", "South", 12.879, 77.63, 22000, 7200, "Hongasandra", "Yellow", 2.3, "medium", 4, 7, 93, "Value homes near Bommanahalli and Electronic City."],
  ["Kanakapura Road", "South", 12.885, 77.56, 26000, 8400, "Konanakunte Cross", "Green", 1.4, "low", 6, 7, 70, "Green, airy and on the Green Line — big townships with views."],
  // West
  ["Rajajinagar", "West", 12.99, 77.5525, 32000, 14000, "Rajajinagar", "Green", 0.6, "low", 8, 9, 82, "Well-planned West Bangalore with Orion Mall and strong civic amenities."],
  ["Malleshwaram", "West", 13.0035, 77.57, 40000, 17000, "Mantri Square Sampige Road", "Green", 0.8, "low", 9, 9, 74, "Heritage, flower markets, filter coffee and broad shaded streets."],
  ["Basaveshwaranagar", "West", 12.99, 77.538, 28000, 11800, "Vijayanagar", "Purple", 1.8, "low", 7, 8, 80, "Residential, organised and close to the Purple Line."],
  ["Vijayanagar", "West", 12.9719, 77.5355, 28000, 12000, "Vijayanagar", "Purple", 0.3, "low", 7, 8, 84, "Busy, connected and full of everyday conveniences."],
  ["Nagarbhavi", "West", 12.96, 77.51, 24000, 9200, "Deepanjali Nagar", "Purple", 3.2, "low", 6, 7, 76, "Law School and BDA layouts; relaxed pace with good value."],
  ["RR Nagar", "West", 12.927, 77.517, 25000, 9000, "Jnanabharathi", "Purple", 2.0, "low", 6, 7, 72, "Green campuses and wide roads near Mysore Road."],
  ["Kengeri", "West", 12.908, 77.485, 20000, 7200, "Kengeri", "Purple", 0.6, "low", 6, 7, 70, "Purple Line terminus area with new townships and calmer air."],
  ["Yeshwanthpur", "West", 13.028, 77.54, 30000, 12500, "Yeshwanthpur", "Green", 0.5, "medium", 7, 8, 96, "Rail + metro hub with WTC, Orion and Brigade Gateway."],
  ["Peenya", "West", 13.028, 77.519, 20000, 7200, "Peenya", "Green", 0.6, "medium", 4, 7, 110, "Industrial area; borewell quality concerns are common — check water tests."],
  ["Jalahalli", "West", 13.045, 77.548, 24000, 8800, "Jalahalli", "Green", 0.8, "low", 6, 7, 86, "Defence estates, wide roads and quick NH-44 access."],
  // North
  ["Hebbal", "North", 13.0358, 77.597, 42000, 13500, null, null, 3.6, "medium", 7, 8, 92, "Lakeside towers, Manyata next door and the fastest route to the airport."],
  ["RT Nagar", "North", 13.021, 77.595, 30000, 11500, null, null, 4.0, "low", 7, 8, 84, "Central-north residential pocket with old-school neighbourhood feel."],
  ["Sahakara Nagar", "North", 13.062, 77.587, 30000, 10500, null, null, 6.0, "low", 7, 8, 78, "Quiet planned layout with parks; easy airport and Manyata commute."],
  ["Jakkur", "North", 13.073, 77.606, 32000, 9800, null, null, 6.5, "medium", 6, 7, 80, "Jakkur lake, the aerodrome and new premium projects."],
  ["Yelahanka", "North", 13.1007, 77.5963, 26000, 8200, null, null, 9.0, "low", 6, 7, 74, "Air Force town turned growth corridor toward the airport."],
  ["Vidyaranyapura", "North", 13.077, 77.559, 22000, 7800, null, null, 5.0, "low", 6, 7, 76, "Calm, green and affordable in the north-west."],
  ["Thanisandra", "North", 13.056, 77.633, 30000, 8800, null, null, 5.2, "medium", 5, 7, 90, "Manyata-adjacent apartments and fast-growing social infra."],
  ["Manyata Tech Park", "North", 13.045, 77.62, 34000, 10200, null, null, 4.6, "medium", 6, 8, 92, "Walk-to-work for Manyata's 100+ companies."],
  ["HBR Layout", "North", 13.035, 77.625, 28000, 9800, null, null, 4.1, "low", 6, 8, 88, "Planned BDA layout between Kalyan Nagar and Manyata."],
  ["Kalyan Nagar", "North", 13.028, 77.64, 34000, 11500, null, null, 3.6, "low", 7, 8, 86, "Cafés, ORR access and a lively young-family crowd."],
  ["Hennur", "North", 13.036, 77.643, 30000, 9600, null, null, 4.2, "medium", 6, 7, 88, "Hennur Road towers with quick Manyata and airport access."],
  ["Banaswadi", "North", 13.014, 77.651, 28000, 10200, null, null, 3.2, "low", 6, 8, 90, "Rail-connected and central-east; well-priced for families."],
  ["Bagalur", "North", 13.134, 77.668, 20000, 5800, null, null, 16, "low", 4, 6, 70, "Airport-belt investment buys with large townships."],
  ["Devanahalli", "North", 13.247, 77.712, 18000, 5200, null, null, 25, "low", 4, 6, 64, "Next to KIA — plotted developments and the aerospace SEZ."],
];

export const LOCALITIES: Locality[] = ROWS.map((r, i) => {
  const slug = slugify(r[0]);
  return {
    id: `loc-${slug}`,
    slug,
    name: r[0],
    zone: r[1],
    lat: r[2],
    lng: r[3],
    avg_rent_2bhk: r[4],
    avg_price_sqft: r[5],
    metro_station: r[6],
    metro_line: r[7],
    metro_km: r[8],
    flood_risk: r[9],
    water_score: r[10],
    power_score: r[11],
    aqi: r[12],
    blurb: r[13],
    image_url: `https://images.unsplash.com/photo-${IMG[i % IMG.length]}?w=1200&q=70&auto=format&fit=crop`,
  };
});

export const POPULAR_LOCALITY_SLUGS = [
  "koramangala",
  "indiranagar",
  "hsr-layout",
  "whitefield",
  "bellandur",
  "jayanagar",
  "hebbal",
  "electronic-city",
];

export const ZONES: Locality["zone"][] = ["Central", "East", "ORR", "South", "West", "North"];
