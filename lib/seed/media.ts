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
