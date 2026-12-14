/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { FormCheckSection } from './components/FormCheckSection';
import { RacePrepSection } from './components/RacePrepSection';
import { AdaptivePlanSection } from './components/AdaptivePlanSection';
import { PricingSection } from './components/PricingSection';
import { Footer } from './components/Footer';
import { UKRAINIAN_RACES } from './data/races';
import { FormAnalysisResult, TrainingPlan, UkrainianRace } from './types';

const STORAGE_KEYS = {
  history: 'krok_form_history_v1',
  raceId: 'krok_selected_race_v1',
  plan: 'krok_training_plan_v1',
  trial: 'krok_trial_active_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [formHistory, setFormHistory] = useState<FormAnalysisResult[]>(() =>
    readStorage<FormAnalysisResult[]>(STORAGE_KEYS.history, [])
  );
  const [selectedRaceId, setSelectedRaceId] = useState<string>(() =>
    readStorage<string>(STORAGE_KEYS.raceId, UKRAINIAN_RACES[0].id)
  );
  const [trainingPlan, setTrainingPlan] = useState<TrainingPlan | null>(() =>
    readStorage<TrainingPlan | null>(STORAGE_KEYS.plan, null)
  );
  const [isTrialActive, setIsTrialActive] = useState<boolean>(() =>
    readStorage<boolean>(STORAGE_KEYS.trial, false)
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(formHistory));
    } catch {
      // Ignore storage quota errors
    }
  }, [formHistory]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.raceId, JSON.stringify(selectedRaceId));
    } catch {
      // Ignore storage quota errors
    }
  }, [selectedRaceId]);

  useEffect(() => {
    try {
      if (trainingPlan) {
        localStorage.setItem(STORAGE_KEYS.plan, JSON.stringify(trainingPlan));
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [trainingPlan]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.trial, JSON.stringify(isTrialActive));
    } catch {
      // Ignore storage quota errors
    }
  }, [isTrialActive]);

  const currentAnalysis =
    formHistory.length > 0 ? formHistory[formHistory.length - 1] : null;

  const selectedRace: UkrainianRace =
    UKRAINIAN_RACES.find((r) => r.id === selectedRaceId) || UKRAINIAN_RACES[0];

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleAnalysisComplete = (result: FormAnalysisResult) => {
    setFormHistory((prev) => [...prev, result]);
  };

  const handlePlanGenerated = (plan: TrainingPlan) => {
    setTrainingPlan(plan);
    setTimeout(() => scrollToSection('plan'), 120);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] text-zinc-900">
      <Navbar onStartCheck={() => scrollToSection('form-check')} />
      <main className="flex-1">
        <HeroSection onStartCheck={() => scrollToSection('form-check')} />
        <FormCheckSection
          analysis={currentAnalysis}
          history={formHistory}
          selectedRaceName={selectedRace.name}
          onAnalysisComplete={handleAnalysisComplete}
          onProceedToRace={() => scrollToSection('races')}
        />
        <RacePrepSection
          selectedRace={selectedRace}
          onSelectRace={(race) => setSelectedRaceId(race.id)}
          formAnalysis={currentAnalysis}
          onPlanGenerated={handlePlanGenerated}
        />
        <AdaptivePlanSection
          plan={trainingPlan}
          formAnalysis={currentAnalysis}
          onUpdatePlan={setTrainingPlan}
          onTriggerRecheck={() => scrollToSection('form-check')}
          onScrollToRaces={() => scrollToSection('races')}
        />
        <PricingSection
          isTrialActive={isTrialActive}
          onActivateTrial={() => {
            setIsTrialActive(true);
            scrollToSection('races');
          }}
        />
      </main>
      <Footer />
    </div>
  );
}
