/**
 * A small curated set of high-quality Unsplash photos that can be used as
 * sample property images while creating a listing in demo mode.
 */
const SAMPLE_IMAGE_IDS = [
  '1600585154340-be6161a56a0c',
  '1600596542815-ffad4c1539a9',
  '1600607687939-ce8a6c25118c',
  '1600566753086-00f18fb6b3ea',
  '1600573472592-401b489a3cdc',
  '1600047509807-ba8f99d2cdde',
  '1600585154526-990dced4db0d',
  '1512917774080-9991f1c4c750',
  '1568605114967-8130f3a36994',
  '1570129477492-45c003edd2be',
  '1600210492486-724fe5c67fb0',
  '1493809842364-78817add7ffb',
]

export const SAMPLE_PROPERTY_IMAGES = SAMPLE_IMAGE_IDS.map(
  (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1200&q=80`,
)
