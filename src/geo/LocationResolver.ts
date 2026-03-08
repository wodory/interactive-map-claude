import type { GeoPoint } from '@/types/story'
import type { ExtractedLocation, LocationResolver, ResolvedLocation } from '@/types/location'

interface LocationEntry {
  name: string
  aliases: string[]
  coordinates: GeoPoint
}

/**
 * Built-in dictionary of major world cities, Korean cities, and landmarks.
 * Each entry has a canonical name, optional aliases (including Korean), and coordinates.
 */
const LOCATION_DATABASE: LocationEntry[] = [
  // --- Korea (한국) ---
  { name: 'Seoul', aliases: ['서울', '서울특별시', 'seoul, south korea'], coordinates: { lat: 37.5665, lng: 126.978 } },
  { name: 'Busan', aliases: ['부산', '부산광역시', 'busan, south korea'], coordinates: { lat: 35.1796, lng: 129.0756 } },
  { name: 'Incheon', aliases: ['인천', '인천광역시', 'incheon, south korea'], coordinates: { lat: 37.4563, lng: 126.7052 } },
  { name: 'Daegu', aliases: ['대구', '대구광역시', 'daegu, south korea'], coordinates: { lat: 35.8714, lng: 128.6014 } },
  { name: 'Daejeon', aliases: ['대전', '대전광역시', 'daejeon, south korea'], coordinates: { lat: 36.3504, lng: 127.3845 } },
  { name: 'Gwangju', aliases: ['광주', '광주광역시', 'gwangju, south korea'], coordinates: { lat: 35.1595, lng: 126.8526 } },
  { name: 'Ulsan', aliases: ['울산', '울산광역시', 'ulsan, south korea'], coordinates: { lat: 35.5384, lng: 129.3114 } },
  { name: 'Sejong', aliases: ['세종', '세종특별자치시', 'sejong, south korea'], coordinates: { lat: 36.48, lng: 127.2589 } },
  { name: 'Suwon', aliases: ['수원', '수원시'], coordinates: { lat: 37.2636, lng: 127.0286 } },
  { name: 'Jeonju', aliases: ['전주', '전주시'], coordinates: { lat: 35.8242, lng: 127.148 } },
  { name: 'Chuncheon', aliases: ['춘천', '춘천시'], coordinates: { lat: 37.8813, lng: 127.7298 } },
  { name: 'Gangneung', aliases: ['강릉', '강릉시'], coordinates: { lat: 37.7519, lng: 128.8761 } },
  { name: 'Andong', aliases: ['안동', '안동시'], coordinates: { lat: 36.5684, lng: 128.7294 } },
  { name: 'Gyeongju', aliases: ['경주', '경주시', 'gyeongju, south korea'], coordinates: { lat: 35.8562, lng: 129.2247 } },
  { name: 'Sokcho', aliases: ['속초', '속초시'], coordinates: { lat: 38.207, lng: 128.5918 } },
  { name: 'Yeosu', aliases: ['여수', '여수시'], coordinates: { lat: 34.7604, lng: 127.6622 } },
  { name: 'Tongyeong', aliases: ['통영', '통영시'], coordinates: { lat: 34.8544, lng: 128.4331 } },
  { name: 'Mokpo', aliases: ['목포', '목포시'], coordinates: { lat: 34.8118, lng: 126.3922 } },
  { name: 'Pohang', aliases: ['포항', '포항시'], coordinates: { lat: 36.019, lng: 129.3435 } },
  { name: 'Changwon', aliases: ['창원', '창원시'], coordinates: { lat: 35.2281, lng: 128.6812 } },
  { name: 'Cheongju', aliases: ['청주', '청주시'], coordinates: { lat: 36.6424, lng: 127.489 } },

  // --- Korean islands & special areas ---
  { name: 'Jeju', aliases: ['제주', '제주도', '제주시', '제주특별자치도', 'jeju island', 'jejudo'], coordinates: { lat: 33.4996, lng: 126.5312 } },
  { name: 'Seogwipo', aliases: ['서귀포', '서귀포시'], coordinates: { lat: 33.2541, lng: 126.5601 } },
  { name: 'Hallasan', aliases: ['한라산'], coordinates: { lat: 33.3617, lng: 126.5292 } },
  { name: 'Udo', aliases: ['우도'], coordinates: { lat: 33.5033, lng: 126.9517 } },
  { name: 'Nami Island', aliases: ['남이섬', '나미섬'], coordinates: { lat: 37.7916, lng: 127.5254 } },

  // --- Korean landmarks ---
  { name: 'Gyeongbokgung', aliases: ['경복궁', 'gyeongbok palace'], coordinates: { lat: 37.5796, lng: 126.977 } },
  { name: 'Namsan Tower', aliases: ['남산타워', 'n서울타워', 'n seoul tower', '서울타워'], coordinates: { lat: 37.5512, lng: 126.9882 } },
  { name: 'Haeundae', aliases: ['해운대', '해운대해수욕장', 'haeundae beach'], coordinates: { lat: 35.1587, lng: 129.1604 } },
  { name: 'Bukchon', aliases: ['북촌', '북촌한옥마을', 'bukchon hanok village'], coordinates: { lat: 37.5826, lng: 126.9831 } },
  { name: 'Dongdaemun', aliases: ['동대문', '동대문시장', 'dongdaemun market'], coordinates: { lat: 37.5712, lng: 127.0095 } },
  { name: 'Myeongdong', aliases: ['명동'], coordinates: { lat: 37.5636, lng: 126.9869 } },
  { name: 'Insadong', aliases: ['인사동'], coordinates: { lat: 37.5742, lng: 126.9857 } },
  { name: 'Hongdae', aliases: ['홍대', '홍대입구'], coordinates: { lat: 37.5563, lng: 126.9236 } },
  { name: 'Gangnam', aliases: ['강남', '강남역'], coordinates: { lat: 37.4979, lng: 127.0276 } },
  { name: 'Itaewon', aliases: ['이태원'], coordinates: { lat: 37.5345, lng: 126.9946 } },
  { name: 'Bulguksa', aliases: ['불국사', 'bulguksa temple'], coordinates: { lat: 35.7903, lng: 129.3321 } },
  { name: 'Seokguram', aliases: ['석굴암'], coordinates: { lat: 35.7959, lng: 129.3485 } },
  { name: 'Cheomseongdae', aliases: ['첨성대'], coordinates: { lat: 35.8347, lng: 129.219 } },
  { name: 'Seoraksan', aliases: ['설악산', 'seorak mountain'], coordinates: { lat: 38.1194, lng: 128.4656 } },
  { name: 'Jirisan', aliases: ['지리산', 'jiri mountain'], coordinates: { lat: 35.3371, lng: 127.7306 } },
  { name: 'DMZ', aliases: ['비무장지대', 'demilitarized zone', '판문점'], coordinates: { lat: 37.9567, lng: 126.6773 } },

  // --- Korean neighborhoods (Seoul) ---
  { name: 'Yeouido', aliases: ['여의도'], coordinates: { lat: 37.5219, lng: 126.9245 } },
  { name: 'Jamsil', aliases: ['잠실'], coordinates: { lat: 37.5133, lng: 127.1002 } },
  { name: 'Sinchon', aliases: ['신촌'], coordinates: { lat: 37.5596, lng: 126.9362 } },

  // --- Europe ---
  { name: 'Paris', aliases: ['파리', 'paris, france'], coordinates: { lat: 48.8566, lng: 2.3522 } },
  { name: 'London', aliases: ['런던', 'london, uk', 'london, england'], coordinates: { lat: 51.5074, lng: -0.1278 } },
  { name: 'Berlin', aliases: ['베를린', 'berlin, germany'], coordinates: { lat: 52.52, lng: 13.405 } },
  { name: 'Rome', aliases: ['로마', 'roma', 'rome, italy'], coordinates: { lat: 41.9028, lng: 12.4964 } },
  { name: 'Barcelona', aliases: ['바르셀로나', 'barcelona, spain'], coordinates: { lat: 41.3874, lng: 2.1686 } },
  { name: 'Amsterdam', aliases: ['암스테르담', 'amsterdam, netherlands'], coordinates: { lat: 52.3676, lng: 4.9041 } },
  { name: 'Madrid', aliases: ['마드리드', 'madrid, spain'], coordinates: { lat: 40.4168, lng: -3.7038 } },
  { name: 'Prague', aliases: ['프라하', 'praha', 'prague, czech republic'], coordinates: { lat: 50.0755, lng: 14.4378 } },
  { name: 'Vienna', aliases: ['비엔나', 'wien', 'vienna, austria'], coordinates: { lat: 48.2082, lng: 16.3738 } },
  { name: 'Lisbon', aliases: ['리스본', 'lisboa', 'lisbon, portugal'], coordinates: { lat: 38.7223, lng: -9.1393 } },
  { name: 'Athens', aliases: ['아테네', 'athens, greece'], coordinates: { lat: 37.9838, lng: 23.7275 } },
  { name: 'Istanbul', aliases: ['이스탄불', 'istanbul, turkey'], coordinates: { lat: 41.0082, lng: 28.9784 } },
  { name: 'Dublin', aliases: ['더블린', 'dublin, ireland'], coordinates: { lat: 53.3498, lng: -6.2603 } },
  { name: 'Munich', aliases: ['뮌헨', 'muenchen', 'münchen', 'munich, germany'], coordinates: { lat: 48.1351, lng: 11.582 } },
  { name: 'Zurich', aliases: ['취리히', 'zürich', 'zurich, switzerland'], coordinates: { lat: 47.3769, lng: 8.5417 } },
  { name: 'Copenhagen', aliases: ['코펜하겐', 'copenhagen, denmark', 'kobenhavn'], coordinates: { lat: 55.6761, lng: 12.5683 } },
  { name: 'Stockholm', aliases: ['스톡홀름', 'stockholm, sweden'], coordinates: { lat: 59.3293, lng: 18.0686 } },
  { name: 'Florence', aliases: ['피렌체', 'firenze', 'florence, italy'], coordinates: { lat: 43.7696, lng: 11.2558 } },
  { name: 'Venice', aliases: ['베네치아', 'venezia', 'venice, italy'], coordinates: { lat: 45.4408, lng: 12.3155 } },
  { name: 'Marseille', aliases: ['마르세유', 'marseille, france'], coordinates: { lat: 43.2965, lng: 5.3698 } },
  { name: 'Innsbruck', aliases: ['인스브루크', 'innsbruck, austria'], coordinates: { lat: 47.2692, lng: 11.4041 } },

  // --- Asia ---
  { name: 'Tokyo', aliases: ['도쿄', '東京', 'tokyo, japan'], coordinates: { lat: 35.6762, lng: 139.6503 } },
  { name: 'Beijing', aliases: ['베이징', '北京', 'beijing, china', 'peking'], coordinates: { lat: 39.9042, lng: 116.4074 } },
  { name: 'Shanghai', aliases: ['상하이', '上海', 'shanghai, china'], coordinates: { lat: 31.2304, lng: 121.4737 } },
  { name: 'Bangkok', aliases: ['방콕', 'bangkok, thailand'], coordinates: { lat: 13.7563, lng: 100.5018 } },
  { name: 'Singapore', aliases: ['싱가포르', 'singapore city'], coordinates: { lat: 1.3521, lng: 103.8198 } },
  { name: 'Hong Kong', aliases: ['홍콩', '香港'], coordinates: { lat: 22.3193, lng: 114.1694 } },
  { name: 'Mumbai', aliases: ['뭄바이', 'bombay', 'mumbai, india'], coordinates: { lat: 19.076, lng: 72.8777 } },
  { name: 'Delhi', aliases: ['델리', 'new delhi', 'delhi, india'], coordinates: { lat: 28.6139, lng: 77.209 } },
  { name: 'Taipei', aliases: ['타이베이', '台北', 'taipei, taiwan'], coordinates: { lat: 25.033, lng: 121.5654 } },
  { name: 'Osaka', aliases: ['오사카', '大阪', 'osaka, japan'], coordinates: { lat: 34.6937, lng: 135.5023 } },
  { name: 'Kyoto', aliases: ['교토', '京都', 'kyoto, japan'], coordinates: { lat: 35.0116, lng: 135.7681 } },
  { name: 'Hanoi', aliases: ['하노이', 'hanoi, vietnam'], coordinates: { lat: 21.0285, lng: 105.8542 } },
  { name: 'Dubai', aliases: ['두바이', 'dubai, uae'], coordinates: { lat: 25.2048, lng: 55.2708 } },
  { name: 'Shibuya', aliases: ['시부야', '渋谷'], coordinates: { lat: 35.6595, lng: 139.7004 } },
  { name: 'Shinjuku', aliases: ['신주쿠', '新宿'], coordinates: { lat: 35.6938, lng: 139.7034 } },
  { name: 'Fushimi Inari', aliases: ['후시미이나리', '伏見稲荷', 'fushimi inari shrine'], coordinates: { lat: 34.9671, lng: 135.7727 } },
  { name: 'Dotonbori', aliases: ['도톤보리', '道頓堀'], coordinates: { lat: 34.6687, lng: 135.5013 } },

  // --- Americas ---
  { name: 'New York', aliases: ['뉴욕', 'new york city', 'nyc', 'manhattan'], coordinates: { lat: 40.7128, lng: -74.006 } },
  { name: 'San Francisco', aliases: ['샌프란시스코', 'sf', 'san francisco, ca'], coordinates: { lat: 37.7749, lng: -122.4194 } },
  { name: 'Los Angeles', aliases: ['로스앤젤레스', 'la', 'los angeles, ca'], coordinates: { lat: 34.0522, lng: -118.2437 } },
  { name: 'Chicago', aliases: ['시카고', 'chicago, il'], coordinates: { lat: 41.8781, lng: -87.6298 } },
  { name: 'Miami', aliases: ['마이애미', 'miami, fl'], coordinates: { lat: 25.7617, lng: -80.1918 } },
  { name: 'Seattle', aliases: ['시애틀', 'seattle, wa'], coordinates: { lat: 47.6062, lng: -122.3321 } },
  { name: 'Washington', aliases: ['워싱턴', 'washington dc', 'washington d.c.', 'dc'], coordinates: { lat: 38.9072, lng: -77.0369 } },
  { name: 'Boston', aliases: ['보스턴', 'boston, ma'], coordinates: { lat: 42.3601, lng: -71.0589 } },
  { name: 'Toronto', aliases: ['토론토', 'toronto, canada'], coordinates: { lat: 43.6532, lng: -79.3832 } },
  { name: 'Mexico City', aliases: ['멕시코시티', 'ciudad de mexico', 'cdmx'], coordinates: { lat: 19.4326, lng: -99.1332 } },
  { name: 'Buenos Aires', aliases: ['부에노스아이레스', 'buenos aires, argentina'], coordinates: { lat: -34.6037, lng: -58.3816 } },
  { name: 'Rio de Janeiro', aliases: ['리우', 'rio'], coordinates: { lat: -22.9068, lng: -43.1729 } },
  { name: 'Lima', aliases: ['리마', 'lima, peru'], coordinates: { lat: -12.0464, lng: -77.0428 } },

  // --- Africa & Oceania ---
  { name: 'Cairo', aliases: ['카이로', 'cairo, egypt'], coordinates: { lat: 30.0444, lng: 31.2357 } },
  { name: 'Cape Town', aliases: ['케이프타운', 'cape town, south africa'], coordinates: { lat: -33.9249, lng: 18.4241 } },
  { name: 'Sydney', aliases: ['시드니', 'sydney, australia'], coordinates: { lat: -33.8688, lng: 151.2093 } },
  { name: 'Melbourne', aliases: ['멜버른', 'melbourne, australia'], coordinates: { lat: -37.8136, lng: 144.9631 } },

  // --- Famous Landmarks ---
  { name: 'Eiffel Tower', aliases: ['에펠탑', 'tour eiffel'], coordinates: { lat: 48.8584, lng: 2.2945 } },
  { name: 'Colosseum', aliases: ['콜로세움', 'coliseum', 'roman colosseum'], coordinates: { lat: 41.8902, lng: 12.4922 } },
  { name: 'Statue of Liberty', aliases: ['자유의여신상', 'lady liberty'], coordinates: { lat: 40.6892, lng: -74.0445 } },
  { name: 'Big Ben', aliases: ['빅벤', 'elizabeth tower'], coordinates: { lat: 51.5007, lng: -0.1246 } },
  { name: 'Taj Mahal', aliases: ['타지마할'], coordinates: { lat: 27.1751, lng: 78.0421 } },
  { name: 'Great Wall of China', aliases: ['만리장성', 'great wall'], coordinates: { lat: 40.4319, lng: 116.5704 } },
  { name: 'Machu Picchu', aliases: ['마추픽추'], coordinates: { lat: -13.1631, lng: -72.545 } },
  { name: 'Sagrada Familia', aliases: ['사그라다파밀리아', 'la sagrada familia'], coordinates: { lat: 41.4036, lng: 2.1744 } },
  { name: 'Mount Fuji', aliases: ['후지산', 'fuji', 'fujisan', 'mt fuji', '富士山'], coordinates: { lat: 35.3606, lng: 138.7274 } },
  { name: 'Santorini', aliases: ['산토리니', 'thira'], coordinates: { lat: 36.3932, lng: 25.4615 } },
]

/**
 * Static location resolver using a built-in dictionary.
 * Uses fuzzy matching (lowercase, trim, includes) to match location names.
 * Supports English, Korean, and other scripts.
 *
 * This is the MVP implementation. The LocationResolver interface is designed
 * to be swapped with a geocoding API adapter (e.g. Nominatim, Mapbox) later.
 */
export class StaticLocationResolver implements LocationResolver {
  #entries: LocationEntry[]

  constructor() {
    this.#entries = LOCATION_DATABASE
  }

  async resolve(locations: ExtractedLocation[]): Promise<ResolvedLocation[]> {
    const resolved: ResolvedLocation[] = []

    for (const loc of locations) {
      // If the location already has coordinates (e.g. from EXIF), use them directly
      if (loc.coordinates) {
        resolved.push({
          name: loc.name,
          coordinates: loc.coordinates,
          source: loc.source,
        })
        continue
      }

      const match = this.findMatch(loc.name)
      if (match) {
        resolved.push({
          name: loc.name,
          coordinates: match.coordinates,
          source: loc.source,
        })
      }
      // Unknown locations are filtered out (no default coordinate)
    }

    return resolved
  }

  /**
   * Find a matching entry using fuzzy matching:
   * 1. Exact match on canonical name (case-insensitive)
   * 2. Exact match on any alias (case-insensitive)
   * 3. Canonical name or alias includes the query (or vice versa)
   */
  findMatch(query: string): LocationEntry | undefined {
    const q = query.toLowerCase().trim()

    // Exact match on canonical name
    for (const entry of this.#entries) {
      if (entry.name.toLowerCase() === q) {
        return entry
      }
    }

    // Exact match on alias
    for (const entry of this.#entries) {
      for (const alias of entry.aliases) {
        if (alias.toLowerCase() === q) {
          return entry
        }
      }
    }

    // Fuzzy: query contains canonical name or vice versa
    // Guard: require minimum 3 chars to avoid false positives (e.g. "la", "sf", "dc")
    for (const entry of this.#entries) {
      const name = entry.name.toLowerCase()
      if (name.length >= 3 && q.length >= 3) {
        if (q.includes(name) || name.includes(q)) {
          return entry
        }
      }
    }

    // Fuzzy: query contains alias or vice versa
    for (const entry of this.#entries) {
      for (const alias of entry.aliases) {
        const a = alias.toLowerCase()
        if (a.length >= 3 && q.length >= 3) {
          if (q.includes(a) || a.includes(q)) {
            return entry
          }
        }
      }
    }

    return undefined
  }
}
