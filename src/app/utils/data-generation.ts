// ═══ DATA GENERATION ════════════════════

export interface MartProfile {
  id: number;
  name: string;
  base: number; // Weekly sales base in ₹L
  yoyGrowth: number; // Year-over-year growth rate
  volatility: number; // Sales volatility (std dev multiplier)
  promoSens: number; // Promotion sensitivity multiplier
  color: string; // Chart color
}

export interface SalesRecord {
  store_id: number;
  date: string;
  week_number: number;
  week_of_year: number;
  month: number;
  year: number;
  weekly_sales: number;
  is_holiday: number;
  is_promo: number;
  temperature: number;
  fuel_price: number;
  unemployment: number;
}

export const MARTS: MartProfile[] = [
  { id: 1, name: 'Reliance Smart', base: 280, yoyGrowth: 0.048, volatility: 0.06, promoSens: 1.2, color: '#3b82f6' },
  { id: 2, name: 'D-Mart', base: 520, yoyGrowth: 0.072, volatility: 0.03, promoSens: 0.7, color: '#22c55e' },
  { id: 3, name: 'Big Bazaar', base: 310, yoyGrowth: -0.012, volatility: 0.11, promoSens: 1.8, color: '#f97316' },
  { id: 4, name: "Spencer's Retail", base: 140, yoyGrowth: 0.023, volatility: 0.08, promoSens: 1.1, color: '#a855f7' },
  { id: 5, name: 'More Supermarket', base: 95, yoyGrowth: 0.034, volatility: 0.08, promoSens: 1.4, color: '#14b8a6' },
];

// Seeded Linear Congruential Generator for reproducible randomness
class SeededRandom {
  private seed: number;

  constructor(seed: number) {
    this.seed = seed;
  }

  next(): number {
    this.seed = (this.seed * 1103515245 + 12345) & 0x7fffffff;
    return this.seed / 0x7fffffff;
  }

  nextGaussian(): number {
    const u1 = this.next();
    const u2 = this.next();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  }
}

// Indian seasonal events
const SEASONAL_EVENTS = [
  { weeks: [42, 43, 44], name: 'Diwali', lift: 0.55 },
  { weeks: [39, 40], name: 'Dussehra', lift: 0.28 },
  { weeks: [37, 38], name: 'Navratri', lift: 0.18 },
  { weeks: [13, 14, 15], name: 'Eid-ul-Fitr', lift: 0.22 },
  { weeks: [50, 51, 52], name: 'Christmas/NY', lift: 0.30 },
  { weeks: [22, 23, 24, 25, 26], name: 'Summer Sale', lift: 0.12 },
  { weeks: [4], name: 'Republic Day', lift: 0.10 },
  { weeks: [33], name: 'Independence Day', lift: 0.08 },
  { weeks: [17, 18, 19, 20, 21], name: 'Summer Lull', lift: -0.12 },
  { weeks: [1, 2, 3], name: 'Post-Festival Lull', lift: -0.08 },
];

function getSeasonalLift(weekOfYear: number): number {
  for (const event of SEASONAL_EVENTS) {
    if (event.weeks.includes(weekOfYear)) {
      return event.lift;
    }
  }
  return 0;
}

function isHolidayWeek(weekOfYear: number): boolean {
  const holidayWeeks = [4, 13, 14, 15, 33, 37, 38, 39, 40, 42, 43, 44, 50, 51, 52];
  return holidayWeeks.includes(weekOfYear);
}

export function generateMartData(mart: MartProfile): SalesRecord[] {
  const rng = new SeededRandom(mart.id * 1000);
  const data: SalesRecord[] = [];
  const startDate = new Date(2021, 0, 3); // Jan 3, 2021 (Sunday)
  const totalWeeks = 156; // 3 years

  for (let week = 0; week < totalWeeks; week++) {
    const weekDate = new Date(startDate.getTime() + week * 7 * 24 * 60 * 60 * 1000);
    const year = weekDate.getFullYear();
    const month = weekDate.getMonth() + 1;
    const weekOfYear = Math.floor((weekDate.getTime() - new Date(year, 0, 1).getTime()) / (7 * 24 * 60 * 60 * 1000)) + 1;

    // Base sales with growth trend
    const yearsFromStart = week / 52;
    const growthFactor = Math.pow(1 + mart.yoyGrowth, yearsFromStart);
    let sales = mart.base * growthFactor;

    // Seasonal component
    const seasonalLift = getSeasonalLift(weekOfYear);
    sales *= (1 + seasonalLift);

    // Promotion (random 30% of weeks)
    const isPromo = rng.next() < 0.3 ? 1 : 0;
    if (isPromo) {
      sales *= (1 + 0.08 * mart.promoSens);
    }

    // Random volatility
    sales *= (1 + rng.nextGaussian() * mart.volatility);

    // External factors (correlated noise)
    const temperature = 15 + 15 * Math.sin(2 * Math.PI * weekOfYear / 52) + rng.nextGaussian() * 3;
    const fuelPrice = 95 + rng.nextGaussian() * 5;
    const unemployment = 7.5 + rng.nextGaussian() * 1.2;

    // Add small correlation with temperature
    sales *= (1 + (temperature - 25) * 0.002);

    data.push({
      store_id: mart.id,
      date: weekDate.toISOString().split('T')[0],
      week_number: week + 1,
      week_of_year: weekOfYear,
      month,
      year,
      weekly_sales: Math.max(10, sales), // Ensure positive
      is_holiday: isHolidayWeek(weekOfYear) ? 1 : 0,
      is_promo: isPromo,
      temperature: Math.round(temperature * 10) / 10,
      fuel_price: Math.round(fuelPrice * 10) / 10,
      unemployment: Math.round(unemployment * 10) / 10,
    });
  }

  return data;
}

// Generate all mart data on module load
export const ALL_DATA = MARTS.map(mart => generateMartData(mart));

// Helper to get data for a specific mart
export function getMartData(martId: number): SalesRecord[] {
  return ALL_DATA[martId - 1] || [];
}

// Helper to get all data
export function getAllMartData(): SalesRecord[][] {
  return ALL_DATA;
}
