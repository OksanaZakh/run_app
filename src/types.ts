export type RaceCategory = 'road' | 'trail';

export interface UkrainianRace {
  id: string;
  name: string;
  city: string;
  region: string;
  category: RaceCategory;
  dateLabel: string;
  weeksToRace: number;
  distanceKm: number;
  elevationGainM: number;
  surface: string;
  keyChallenge: string;
  imageUrl: string;
  elevationProfile: number[];
}

export interface FormFinding {
  title: string;
  status: 'attention' | 'moderate' | 'good';
  observation: string;
  risk: string;
  cue: string;
  drillTitle: string;
  drillPrescription: string;
}

export interface FormAnalysisResult {
  id: string;
  createdAt: string;
  isRecheck?: boolean;
  summary: string;
  estimatedCadence: number;
  groundContactImpression: string;
  trunkLeanDeg: number;
  kneeRiskLabel: string;
  shareQuote: string;
  recheckProgressNote?: string;
  findings: FormFinding[];
}

export interface PlanPhase {
  name: string;
  weeksRange: string;
  focus: string;
}

export interface WorkoutDay {
  day: string;
  type: 'run' | 'strength' | 'long' | 'recovery';
  title: string;
  duration: string;
  distanceKm: number;
  intensity: string;
  purpose: string;
  targetedDrills: string[];
  completed?: boolean;
}

export interface TrainingPlan {
  raceId: string;
  raceName: string;
  planWeeks: number;
  philosophy: string;
  targetWeeklyPeakKm: number;
  phases: PlanPhase[];
  currentWeek: WorkoutDay[];
  lastAdaptationNote?: string;
}
