# BreatheWise — Intelligent Air Quality & Healthy Living Assistant

**BreatheWise** is a full-stack environmental intelligence platform built for **Challenge 6: Urban Air Quality Assistant**. It helps families and urban communities navigate severe winter smog episodes, understand hyper-local pollution patterns, plan lower-exposure daily routines, optimize indoor air quality, and track sustainable lifestyle habits.

---

## 1. Chosen Vertical

**Environmental Technology & Healthy Urban Living (Family Air Quality Advisory)**

During winter temperature inversions and peak urban traffic periods, families often face high PM2.5 and NO2 levels with little actionable guidance beyond a single city-wide AQI number. BreatheWise bridges the gap between raw atmospheric telemetry and everyday household decisions—translating live pollutant data into concrete timing for outdoor play, commuting, window ventilation, and indoor filtration.

---

## 2. Approach and Logic

BreatheWise is built around four core design and engineering principles:

1. **Data Integrity & Transparency First**
   - Live environmental data comes directly from the **Open-Meteo Air Quality**, **Open-Meteo Weather Forecast**, and **Open-Meteo Geocoding** APIs.
   - The system explicitly distinguishes between **assimilated/historical observations**, **atmospheric forecasts**, **modeled CO2 estimates**, and **sample demonstration community data**.
   - Unavailable pollutant parameters remain `null` and render as `Unavailable` rather than being interpolated or fabricated.

2. **Grounded GenAI Reasoning (Server-Side Gemini)**
   - Both the **BreatheWise AI** conversational advisor and the **Personalized Daily Routine Generator** run on the Express backend using `@google/genai` (`gemini-4-hydrogen`) with strict `responseSchema` JSON outputs.
   - Every prompt injects the user's current Open-Meteo pollutant readings, weather dispersion context (temperature, humidity, wind speed), 24-hour forecast windows, and household profile (household size, children/older adults, sensitivity, commute mode, work/school hours).
   - System instructions enforce non-diagnostic precautionary guidance and forbid inventing location readings not present in the live context payload.

3. **Spatial Regional Awareness with D3.js**
   - Because air quality varies across urban corridors, the dashboard includes a lightweight, interactive **D3.js Regional Hotspot Map** (`d3.geoAzimuthalEquidistant` + `d3.zoom`).
   - Rather than displaying static pins, the backend samples a **13-point concentric radial grid** (center + 4 inner cardinal points + 8 outer ring bearings across `60 km`, `120 km`, or `200 km` radii) in a single batched Open-Meteo query.
   - High-risk hotspots emit subtle SVG pulse rings (`prefers-reduced-motion` compliant), and users can pan, zoom, switch pollutant layers (`US AQI`, `PM2.5`, `PM10`, `NO2`), or switch the full dashboard to any regional hotspot coordinate.

4. **Actionable Household Modules**
   - **Indoor Air Optimizer**: Links window-ventilation timing directly to live outdoor AQI and wind speed, provides room-by-room playbooks (`Bedroom`, `Kitchen`, `Living Room`, `Children's Study`), includes a room-volume CADR purifier sizing calculator, and tracks HEPA/pre-filter maintenance dates.
   - **Sustainable Impact Tracker**: Logs low-emission trips and home energy habits, calculating estimated CO2 avoided with 7-day Recharts visualizations.
   - **Community Awareness**: Provides filterable neighborhood pollution-prevention challenges and educational guides.

---

## 3. How the Solution Works

### Architecture Overview

- **Frontend**: React 19, TypeScript, Tailwind CSS v4 (with Light/Dark `.dark` theme toggle), Motion, Lucide React icons, **Recharts** (hourly/daily AQI and CO2 charts), and **D3.js** (interactive regional hotspot map).
- **Backend (`server.ts`)**: Express server that validates inputs, manages TTL-cached Open-Meteo requests, executes all Gemini API calls server-side (`process.env.GEMINI_API_KEY`), and serves Vite middlewares in development or compiled `dist/` assets in production.

### Project Structure

```text
├── server.ts                          # Express server + API routes + Vite middleware
├── src/
│   ├── App.tsx                        # Root shell, navigation, theme persistence, toast system
│   ├── index.css                      # Tailwind v4 configuration, typography, hotspot pulse keyframes
│   ├── types/breathewise.ts           # Shared TypeScript domain interfaces
│   ├── utils/aqi.ts                   # US EPA AQI categories, trend calculation, CO2 factors
│   ├── services/api.ts                # Frontend API client (separated from UI components)
│   ├── hooks/
│   │   ├── useAirQuality.ts           # Location state, Open-Meteo sync, permission-based geolocation
│   │   └── useLocalStorage.ts         # Persistent household preferences, logs, and reminders
│   ├── server/
│   │   ├── cache.ts                   # Bounded in-memory TTL cache
│   │   ├── openMeteo.ts               # Open-Meteo Geocoding, Air Quality, Weather, & 13-point grid
│   │   └── gemini.ts                  # Gemini 4 Hydrogen structured AI chat & routine generation
│   ├── components/
│   │   ├── LocationSelector.tsx       # City autocomplete search + optional browser geolocation
│   │   ├── ParticleField.tsx          # Reduced-motion-safe ambient hero particle canvas
│   │   ├── RegionalHotspotMap.tsx     # D3.js azimuthal hotspot radar with zoom/pan & pulse rings
│   │   └── Toast.tsx                  # Accessible status notifications
│   ├── pages/
│   │   ├── LandingPage.tsx            # Hero with live AQI preview, problem breakdown, solution grid
│   │   ├── AirQualityDashboard.tsx    # Live pollutants, D3 regional map, Recharts hourly/daily views
│   │   ├── AiAssistantPage.tsx        # BreatheWise AI conversational environmental advisor
│   │   ├── DailyRoutinePage.tsx       # AI-powered Morning-to-Night schedule generator
│   │   ├── IndoorAirPage.tsx          # Room-by-room guide, CADR calculator, filter tracker
│   │   ├── ImpactTrackerPage.tsx      # Sustainable trip logger & estimated CO2 charts
│   │   └── CommunityPage.tsx          # Community challenges & environmental literacy guides
│   └── tests/breathewise.test.ts      # Unit tests for AQI logic, trends, cache, and regional grid
```

### Server API Endpoints

- `GET /api/health` — Service health check.
- `GET /api/geocode?q=<city>` — Proxies Open-Meteo Geocoding API (30-minute cache).
- `GET /api/air-quality?lat=<lat>&lon=<lon>&timezone=<tz>` — Fetches live AQI, 6 pollutants, 6-day hourly/daily history & forecast, and current weather (5-minute cache).
- `GET /api/air-quality/regional?lat=<lat>&lon=<lon>&radiusKm=<60|120|200>` — Queries Open-Meteo across 13 concentric regional points in one batch request (5-minute cache).
- `POST /api/ai/chat` — Sends question, conversation history, live environmental context, and household profile to `gemini-4-hydrogen` and returns structured advice.
- `POST /api/ai/routine` — Generates a customized Morning-to-Night schedule grounded in today's hourly forecast windows.

### Running & Testing Locally

1. **Environment Variables** (see `.env.example`):
   - `GEMINI_API_KEY` — Required on the server for BreatheWise AI chat and daily routine generation.
2. **Commands**:
   - `npm run dev` — Start the full-stack Express + Vite dev server on port `3000`.
   - `npm run build` — Build the production frontend bundle into `dist/`.
   - `npm run lint` — Run TypeScript type-checking (`tsc --noEmit`).
   - `npm test` — Run unit tests (`tsx --test src/tests/*.test.ts`).

---

## 4. Assumptions Made

1. **Atmospheric Model Data vs. Physical Neighborhood Sensors**: Open-Meteo Air Quality relies on CAMS and regional atmospheric assimilation/forecast models. While reliable for city and regional trends, street-level micro-spikes (e.g., directly beside an idling bus or construction site) may differ from gridded model resolution.
2. **No Connected Indoor Sensors**: Without an integrated physical indoor PM2.5/CO2 monitor, BreatheWise never claims to measure indoor AQI. Indoor recommendations are heuristic best practices driven by outdoor AQI, wind dispersion, and building hygiene.
3. **Estimated CO2 Savings Methodology**: The Sustainable Impact Tracker estimates avoided CO2 using standard average passenger-vehicle emission factors (e.g., `~0.21 kg CO2/km` avoided for walking/cycling vs. solo driving). These estimates do not claim to produce a measurable individual reduction in city-wide AQI.
4. **Community Challenge Metrics**: Because live municipal neighborhood challenge feeds are external to Open-Meteo, the Community page clearly labels its participant counts as sample demonstration data.
5. **Non-Clinical Advisory Scope**: All AI responses and risk indicators provide precautionary environmental guidance only—not medical diagnoses or treatment—and advise following official local public health advisories during severe pollution episodes.
6. **Guest-First Local Persistence**: User preferences, household profile settings, filter maintenance dates, sustainability logs, and theme selection persist locally in `localStorage` without requiring account registration.
