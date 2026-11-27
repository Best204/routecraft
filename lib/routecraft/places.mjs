/**
 * RouteCraft Bangkok place seed dataset
 * ข้อมูลสถานที่ท่องเที่ยว ร้านอาหาร และคาเฟ่ในกรุงเทพมหานคร
 * พิกัดจริง (True Coordinates) ตรวจสอบความถูกต้องตามภูมิศาสตร์
 */

export const seedPlaces = [
  // --- Tourist Attractions & Cultural Landmarks ---
  {
    id: "siam-paragon",
    name: "Siam Paragon",
    category: "ช้อปปิ้ง",
    type: "attraction",
    lat: 13.7462,
    lng: 100.5347,
    description: "ศูนย์การค้าระดับโลกใจกลางกรุงเทพฯ สยามพารากอน แหล่งรวมร้านค้า ร้านอาหาร และพิพิธภัณฑ์สัตว์น้ำ SEA LIFE",
    visitMinutes: 90,
    address: "991 ถนนพระรามที่ 1 แขวงปทุมวัน เขตปทุมวัน กรุงเทพฯ",
  },
  {
    id: "wat-phra-kaew",
    name: "Wat Phra Kaew (วัดพระแก้ว)",
    category: "วัดและวัฒนธรรม",
    type: "attraction",
    lat: 13.7516,
    lng: 100.4927,
    description: "วัดพระศรีรัตนศาสดาราม ภายในพระบรมมหาราชวัง โดดเด่นด้วยพระแก้วมรกตและสถาปัตยกรรมไทยชั้นสูง",
    visitMinutes: 90,
    address: "ถนนหน้าพระลาน แขวงพระบรมมหาราชวัง เขตพระนคร กรุงเทพฯ",
  },
  {
    id: "wat-pho",
    name: "Wat Pho (วัดโพธิ์)",
    category: "วัดและวัฒนธรรม",
    type: "attraction",
    lat: 13.7465,
    lng: 100.4933,
    description: "วัดพระเชตุพนวิมลมังคลาราม นมัสการพระพุทธไสยาสน์องค์ใหญ่ ต้นกำเนิดการนวดแผนไทยมรดกภูมิปัญญาโลก",
    visitMinutes: 60,
    address: "2 ถนนสนามไชย แขวงพระบรมมหาราชวัง เขตพระนคร กรุงเทพฯ",
  },
  {
    id: "wat-arun",
    name: "Wat Arun (วัดอรุณ)",
    category: "วัดและวัฒนธรรม",
    type: "attraction",
    lat: 13.7437,
    lng: 100.4889,
    description: "วัดอรุณราชวรารามราชวรมหาวิหาร พระปรางค์สีขาวประดับกระเบื้องเคลือบโบราณริมแม่น้ำเจ้าพระยา",
    visitMinutes: 60,
    address: "158 ถนนวังเดิม แขวงวัดอรุณ เขตบางกอกใหญ่ กรุงเทพฯ",
  },
  {
    id: "iconsiam",
    name: "ICONSIAM",
    category: "ช้อปปิ้ง",
    type: "attraction",
    lat: 13.7267,
    lng: 100.5107,
    description: "อภิมหาโครงการเมืองริมแม่น้ำเจ้าพระยา โซนสุขสยามรวมวัฒนธรรมอาหาร 4 ภาค และการแสดงน้ำพุแสงสี",
    visitMinutes: 90,
    address: "299 ถนนเจริญนคร แขวงคลองต้นไทร เขตคลองสาน กรุงเทพฯ",
  },
  {
    id: "wat-saket",
    name: "Wat Saket (ภูเขาทอง)",
    category: "วัดและวัฒนธรรม",
    type: "attraction",
    lat: 13.7538,
    lng: 100.5066,
    description: "วัดสระเกศราชวรมหาวิหาร ขึ้นบันได 344 ขั้นสู่พระบรมบรรพต ชมวิวทิวทัศน์เกาะรัตนโกสินทร์แบบ 360 องศา",
    visitMinutes: 60,
    address: "344 ถนนบริพัตร แขวงบ้านบาตร เขตป้อมปราบศัตรูพ่าย กรุงเทพฯ",
  },
  {
    id: "jim-thompson-house",
    name: "Jim Thompson House",
    category: "วัดและวัฒนธรรม",
    type: "attraction",
    lat: 13.7493,
    lng: 100.5284,
    description: "พิพิธภัณฑ์บ้านเรือนไทยจิม ทอมป์สัน รวมโบราณวัตถุและประวัติการฟื้นฟูผ้าไหมไทยริมคลองแสนแสบ",
    visitMinutes: 60,
    address: "6 ซอยเกษมสันต์ 2 ถนนพระราม 1 แขวงวังใหม่ เขตปทุมวัน กรุงเทพฯ",
  },
  {
    id: "bacc",
    name: "Bangkok Art and Culture Centre (BACC)",
    category: "สถานที่ท่องเที่ยว",
    type: "attraction",
    lat: 13.7467,
    lng: 100.5304,
    description: "หอศิลปวัฒนธรรมแห่งกรุงเทพมหานคร นิทรรศการศิลปะร่วมสมัย ร้านหนังสือศิลปะ และคาเฟ่ครีเอทีฟ",
    visitMinutes: 60,
    address: "939 ถนนพระราม 1 แขวงวังใหม่ เขตปทุมวัน กรุงเทพฯ",
  },
  {
    id: "lumpini-park",
    name: "Lumphini Park (สวนลุมพินี)",
    category: "ธรรมชาติ",
    type: "attraction",
    lat: 13.7314,
    lng: 100.5417,
    description: "สวนสาธารณะขนาดใหญ่ใจกลางกรุงเทพฯ ร่มรื่นด้วยต้นไม้ใหญ่ ทะเลสาบปั่นเรือเป็ด และเส้นทางวิ่งออกกำลังกาย",
    visitMinutes: 45,
    address: "139/4 ถนนวิทยุ แขวงลุมพินี เขตปทุมวัน กรุงเทพฯ",
  },
  {
    id: "chatuchak-market",
    name: "Chatuchak Weekend Market (ตลาดนัดจตุจักร)",
    category: "ตลาด",
    type: "attraction",
    lat: 13.7999,
    lng: 100.5501,
    description: "ตลาดนัดสุดสัปดาห์ที่ใหญ่ที่สุดในโลก รวมสินค้าแฟชั่น งานฝีมือ ของแต่งบ้าน ต้นไม้ และสตรีทฟู้ด",
    visitMinutes: 120,
    address: "ถนนกำแพงเพชร 2 แขวงจตุจักร เขตจตุจักร กรุงเทพฯ",
  },
  {
    id: "yaowarat-chinatown",
    name: "Yaowarat Chinatown (เยาวราช)",
    category: "ตลาด",
    type: "attraction",
    lat: 13.7412,
    lng: 100.5083,
    description: "ถนนเยาวราช แหล่งรวมสตรีทฟู้ดในตำนาน ศาลเจ้าเก่าแก่ ร้านทอง และมนต์เสน่ห์ไชน่าทาวน์ยามค่ำคืน",
    visitMinutes: 90,
    address: "ถนนเยาวราช แขวงสัมพันธวงศ์ เขตสัมพันธวงศ์ กรุงเทพฯ",
  },
  {
    id: "asiatique",
    name: "Asiatique The Riverfront",
    category: "ช้อปปิ้ง",
    type: "attraction",
    lat: 13.7042,
    lng: 100.5030,
    description: "ศูนย์การค้าริมแม่น้ำเจ้าพระยา แปลงโฉมโกดังสินค้าประวัติศาสตร์เป็นตลาดร่วมสมัย พร้อมชิงช้าสวรรค์ยักษ์",
    visitMinutes: 90,
    address: "2194 ถนนเจริญกรุง แขวงวัดพระยาไกร เขตบางคอแหลม กรุงเทพฯ",
  },

  // --- Restaurants (ร้านอาหาร) ---
  {
    id: "jay-fai",
    name: "Jay Fai (เจ๊ไฝ ประตูผี)",
    category: "ร้านอาหาร",
    type: "restaurant",
    lat: 13.7526,
    lng: 100.5047,
    description: "ร้านอาหารสตรีทฟู้ดระดับ 1 ดาวมิชลินชื่อดัง ปรุงด้วยเตาถ่านไฟแรง เมนูเด็ดไข่เจียวปูยักษ์และต้มยำกุ้ง",
    visitMinutes: 75,
    address: "327 ถนนมหาไชย แขวงสำราญราษฎร์ เขตพระนคร กรุงเทพฯ",
  },
  {
    id: "thip-samai",
    name: "Thip Samai Pad Thai (ผัดไทยทิพย์สมัย ประตูผี)",
    category: "ร้านอาหาร",
    type: "restaurant",
    lat: 13.7527,
    lng: 100.5048,
    description: "ร้านผัดไทยเส้นจันท์มันกุ้งห่อไข่ในตำนานของไทย เสิร์ฟพร้อมน้ำส้มคั้นสดสูตรพิเศษ",
    visitMinutes: 60,
    address: "313-315 ถนนมหาไชย แขวงสำราญราษฎร์ เขตพระนคร กรุงเทพฯ",
  },
  {
    id: "the-deck",
    name: "The Deck by Arun Residence",
    category: "ร้านอาหาร",
    type: "restaurant",
    lat: 13.7445,
    lng: 100.4909,
    description: "ร้านอาหารไทย-ฟิวชั่นริมแม่น้ำเจ้าพระยา จุดชมวิวพระอาทิตย์ตกสะท้อนองค์พระปรางค์วัดอรุณที่สวยที่สุด",
    visitMinutes: 75,
    address: "36-38 ซอยประตูนกยูง แขวงพระบรมมหาราชวัง เขตพระนคร กรุงเทพฯ",
  },
  {
    id: "somtum-der",
    name: "Somtum Der (ส้มตำเด้อ ศาลาแดง)",
    category: "ร้านอาหาร",
    type: "restaurant",
    lat: 13.7279,
    lng: 100.5352,
    description: "ร้านอาหารอีสานรสชาติแท้ดั้งเดิม รางวัลมิชลิน บิบ กูร์มองด์ เมนูเด็ดตำซั่วปูปลาร้า สะโพกไก่ทอด",
    visitMinutes: 60,
    address: "5/5 ซอยศาลาแดง ถนนสีลม แขวงสีลม เขตบางรัก กรุงเทพฯ",
  },
  {
    id: "krua-apsorn",
    name: "Krua Apsorn (ครัวอัปษร ถนนดินสอ)",
    category: "ร้านอาหาร",
    type: "restaurant",
    lat: 13.7563,
    lng: 100.5015,
    description: "ร้านอาหารไทยรสมือชาววังแท้ เมนูดังเนื้อปูผัดพริกเหลือง แกงส้มชะอมกุ้ง และไข่ฟูปู",
    visitMinutes: 60,
    address: "169 ถนนดินสอ แขวงบวรนิเวศ เขตพระนคร กรุงเทพฯ",
  },

  // --- Cafes (คาเฟ่) ---
  {
    id: "factory-coffee",
    name: "Factory Coffee (พญาไท)",
    category: "คาเฟ่",
    type: "cafe",
    lat: 13.7580,
    lng: 100.5342,
    description: "คาเฟ่ Specialty Coffee แชมป์บาริสต้าประเทศไทย เมนูกาแฟซิกเนเจอร์อย่าง Supreme, Mrs. Cold และเบเกอรี่โฮมเมด",
    visitMinutes: 50,
    address: "49 ถนนพญาไท แขวงถนนพญาไท เขตราชเทวี กรุงเทพฯ",
  },
  {
    id: "sarnies-bangkok",
    name: "Sarnies Bangkok (เจริญกรุง)",
    category: "คาเฟ่",
    type: "cafe",
    lat: 13.7198,
    lng: 100.5152,
    description: "คาเฟ่ในตึกเก่าอายุกว่า 150 ปี ย่านเจริญกรุง กาแฟคั่วสดสไตล์ออสเตรเลียและบรันช์รสเลิศ",
    visitMinutes: 60,
    address: "101-103 ซอยเจริญกรุง 44 แขวงบางรัก เขตบางรัก กรุงเทพฯ",
  },
  {
    id: "nana-coffee-ari",
    name: "Nana Coffee Roasters (อารีย์)",
    category: "คาเฟ่",
    type: "cafe",
    lat: 13.7844,
    lng: 100.5442,
    description: "โรงคั่วกาแฟคุณภาพพรีเมียมในบ้านสวนร่มรื่นย่านอารีย์ เมล็ดกาแฟ Single Origin หลากหลายสายพันธุ์",
    visitMinutes: 60,
    address: "ซอยอารีย์ 4 ฝั่งเหนือ แขวงพญาไท เขตพญาไท กรุงเทพฯ",
  },
  {
    id: "wallflowers-cafe",
    name: "Wallflowers Cafe (ซอยนานา-เยาวราช)",
    category: "คาเฟ่",
    type: "cafe",
    lat: 13.7401,
    lng: 100.5139,
    description: "คาเฟ่ดอกไม้สไตล์วินเทจในตึกเก่าสุดคลาสสิก ขนมเค้กตกแต่งด้วยดอกไม้ทานได้และเครื่องดื่มสุดพิเศษ",
    visitMinutes: 60,
    address: "31-33 ซอยนานา แขวงป้อมปราบ เขตป้อมปราบศัตรูพ่าย กรุงเทพฯ",
  },
  {
    id: "after-you-siam",
    name: "After You Dessert Cafe (Siam Paragon)",
    category: "คาเฟ่",
    type: "cafe",
    lat: 13.7467,
    lng: 100.5345,
    description: "ร้านขนมหวานยอดนิยม ชิบูย่าฮันนี่โทสต์ คากิโกริข้าวเหนียวมะม่วง และพุดดิ้งชาไทย ชั้น G สยามพารากอน",
    visitMinutes: 45,
    address: "ชั้น G สยามพารากอน ถนนพระราม 1 แขวงปทุมวัน เขตปทุมวัน กรุงเทพฯ",
  },
];

/**
 * รวมสถานที่ตั้งต้นและสถานที่เพิ่มเติม
 */
export function getAllPlaces(customPlaces = []) {
  const overrides = new Map(customPlaces.map((place) => [place.id, place]));
  const knownIds = new Set(seedPlaces.map((place) => place.id));
  return [
    ...seedPlaces.map((place) => overrides.get(place.id) || place),
    ...customPlaces.filter((place) => !knownIds.has(place.id)),
  ];
}

/**
 * ค้นหาสถานที่ตามคำค้นหาและหมวดหมู่ในข้อมูลที่ส่งเข้ามา
 */
export async function searchPlacesApi({ query = "", category = "", customPlaces = [] } = {}) {
  const all = getAllPlaces(customPlaces);
  return all.filter((place) => {
    const matchQuery = !query.trim() || place.name.toLowerCase().includes(query.toLowerCase()) || place.description.toLowerCase().includes(query.toLowerCase());
    const matchCategory = !category || category === "ทั้งหมด" || place.category === category || place.type === category;
    return matchQuery && matchCategory;
  });
}
