# KROK: a personal running coach for Ukrainian races

A prototype web app that helps amateur runners prepare for a specific race in Ukraine, from a city half marathon in Kyiv to a trail race in the Carpathians. It uses Gemini for three things: checking running form from a short video, building a training plan for the chosen race, and changing the plan when life gets in the way.

The UI is in Ukrainian, because the target users are Ukrainian runners.

## What it does

- **Form check from a 10-second video.** The runner uploads a short clip, and the model gives feedback on technique (cadence, posture, foot strike, arm swing) with simple drills to fix the main issues. A history of checks is kept, so progress is visible.
- **A plan for a real race.** The runner picks a race from a list of Ukrainian road and trail events (distance, elevation, surface, the hardest part of the course) and gets an 8 to 16 week plan built for that course, not a generic one.
- **Instant rescheduling.** If a runner misses a workout, is ill or travels, the app adapts the current week instead of breaking the whole plan.
- **Pricing page** with a trial and prices in UAH or USD, to test the idea as a product.

## How it is built

- React 19 + Vite + Tailwind on the front end, a small Express server (`server.ts`) on the back end.
- Three server endpoints: `/api/analyze-form`, `/api/generate-plan`, `/api/adapt-week`. All Gemini calls run on the server through `@google/genai`, so the API key never reaches the browser.
- Structured output with JSON response schemas, so the UI always gets a plan it can render.
- Clear error messages for missing keys, rate limits and access errors.
- State (plan, selected race, form check history) is kept in the browser (localStorage).

The first version was generated with Google AI Studio and then refined by hand: race data, plan logic and screens. It is also a quick prototype for a larger mobile fitness app I am designing.

## Run locally

Prerequisites: Node.js 22+

```bash
npm install
cp .env.example .env.local   # then set GEMINI_API_KEY
npm run dev                  # http://localhost:3000
```

## Next steps

- A native mobile client (Kotlin Multiplatform) with on-device processing of the video where possible
- Sync with Strava or Garmin to adapt the plan from real workouts
- Accounts and a backend instead of localStorage
