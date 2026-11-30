/* Curated, licence-friendly media used by the seed + demo content. */

export const unsplash = (id: string, w = 1600) =>
  `https://images.unsplash.com/photo-${id}?w=${w}&q=72&auto=format&fit=crop`;

export const PHOTOS = {
  exterior_apartment: ["1545324418-cc1a3fa10c00", "1574362848149-11496d93a7c7"],
  exterior_house: [
    "1600596542815-ffad4c1539a9",
    "1600585154340-be6161a56a0c",
    "1512917774080-9991f1c4c750",
    "1613490493576-7fde63acd811",
    "1564013799919-ab600027ffc6",
    "1570129477492-45c003edd2be",
    "1580587771525-78b9dba3b914",
    "1600047509807-ba8f99d2cdde",
  ],
  living: [
    "1600607687939-ce8a6c25118c",
    "1600210492486-724fe5c67fb0",
    "1502672260266-1c1ef2d93688",
    "1522708323590-d24dbb6b0267",
    "1493809842364-78817add7ffb",
    "1560448204-e02f11c3d0e2",
    "1586023492125-27b2c045efd7",
    "1618221195710-dd6b41faaea6",
    "1600573472550-8090b5e0745e",
    "1616594039964-ae9021a400a0",
  ],
  kitchen: [
    "1600566753190-17f0baa2a6c3",
    "1484154218962-a197022b5858",
    "1556909114-f6e7ad7d3136",
    "1556911220-bff31c812dba",
    "1600566752355-35792bedcfea",
  ],
  bedroom: [
    "1560185007-cde436f6a4d0",
    "1505693416388-ac5ce068fe85",
    "1567496898669-ee935f5f647a",
    "1595526114035-0d45ed16cfbf",
    "1631679706909-1844bbd07221",
  ],
  bathroom: ["1552321554-5fefe8c9ef14", "1584622650111-993a426fbf0a"],
  office: [
    "1497366216548-37526070297c",
    "1497366811353-6870744d04b2",
    "1524758631624-e2822e304c36",
    "1556761175-5973dc0f32e7",
    "1527192491265-7e15c55b1ed2",
    "1497215728101-856f4ea42174",
    "1515263487990-61b07816b324",
  ],
  office_exterior: ["1486406146926-c627a92ad1ab"],
};

/** Poly Haven CC0 equirectangular previews (CORS-enabled CDN). */
export const pano = (name: string, w = 4096) =>
  `https://cdn.polyhaven.com/asset_img/primary/${name}.png?width=${w}&quality=80&format=jpg`;
export const panoThumb = (name: string) =>
  `https://cdn.polyhaven.com/asset_img/primary/${name}.png?width=480&quality=70&format=jpg`;

export const PANOS: Record<string, string[]> = {
  living: ["lythwood_lounge", "wooden_lounge", "relax_inn_seaview_suite", "small_empty_house"],
  kitchen: ["kiara_interior", "comfy_cafe"],
  dining: ["warm_reception_dinner", "kiara_interior"],
  bedroom: ["hotel_room", "lythwood_room", "en_suite"],
  bathroom: ["modern_bathroom", "bathroom"],
  balcony: ["veranda", "sundowner_deck"],
  gym: ["gym_01", "crossfit_gym"],
  pool: ["indoor_pool"],
  lobby: ["entrance_hall", "newman_lobby", "vestibule"],
  yoga: ["yoga_room"],
  parking: ["parking_garage"],
  reception: ["newman_lobby", "entrance_hall"],
  office: ["blender_institute", "poly_haven_studio", "reading_room"],
  meeting: ["church_meeting_room"],
  cafe: ["comfy_cafe", "newman_cafeteria"],
};

export const PORTRAIT = (gender: "woman" | "man" | "nonbinary", n: number) =>
  `https://randomuser.me/api/portraits/${gender === "man" ? "men" : "women"}/${n % 100}.jpg`;

export const HERO_IMAGE = unsplash("1600210492486-724fe5c67fb0", 2400);

/**
 * A wider, hand-checked photo pool used when Every Space fills a search on demand
 * (lib/data/inventory.ts). Kept separate from PHOTOS so the base seed stays stable.
 */
const EXTRA_PHOTOS: Partial<Record<keyof typeof PHOTOS, string[]>> = {
  living: [
    "1583847268964-b28dc8f51f92", "1600121848594-d8644e57abab", "1617806118233-18e1de247200", "1615874959474-d609969a20ed",
    "1598928506311-c55ded91a20c", "1554995207-c18c203602cb", "1505691938895-1758d7feb511", "1556020685-ae41abfc9365",
    "1567767292278-a4f21aa2d36e", "1550581190-9c1c48d21d6c", "1484101403633-562f891dc89a", "1513694203232-719a280e022f",
    "1616486338812-3dadae4b4ace", "1616137466211-f939a420be84", "1615529182904-14819c35db37", "1630699144867-37acec97df5a",
    "1600607687920-4e2a09cf159d", "1600573472592-401b489a3cdc", "1600210491892-03d54c0aaf87", "1560440021-33f9b867899d",
    "1615873968403-89e068629265", "1609347744403-2306e8a9ae27", "1594026112284-02bb6f3352fe", "1595428774223-ef52624120d2",
    "1600488999585-e4364713b90a", "1616046229478-9901c5536a45", "1618220179428-22790b461013", "1618219908412-a29a1bb7b86e",
    "1604014237800-1c9102c219da", "1615874694520-474822394e73", "1600566753086-00f18fb6b3ea", "1600566753151-384129cf4e3e",
  ],
  kitchen: [
    "1556185781-a47769abb7ee", "1565538810643-b5bdb714032a", "1588854337115-1c67d9247e4d", "1556912173-3bb406ef7e77",
    "1600489000022-c2086d79f9d4", "1588854337221-4cf9fa96059c", "1507089947368-19c1da9775ae", "1600585152220-90363fe7e115",
  ],
  bedroom: [
    "1540518614846-7eded433c457", "1522771739844-6a9f6d5f14af", "1617104678098-de229db51175", "1616627561839-074385245ff6",
    "1617098900591-3f90928e8c54", "1631049307264-da0ec9d70304", "1560185127-6ed189bf02f4", "1590490360182-c33d57733427",
    "1512918728675-ed5a9ecdebfd",
  ],
  bathroom: [
    "1620626011761-996317b8d101", "1564540583246-934409427776", "1507652313519-d4e9174996dd", "1584622781564-1d987f7333c1",
    "1604709177225-055f99402ea3",
  ],
  exterior_apartment: ["1580041065738-e72023775cdc", "1460317442991-0ec209397118", "1567684014761-b65e2e59b9eb"],
  exterior_house: ["1613977257363-707ba9348227", "1582268611958-ebfd161ef9cf", "1600585154526-990dced4db0d", "1600566753376-12c8ab7fb75b"],
  office: [
    "1497366754035-f200968a6e72", "1531973576160-7125cd663d86", "1600508774634-4e11d34730e2", "1604328698692-f76ea9498e76",
    "1568992687947-868a62a9f521", "1504384308090-c894fdcc538d", "1517502884422-41eaead166d4",
  ],
  office_exterior: ["1554469384-e58fac16e23a"],
};

export const PHOTO_POOL: typeof PHOTOS = Object.fromEntries(
  Object.entries(PHOTOS).map(([k, v]) => [k, [...new Set([...v, ...(EXTRA_PHOTOS[k as keyof typeof PHOTOS] ?? [])])]]),
) as typeof PHOTOS;
