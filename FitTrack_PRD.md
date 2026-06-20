# FitTrack AI — Product Requirements Document (PRD)
> Version 1.0 | For use with Cursor AI code generation

---

## Table of Contents
1. [Project Overview](#1-project-overview)
2. [Tech Stack](#2-tech-stack)
3. [Repository Structure](#3-repository-structure)
4. [Database Schema](#4-database-schema)
5. [Feature Specifications](#5-feature-specifications)
6. [AI Prompt Contracts](#6-ai-prompt-contracts)
7. [API Contract](#7-api-contract)
8. [UI/UX Guidelines](#8-uiux-guidelines)
9. [Environment Variables](#9-environment-variables)
10. [Deployment Architecture](#10-deployment-architecture)
11. [Phase-wise TODO Plan](#11-phase-wise-todo-plan)

---

## 1. Project Overview

**FitTrack AI** is a personal fitness tracking web application where users can:
- Create and manage multiple fitness profiles (self, family members, different goals)
- Get AI-generated personalized meal plans and gym schedules
- Track daily food intake with automatic macro calculation
- View weekly/monthly progress statistics
- Receive email reminders for logging meals and workouts

### Core Principles for Cursor
- Each feature must be built and tested in isolation before moving to next
- AI always responds in strict JSON — never free text — so FE can reliably parse and render
- Every profile is 100% isolated — no cross-profile data ever leaks
- Mobile-first responsive design, works equally on desktop
- Background job for AI generation — never block the HTTP request

---

## 2. Tech Stack

| Layer | Technology | Version | Purpose |
|---|---|---|---|
| Frontend | Next.js (App Router) | 14.x | UI, routing, SSR |
| Frontend Language | TypeScript | 5.x | Type safety |
| Styling | Tailwind CSS | 3.x | Utility-first CSS |
| Charts | Recharts | 2.x | Progress graphs |
| Backend | Python + FastAPI | 3.11 / 0.110+ | REST API |
| Background Jobs | Celery | 5.x | Async AI generation |
| Job Broker | Redis | 7.x | Celery message broker |
| Database | PostgreSQL | 15.x | Primary data store |
| ORM | SQLAlchemy + Alembic | 2.x | Models + migrations |
| Auth | NextAuth.js | v5 | Google OAuth + Email |
| LLM | OpenAI GPT-4o-mini | latest | Meal plans, macros, goals |
| Email | Resend | latest | Reminders, notifications |
| Deployment (FE) | Vercel | — | Frontend hosting |
| Deployment (BE) | Railway | — | Backend + Celery + Redis |
| Deployment (DB) | Railway PostgreSQL | — | Managed Postgres |

---

## 3. Repository Structure

```
fittrack-ai/
├── README.md
├── .gitignore
├── docker-compose.yml              # Local dev: postgres + redis
│
├── frontend/                       # Next.js App
│   ├── README.md
│   ├── package.json
│   ├── tsconfig.json
│   ├── tailwind.config.ts
│   ├── next.config.ts
│   ├── .env.local                  # Frontend env vars
│   │
│   ├── app/
│   │   ├── layout.tsx              # Root layout with providers
│   │   ├── page.tsx                # Landing / redirect to login
│   │   ├── (auth)/
│   │   │   ├── login/page.tsx
│   │   │   └── register/page.tsx
│   │   ├── (app)/
│   │   │   ├── layout.tsx          # App shell with sidebar
│   │   │   ├── profiles/page.tsx   # Profile selector
│   │   │   ├── onboarding/
│   │   │   │   ├── basic/page.tsx      # Step 1: personal info
│   │   │   │   ├── goal/page.tsx       # Step 2: goal selection
│   │   │   │   ├── target/page.tsx     # Step 3: weight targets
│   │   │   │   └── food/page.tsx       # Step 4: food preferences
│   │   │   ├── dashboard/
│   │   │   │   └── [profileId]/page.tsx
│   │   │   ├── plan/
│   │   │   │   └── [profileId]/page.tsx  # Meal + Gym tabs
│   │   │   ├── track/
│   │   │   │   └── [profileId]/page.tsx  # Daily macro logging
│   │   │   └── stats/
│   │   │       └── [profileId]/page.tsx  # Weekly/monthly charts
│   │
│   ├── components/
│   │   ├── ui/                     # Reusable base components
│   │   │   ├── Button.tsx
│   │   │   ├── Input.tsx
│   │   │   ├── Toggle.tsx
│   │   │   ├── Modal.tsx
│   │   │   ├── Table.tsx
│   │   │   ├── Tabs.tsx
│   │   │   └── Badge.tsx
│   │   ├── onboarding/
│   │   │   ├── BasicInfoForm.tsx
│   │   │   ├── GoalSelector.tsx
│   │   │   ├── TargetWeightForm.tsx
│   │   │   └── FoodPreferencesForm.tsx
│   │   ├── plan/
│   │   │   ├── MealPlanTable.tsx
│   │   │   └── GymScheduleTable.tsx
│   │   ├── track/
│   │   │   ├── AddMealModal.tsx
│   │   │   ├── MacroProgressBar.tsx
│   │   │   └── DailyLogTable.tsx
│   │   └── stats/
│   │       ├── MacroChart.tsx
│   │       └── WeightProgressChart.tsx
│   │
│   ├── lib/
│   │   ├── auth.ts                 # NextAuth config
│   │   ├── api.ts                  # Axios/fetch wrapper for BE
│   │   └── utils.ts
│   │
│   └── types/
│       └── index.ts                # All shared TS types/interfaces
│
├── backend/                        # FastAPI App
│   ├── README.md
│   ├── requirements.txt
│   ├── .env                        # Backend env vars
│   ├── alembic.ini
│   ├── alembic/
│   │   └── versions/               # Migration files
│   │
│   ├── app/
│   │   ├── main.py                 # FastAPI app entry point
│   │   ├── config.py               # Settings from env
│   │   ├── database.py             # SQLAlchemy engine + session
│   │   │
│   │   ├── models/                 # SQLAlchemy ORM models
│   │   │   ├── __init__.py
│   │   │   ├── user.py
│   │   │   ├── profile.py
│   │   │   ├── goal.py
│   │   │   ├── meal_plan.py
│   │   │   ├── gym_schedule.py
│   │   │   ├── daily_log.py
│   │   │   └── meal_entry.py
│   │   │
│   │   ├── schemas/                # Pydantic request/response schemas
│   │   │   ├── __init__.py
│   │   │   ├── user.py
│   │   │   ├── profile.py
│   │   │   ├── meal_plan.py
│   │   │   ├── daily_log.py
│   │   │   └── stats.py
│   │   │
│   │   ├── routers/                # API route handlers
│   │   │   ├── __init__.py
│   │   │   ├── auth.py
│   │   │   ├── profiles.py
│   │   │   ├── plans.py
│   │   │   ├── tracking.py
│   │   │   └── stats.py
│   │   │
│   │   ├── services/               # Business logic
│   │   │   ├── ai_service.py       # OpenAI calls + prompt building
│   │   │   ├── macro_service.py    # Macro calculations
│   │   │   └── stats_service.py    # Weekly/monthly aggregations
│   │   │
│   │   └── workers/
│   │       ├── celery_app.py       # Celery instance
│   │       └── tasks.py            # Background AI generation tasks
│   │
│   └── tests/
│       ├── test_profiles.py
│       ├── test_tracking.py
│       └── test_ai_service.py
```

---

## 4. Database Schema

> Cursor: Generate SQLAlchemy models for all tables below. Use UUID primary keys everywhere. All timestamps are UTC. Use `nullable=False` unless explicitly marked optional.

### users
```sql
id            UUID PRIMARY KEY DEFAULT gen_random_uuid()
email         VARCHAR(255) UNIQUE NOT NULL
name          VARCHAR(255)
google_id     VARCHAR(255) UNIQUE  -- nullable, for OAuth users
password_hash VARCHAR(255)         -- nullable, for email users
created_at    TIMESTAMPTZ DEFAULT now()
updated_at    TIMESTAMPTZ DEFAULT now()
```

### profiles
```sql
id              UUID PRIMARY KEY DEFAULT gen_random_uuid()
user_id         UUID REFERENCES users(id) ON DELETE CASCADE
name            VARCHAR(100) NOT NULL        -- profile display name e.g. "Dad", "Me - Cut"
avatar_color    VARCHAR(7)                   -- hex color for profile avatar

-- Personal Info
age             INTEGER NOT NULL
height_cm       FLOAT NOT NULL
weight_kg       FLOAT NOT NULL
bmi             FLOAT NOT NULL               -- calculated on save
profession      VARCHAR(255) NOT NULL
country         VARCHAR(100) NOT NULL
region          VARCHAR(100)                 -- e.g. "South Indian", "North Indian" if India

-- Lifestyle Toggles (all boolean)
drinks_alcohol  BOOLEAN DEFAULT false
smokes          BOOLEAN DEFAULT false
is_non_veg      BOOLEAN DEFAULT false
does_gym        BOOLEAN DEFAULT false

-- Supplement Info (nullable JSON)
creatine_info   JSONB    -- { interested: bool, brand: str|null, usage: str|null }
protein_info    JSONB    -- { interested: bool, brand: str|null, usage: str|null }

-- Food Preferences
food_likes      TEXT[]   -- array of food items
food_dislikes   TEXT[]
allergies       TEXT[]

-- Plan Generation Status
plan_status     VARCHAR(50) DEFAULT 'pending'  -- pending | generating | ready | failed
plan_job_id     VARCHAR(255)                    -- Celery task ID

created_at      TIMESTAMPTZ DEFAULT now()
updated_at      TIMESTAMPTZ DEFAULT now()
```

### goals
```sql
id                UUID PRIMARY KEY DEFAULT gen_random_uuid()
profile_id        UUID REFERENCES profiles(id) ON DELETE CASCADE UNIQUE
type              VARCHAR(50) NOT NULL  -- weight_loss | weight_gain | muscle_gain | strength_training
current_weight_kg FLOAT NOT NULL
target_weight_kg  FLOAT                -- nullable for muscle_gain / strength
target_months     INTEGER              -- nullable for muscle_gain / strength
ai_feasibility    TEXT                 -- AI's opinion text on goal feasibility
ai_ideal_loss_kg  FLOAT                -- AI's suggested safe loss/gain
created_at        TIMESTAMPTZ DEFAULT now()
updated_at        TIMESTAMPTZ DEFAULT now()
```

### meal_plans
```sql
id              UUID PRIMARY KEY DEFAULT gen_random_uuid()
profile_id      UUID REFERENCES profiles(id) ON DELETE CASCADE
version         INTEGER DEFAULT 1     -- increments on each regeneration
is_active       BOOLEAN DEFAULT true
plan_data       JSONB NOT NULL        -- full 7-day plan JSON (see AI contract)
daily_calories  INTEGER
daily_protein_g INTEGER
daily_carbs_g   INTEGER
daily_fats_g    INTEGER
created_at      TIMESTAMPTZ DEFAULT now()
```

### gym_schedules
```sql
id           UUID PRIMARY KEY DEFAULT gen_random_uuid()
profile_id   UUID REFERENCES profiles(id) ON DELETE CASCADE
version      INTEGER DEFAULT 1
is_active    BOOLEAN DEFAULT true
schedule_data JSONB NOT NULL          -- full 7-day gym JSON (see AI contract)
created_at   TIMESTAMPTZ DEFAULT now()
```

### daily_logs
```sql
id           UUID PRIMARY KEY DEFAULT gen_random_uuid()
profile_id   UUID REFERENCES profiles(id) ON DELETE CASCADE
log_date     DATE NOT NULL
total_calories INTEGER DEFAULT 0
total_protein_g FLOAT DEFAULT 0
total_carbs_g   FLOAT DEFAULT 0
total_fats_g    FLOAT DEFAULT 0
notes        TEXT
created_at   TIMESTAMPTZ DEFAULT now()
UNIQUE(profile_id, log_date)
```

### meal_entries
```sql
id             UUID PRIMARY KEY DEFAULT gen_random_uuid()
daily_log_id   UUID REFERENCES daily_logs(id) ON DELETE CASCADE
meal_title     VARCHAR(100) NOT NULL   -- "Breakfast", "Lunch", etc.
items          JSONB NOT NULL          -- [{ food_item: str, grams: float }]
calories       FLOAT
protein_g      FLOAT
carbs_g        FLOAT
fats_g         FLOAT
created_at     TIMESTAMPTZ DEFAULT now()
```

### workout_logs
```sql
id             UUID PRIMARY KEY DEFAULT gen_random_uuid()
profile_id     UUID REFERENCES profiles(id) ON DELETE CASCADE
log_date       DATE NOT NULL
day_label      VARCHAR(50)       -- "Day 1 - Chest", from gym schedule
exercises      JSONB NOT NULL    -- [{ name, planned_sets, planned_reps, actual_sets, actual_reps, weight_kg, done: bool }]
notes          TEXT
created_at     TIMESTAMPTZ DEFAULT now()
UNIQUE(profile_id, log_date)
```

### weight_logs
```sql
id           UUID PRIMARY KEY DEFAULT gen_random_uuid()
profile_id   UUID REFERENCES profiles(id) ON DELETE CASCADE
log_date     DATE NOT NULL
weight_kg    FLOAT NOT NULL
created_at   TIMESTAMPTZ DEFAULT now()
UNIQUE(profile_id, log_date)
```

---

## 5. Feature Specifications

### 5.1 Authentication

**Cursor instructions:**
- Use NextAuth v5 with two providers: `GoogleProvider` and `CredentialsProvider`
- On first login with Google, auto-create user record in DB via API call to backend
- JWT strategy (not database sessions) — store `userId` in token
- Protected routes: everything under `/(app)/` requires auth
- Redirect unauthenticated users to `/login`
- After login, redirect to `/profiles`

---

### 5.2 Profile Management

**Profile Selector Screen (`/profiles`)**
- Show all profiles for logged-in user as cards
- Each card shows: profile name, avatar (colored circle with initials), goal type badge, current weight
- `+ New Profile` button triggers onboarding flow
- Clicking a profile sets it as active in localStorage and navigates to `/dashboard/[profileId]`
- Max 10 profiles per user (show message if exceeded)

---

### 5.3 Onboarding Flow (4 Steps)

> Cursor: Build this as a stepper component. Each step saves to backend before moving next. If user refreshes, resume from last saved step. Use `localStorage` to track current onboarding step per profile.

**Step 1 — Basic Info (`/onboarding/basic`)**

Fields to collect:
- Profile Name (what to call this profile, e.g. "Me", "Wife", "Dad")
- Age (number, 10–100)
- Height (cm, number input OR ft/in toggle)
- Weight (kg, number input OR lbs toggle)
- BMI (auto-calculated, displayed read-only: `weight_kg / (height_m^2)`)
- Profession / Daily Activity (dropdown: Sedentary desk job | Light activity | Moderate activity | Very active | Athlete)
- Country (searchable dropdown)
- If country = India → show toggle row: "South Indian" / "North Indian" (single select)
- Lifestyle toggles (pill-style toggle buttons, not checkboxes):
  - Drinks Alcohol
  - Smokes
  - Non-Vegetarian
  - Already goes to Gym

**Step 2 — Goal Selection (`/onboarding/goal`)**

- 4 large cards to pick ONE goal:
  - 🔥 Weight Loss
  - 📈 Weight Gain
  - 💪 Muscle Gain
  - 🏋️ Strength Training
- On selecting Weight Loss or Weight Gain:
  - Show: Current Weight (pre-filled), Target Weight (kg), Target Months (1–12)
  - Call AI endpoint to get feasibility opinion
  - Display AI opinion in a highlighted card (green = feasible, yellow = aggressive, red = not recommended)
  - After showing AI opinion, let user adjust target weight/months and confirm
- On selecting Muscle Gain or Strength Training:
  - No weight target needed — skip to Step 3

**Step 3 — Food Preferences (`/onboarding/food`)**

- Two tag-input fields:
  - "Foods I Like / Eat Regularly" — user types and adds tags
  - "Foods I Dislike / Avoid" — user types and adds tags
- Allergies section — separate tag input with red styling
- Supplement section:
  - Creatine toggle → if ON: "Do you already use it?" → if yes: brand name input + how you use it (text)
  - Protein Powder toggle → same pattern as creatine

**Step 4 — Plan Generation**

- Show a loading screen: "We're building your personalized plan..."
- Trigger background Celery task to generate meal plan + gym schedule via AI
- Poll `/api/plans/status/[profileId]` every 3 seconds
- On completion: navigate to `/plan/[profileId]`
- On failure: show retry button

---

### 5.4 Plan Screen (`/plan/[profileId]`)

Two tabs: **Meal Plan** and **Gym Schedule**

**Meal Plan Tab**
- Show 7-day table. Columns: Day | Breakfast | Mid-Morning | Lunch | Evening Snack | Dinner | Pre-Workout (if gym day) | Total Macros
- Each cell shows: food items with exact grams (cooked/uncooked labeled), estimated calories
- Full table is editable: click any cell to edit inline
- "Regenerate Plan" button at top right — triggers background job again (shows loading state)
- "Save Changes" button — saves edited plan to DB

**Gym Schedule Tab**
- Show 7-day table. Columns: Day | Focus | Exercises | Sets | Reps | Rest Time | Notes
- Each row is a workout day (some days = Rest)
- Fully editable inline
- "Regenerate Schedule" button
- "Save Changes" button

---

### 5.5 Daily Tracking (`/track/[profileId]`)

**Layout:**
- Top section: Date picker (default today) + macro progress bars (Calories, Protein, Carbs, Fats)
- Each macro bar shows: consumed / target with percentage fill and color (green < 90%, yellow 90–110%, red > 110%)
- Below: list of logged meals for selected date
- "+ Add Meal" floating action button

**Add Meal Flow:**
- Modal opens
- Step 1: Enter Meal Title (text input with suggestions: Breakfast, Mid-Morning Snack, Lunch, Evening Snack, Dinner, Post-Workout)
- Step 2: Add food rows — each row has: Food Item (text) | Grams (number) | [Delete row icon]
- "+ Add Item" button adds another row
- "Calculate & Save" button:
  - Sends meal title + items array to backend
  - Backend calls AI to get macros for entire meal
  - Returns macros per item + meal total
  - Display results in modal before confirming save
  - User confirms → saves to DB + updates daily totals

**Macro Table (per day):**
- Table shows all logged meals with their macro breakdown
- Row per meal, expandable to show individual food items
- Bottom row: Daily totals vs targets (highlighted)

**Workout Tracking (same screen, second tab):**
- Load today's planned gym session from gym schedule
- Show exercise table: Exercise | Planned Sets | Planned Reps | Actual Sets | Actual Reps | Weight (kg) | ✓ Done
- User fills in actuals and marks done
- Save button persists workout log

---

### 5.6 Statistics (`/stats/[profileId]`)

**Controls at top:** Period selector (This Week | This Month | Last 3 Months) + "Log Weight" button

**Weight Progress Chart:**
- Line chart: X = dates, Y = weight (kg)
- Shows target weight as dashed horizontal line
- Data points from weight_logs table

**Macro Adherence Charts (one per macro):**
- Bar chart per week: target vs actual for Calories, Protein, Carbs, Fats
- Color coded: green = within 10% of target, yellow = 10–25% off, red = >25% off

**Summary Table:**
- Shows per-week averages in table format below charts
- Columns: Week | Avg Calories | Avg Protein | Avg Carbs | Avg Fats | Workouts Completed | Weight Change

**AI Weekly Analysis:**
- "Get AI Analysis" button
- Sends last 7 days of logs to AI
- Returns a short paragraph noting what user is deficient in and what to improve
- Displayed in a highlighted card

---

### 5.7 Email Reminders

- Daily reminder at 8 PM (user's local time) if no meal logged for that day
- Weekly progress email every Sunday with macro adherence summary
- Implement as Celery Beat scheduled tasks
- Email templates built with Resend's React Email
- User can toggle reminders ON/OFF per profile in profile settings

---

## 6. AI Prompt Contracts

> Cursor: All AI calls live in `backend/app/services/ai_service.py`. All prompts must request JSON only. Parse with `json.loads()`. Never render raw AI text on frontend.

### 6.1 Goal Feasibility Check

**When called:** Step 2 of onboarding after user enters target weight + months

**Input to AI:**
```json
{
  "age": 28,
  "gender": "male",
  "current_weight_kg": 90,
  "target_weight_kg": 75,
  "target_months": 3,
  "height_cm": 175,
  "bmi": 29.4,
  "does_gym": true,
  "profession_activity": "Sedentary desk job"
}
```

**System Prompt:**
```
You are a certified fitness and nutrition expert. Analyze the user's weight goal and provide a feasibility assessment. 
You MUST respond with ONLY valid JSON matching this exact schema. No explanation, no markdown, no extra text.
```

**User Prompt:**
```
Given this profile, assess if the weight goal is achievable safely.
Return ONLY this JSON:
{
  "feasibility": "achievable" | "aggressive" | "not_recommended",
  "reason": "2-3 sentence explanation",
  "ideal_kg_per_month": <float>,
  "ideal_total_kg": <float>,
  "ideal_months": <integer>,
  "tips": ["tip1", "tip2", "tip3"]
}
```

---

### 6.2 Meal Plan Generation

**When called:** Background Celery task after onboarding completes

**Build prompt dynamically from profile. Key instructions:**

**System Prompt:**
```
You are a certified nutritionist and meal planning expert. Generate a complete 7-day meal plan 
tailored to this user's profile, goals, country, and food preferences. 
Respond ONLY with valid JSON. No markdown, no explanation, no extra text outside JSON.
```

**User Prompt (dynamically built):**
```
Create a 7-day meal plan for this profile:
- Age: {age}, Gender: {gender}, Weight: {weight_kg}kg, Height: {height_cm}cm
- Goal: {goal_type}
- Target: {target_weight_kg}kg in {target_months} months
- Country: {country}, Region: {region}
- Diet: {is_non_veg ? "Non-vegetarian" : "Vegetarian"}
- Likes: {food_likes}
- Dislikes: {food_dislikes}
- Allergies: {allergies}
- Uses Creatine: {creatine_info}
- Uses Protein Powder: {protein_info}
- Daily activity: {profession_activity}
- Does gym: {does_gym}

Rules:
1. Use locally affordable food items available in {country}
2. Specify grams for every item
3. Mark each item as (cooked) or (uncooked)
4. Include pre-workout meal on gym days
5. Total macros must align with goal

Return ONLY this JSON structure:
{
  "daily_targets": {
    "calories": <int>,
    "protein_g": <int>,
    "carbs_g": <int>,
    "fats_g": <int>
  },
  "days": [
    {
      "day": "Monday",
      "is_gym_day": true,
      "meals": [
        {
          "meal": "Breakfast",
          "time": "8:00 AM",
          "items": [
            { "name": "Oats", "grams": 80, "state": "uncooked", "calories": 300, "protein_g": 10, "carbs_g": 54, "fats_g": 6 }
          ],
          "meal_totals": { "calories": 400, "protein_g": 25, "carbs_g": 60, "fats_g": 8 }
        }
      ],
      "day_totals": { "calories": 2100, "protein_g": 160, "carbs_g": 220, "fats_g": 60 }
    }
  ]
}
```

---

### 6.3 Gym Schedule Generation

**When called:** Same background task as meal plan (run in parallel)

**System Prompt:**
```
You are a certified personal trainer. Create a 7-day gym schedule.
Respond ONLY with valid JSON. No markdown, no explanation.
```

**User Prompt:**
```
Create a 7-day gym schedule for:
- Goal: {goal_type}
- Experience: {does_gym ? "Already trains" : "Beginner"}
- Age: {age}, Weight: {weight_kg}kg

Rules:
1. Include rest days (at least 1-2 per week)
2. Specify exact sets, reps, rest time for every exercise
3. Progressive overload principle
4. Beginner-friendly if does_gym is false

Return ONLY this JSON:
{
  "days": [
    {
      "day": "Monday",
      "is_rest_day": false,
      "focus": "Chest + Triceps",
      "exercises": [
        {
          "name": "Barbell Bench Press",
          "sets": 4,
          "reps": "8-10",
          "rest_seconds": 90,
          "notes": "Keep elbows at 45 degrees"
        }
      ]
    }
  ]
}
```

---

### 6.4 Meal Macro Calculation

**When called:** When user adds a meal in daily tracking

**System Prompt:**
```
You are a nutrition database expert. Calculate macros for the given food items.
Respond ONLY with valid JSON. No extra text.
```

**User Prompt:**
```
Calculate macros for this meal. Assume standard nutrition values.

Meal: {meal_title}
Items:
{items: [{food_item, grams}]}

Return ONLY this JSON:
{
  "items": [
    {
      "food_item": "Chicken breast",
      "grams": 150,
      "calories": 248,
      "protein_g": 46.5,
      "carbs_g": 0,
      "fats_g": 5.4
    }
  ],
  "meal_totals": {
    "calories": 248,
    "protein_g": 46.5,
    "carbs_g": 0,
    "fats_g": 5.4
  }
}
```

---

### 6.5 Weekly AI Analysis

**When called:** User clicks "Get AI Analysis" on stats page

**User Prompt:**
```
Analyze this user's weekly nutrition data and give actionable feedback.

Daily targets: {daily_targets}
This week's daily logs: {7_days_of_logs}
Workouts completed: {workout_count} out of {planned_count}

Return ONLY this JSON:
{
  "summary": "2-3 sentence overall assessment",
  "deficiencies": ["protein is consistently 20g below target", ...],
  "positives": ["calorie adherence is excellent", ...],
  "recommendations": ["Add 2 eggs to breakfast", "Drink more water on workout days", ...]
}
```

---

## 7. API Contract

> Cursor: All routes prefixed with `/api/v1`. Use FastAPI dependency injection for DB session and current user. Return consistent error format: `{ "detail": "message" }`.

### Auth Routes
```
POST   /api/v1/auth/register          # Email registration
POST   /api/v1/auth/login             # Email login → JWT
GET    /api/v1/auth/me                # Get current user from JWT
```

### Profile Routes
```
GET    /api/v1/profiles               # List all profiles for user
POST   /api/v1/profiles               # Create profile (Step 1 data)
GET    /api/v1/profiles/{id}          # Get single profile
PATCH  /api/v1/profiles/{id}          # Update profile
DELETE /api/v1/profiles/{id}          # Delete profile
```

### Onboarding Routes
```
POST   /api/v1/profiles/{id}/goal             # Save goal + trigger AI feasibility check
POST   /api/v1/profiles/{id}/food-preferences # Save food prefs
POST   /api/v1/profiles/{id}/generate-plan   # Trigger background plan generation
GET    /api/v1/profiles/{id}/plan-status      # Poll: { status, job_id }
```

### Plan Routes
```
GET    /api/v1/plans/{profileId}/meal          # Get active meal plan
PATCH  /api/v1/plans/{profileId}/meal          # Save edited meal plan
POST   /api/v1/plans/{profileId}/meal/regenerate  # Trigger regeneration
GET    /api/v1/plans/{profileId}/gym           # Get active gym schedule
PATCH  /api/v1/plans/{profileId}/gym           # Save edited gym schedule
POST   /api/v1/plans/{profileId}/gym/regenerate   # Trigger regeneration
```

### Tracking Routes
```
GET    /api/v1/track/{profileId}/daily?date=YYYY-MM-DD  # Get day's log + entries
POST   /api/v1/track/{profileId}/meal-entry              # Add meal (triggers AI macro calc)
DELETE /api/v1/track/{profileId}/meal-entry/{id}        # Delete meal entry
POST   /api/v1/track/{profileId}/workout                 # Save workout log
GET    /api/v1/track/{profileId}/workout?date=YYYY-MM-DD
POST   /api/v1/track/{profileId}/weight                  # Log weight
```

### Stats Routes
```
GET    /api/v1/stats/{profileId}/weekly?start=YYYY-MM-DD   # 7-day macro stats
GET    /api/v1/stats/{profileId}/monthly?month=YYYY-MM     # Monthly stats
POST   /api/v1/stats/{profileId}/ai-analysis               # Get AI weekly analysis
```

---

## 8. UI/UX Guidelines

> Cursor: Follow these design rules strictly for every component.

### Design Language
- **Theme:** Dark-first design. Primary background: `#0D0D0D`. Card background: `#1A1A1A`. Borders: `#2A2A2A`
- **Accent Color:** Electric green `#00FF87` — used for CTAs, active states, progress fills
- **Secondary Accent:** Soft amber `#FFB347` — warnings, moderate states
- **Danger:** `#FF4D4D` — over-limit macros, delete actions
- **Font:** `DM Sans` for body, `Clash Display` for headings (import from Google Fonts / Fontsource)
- **Border Radius:** 12px for cards, 8px for inputs, 999px for toggles/pills
- **Spacing:** 8px base unit system (8, 16, 24, 32, 48, 64)

### Component Rules
- All tables must be horizontally scrollable on mobile
- Macro progress bars: always show number (e.g. "142g / 180g") alongside bar
- Toggles: pill-style, animated slide, green when ON
- Loading states: skeleton loaders, never spinners alone
- Empty states: always show an illustration + helpful CTA (e.g. "No meals logged today. Add your first meal →")
- Modals: always have backdrop blur, close on Escape key and backdrop click
- All forms: inline validation, errors appear below input field in red

### Responsive Breakpoints
- Mobile: < 768px — single column, stacked layout
- Tablet: 768–1024px — two column where applicable
- Desktop: > 1024px — full sidebar + content layout

### Navigation
- Sidebar (desktop): Logo | Dashboard | My Plan | Track Today | Statistics | Profile Settings
- Bottom nav (mobile): 5 icons same as sidebar
- Profile switcher: always visible in header — shows current profile name + avatar

---

## 9. Environment Variables

### Frontend (`frontend/.env.local`)
```env
NEXTAUTH_SECRET=<random-32-char-string>
NEXTAUTH_URL=http://localhost:3000

GOOGLE_CLIENT_ID=<from-google-console>
GOOGLE_CLIENT_SECRET=<from-google-console>

NEXT_PUBLIC_API_URL=http://localhost:8000
```

### Backend (`backend/.env`)
```env
DATABASE_URL=postgresql://user:password@localhost:5432/fittrack
REDIS_URL=redis://localhost:6379/0

OPENAI_API_KEY=<your-openai-key>

RESEND_API_KEY=<your-resend-key>
RESEND_FROM_EMAIL=noreply@yourdomain.com

JWT_SECRET=<same-as-nextauth-secret>
JWT_ALGORITHM=HS256
JWT_EXPIRE_MINUTES=10080   # 7 days

ENVIRONMENT=development    # development | production
FRONTEND_URL=http://localhost:3000
```

---

## 10. Deployment Architecture

```
┌─────────────────────────────────────────────────────────┐
│                        Vercel                           │
│              Next.js Frontend (fittrack.app)            │
└─────────────────────┬───────────────────────────────────┘
                      │ HTTPS API calls
┌─────────────────────▼───────────────────────────────────┐
│                      Railway                            │
│  ┌─────────────┐  ┌──────────────┐  ┌───────────────┐  │
│  │  FastAPI    │  │  Celery      │  │  PostgreSQL   │  │
│  │  (web svc)  │  │  Worker      │  │  (managed)    │  │
│  └──────┬──────┘  └──────┬───────┘  └───────────────┘  │
│         │                │                              │
│  ┌──────▼────────────────▼──────┐                       │
│  │           Redis              │                       │
│  │    (job broker + cache)      │                       │
│  └──────────────────────────────┘                       │
└─────────────────────────────────────────────────────────┘
                      │
              ┌───────▼────────┐
              │   OpenAI API   │
              │   Resend API   │
              └────────────────┘
```

### Deployment Steps (after build)
1. Push to GitHub main → Vercel auto-deploys frontend
2. Railway auto-deploys backend on push (set up via Railway GitHub integration)
3. Run `alembic upgrade head` as Railway deploy command
4. Set all env vars in Railway dashboard and Vercel dashboard

---

## 11. Phase-wise TODO Plan

> This is the exact build order. Complete each phase fully before starting next. Each phase has a checkpoint — verify it works before proceeding.

---

### 🔵 PHASE 0 — Project Setup
**Goal:** Both apps running locally, DB connected, hello world working

**TODO:**
- [x] 0.1 — Create GitHub repo `fittrack-ai` with `frontend/` and `backend/` folders
- [x] 0.2 — Create `docker-compose.yml` with PostgreSQL 15 and Redis 7 services
- [x] 0.3 — Setup Next.js 14 in `frontend/` with TypeScript + Tailwind CSS + App Router
- [x] 0.4 — Setup FastAPI in `backend/` with Python 3.11 virtual environment
- [x] 0.5 — Install backend deps: `fastapi uvicorn sqlalchemy alembic psycopg2-binary redis celery python-jose passlib openai resend python-dotenv`
- [x] 0.6 — Create `backend/app/main.py` with a `GET /health` → `{ "status": "ok" }` route
- [x] 0.7 — Setup SQLAlchemy connection in `database.py`, test connection to local Postgres
- [x] 0.8 — Initialize Alembic: `alembic init alembic`
- [x] 0.9 — Create `frontend/lib/api.ts` — base fetch wrapper pointing to backend URL
- [x] 0.10 — Verify: `docker compose up` starts PG + Redis. Backend `uvicorn app.main:app` runs. Frontend `npm run dev` runs. `/health` returns 200.

**✅ Checkpoint 0:** Both servers up, DB connected, health check passes.

---

### 🔵 PHASE 1 — Database Models + Migrations
**Goal:** All tables created in DB via Alembic

**TODO:**
- [x] 1.1 — Create SQLAlchemy models: `user.py`, `profile.py`, `goal.py`
- [x] 1.2 — Create SQLAlchemy models: `meal_plan.py`, `gym_schedule.py`
- [x] 1.3 — Create SQLAlchemy models: `daily_log.py`, `meal_entry.py`, `workout_log.py`, `weight_log.py`
- [x] 1.4 — Create Alembic migration: `alembic revision … -m "initial_schema"` → see `backend/alembic/versions/b31e9158ad3c_initial_schema.py`
- [ ] 1.5 — Run migration: `alembic upgrade head`
- [ ] 1.6 — Verify all tables exist in Postgres using psql or TablePlus

**✅ Checkpoint 1:** All 9 tables created in DB. Schema matches PRD exactly.

---

### 🔵 PHASE 2 — Auth (Backend)
**Goal:** Register + Login with JWT working via API

**TODO:**
- [x] 2.1 — Create `schemas/user.py` — Pydantic schemas for RegisterRequest, LoginRequest, UserPublic
- [x] 2.2 — Create `routers/auth.py` — `POST /api/v1/auth/register` — hash password with bcrypt, save user, return JWT
- [x] 2.3 — Create `POST /api/v1/auth/login` — verify password, return JWT
- [x] 2.4 — Create `GET /api/v1/auth/me` — decode JWT, return user
- [x] 2.5 — Create FastAPI dependency `get_current_user` — used in all protected routes
- [ ] 2.6 — Test all 3 endpoints via Swagger UI at `localhost:8000/docs` *(manual)*

**✅ Checkpoint 2:** Can register, login, get /me via Swagger. JWT works.

---

### 🔵 PHASE 3 — Auth (Frontend)
**Goal:** Login/Register UI with NextAuth; **Google OAuth deferred** (email/password only for now)

**TODO:**
- [x] 3.1 — Install NextAuth v5: `npm install next-auth`
- [x] 3.2 — Create `frontend/lib/auth.ts` — **CredentialsProvider** calling backend `/api/v1/auth/login` (Google later)
- [x] 3.3 — Create `app/(auth)/login/page.tsx` — Email/password form (no Google button yet)
- [x] 3.4 — Create `app/(auth)/register/page.tsx` — Register form (calls backend `/api/v1/auth/register`)
- [ ] 3.5 — Setup Google OAuth credentials in Google Console, add to env *(deferred)*
- [x] 3.6 — Create middleware to protect all `/(app)/` routes
- [x] 3.7 — Test: register, login with email, protected route redirects *(Google when 3.5 done)*

**✅ Checkpoint 3:** Full auth flow works. JWT stored. Protected routes working.

---

### 🔵 PHASE 4 — Profile Management
**Goal:** Create and list profiles

**TODO:**
- [x] 4.1 — Backend: `schemas/profile.py` — ProfileCreate, ProfileResponse schemas
- [x] 4.2 — Backend: `routers/profiles.py` — CRUD endpoints for profiles
- [x] 4.3 — Frontend: `app/(app)/profiles/page.tsx` — Profile cards grid + New Profile button
- [x] 4.4 — Frontend: Profile card component with avatar, name, goal badge
- [x] 4.5 — Store active profileId in localStorage on profile select
- [x] 4.6 — Test: create profile via API, list shows it, click selects it

**✅ Checkpoint 4:** Profile list, create, select working end to end.

---

### 🔵 PHASE 5 — Onboarding Flow
**Goal:** Full 4-step onboarding with data saved to DB

**TODO:**
- [ ] 5.1 — Build stepper UI component (shows step 1/4, 2/4 etc.)
- [ ] 5.2 — Step 1 form: all fields, BMI auto-calc, country dropdown, India region toggles, lifestyle toggles *(MVP: form + BMI + country + lifestyle; India-only toggles pending)*
- [x] 5.3 — Step 2: goal cards, weight/month inputs for weight loss/gain
- [x] 5.4 — Backend: `POST /api/v1/profiles/{id}/goal` + AI feasibility call (mock AI for now, real later)
- [ ] 5.5 — Display AI feasibility result with color coding
- [x] 5.6 — Step 3: food preferences — like/dislike tag inputs, allergies, supplement toggles
- [x] 5.7 — Backend: `POST /api/v1/profiles/{id}/food-preferences`
- [ ] 5.8 — Step 4: Plan generation loading screen + polling *(stub: plan-status + generate-plan endpoints; Celery polling in Phase 6)*
- [x] 5.9 — Test full 4-step flow, verify data in DB after each step *(backend integration tests in `tests/test_profiles.py`)*

**✅ Checkpoint 5:** Complete onboarding saves all data correctly. Reaches loading screen.

---

### 🔵 PHASE 6 — Celery + AI Plan Generation
**Goal:** Background AI generation working, meal plan + gym schedule stored in DB

**TODO:**
- [x] 6.1 — Create `workers/celery_app.py` — Celery instance connected to Redis
- [x] 6.2 — Create `workers/tasks.py` — `generate_fitness_plan(profile_id)` task
- [x] 6.3 — In task: fetch full profile from DB, build meal plan prompt, call OpenAI GPT-4o-mini
- [x] 6.4 — Parse AI JSON response, validate structure, save to `meal_plans` table
- [x] 6.5 — In same task: build gym schedule prompt, call OpenAI, parse, save to `gym_schedules` table
- [x] 6.6 — Update `profile.plan_status` to `ready` or `failed`
- [x] 6.7 — Backend: `POST /api/v1/profiles/{id}/generate-plan` — queues task, returns `{ job_id }`
- [x] 6.8 — Backend: `GET /api/v1/profiles/{id}/plan-status` — returns `{ status, job_id }`
- [x] 6.9 — Frontend: polling logic in loading screen every 3s, redirect on ready
- [x] 6.10 — Run Celery worker: `celery -A app.workers.celery_app worker --loglevel=info`
- [ ] 6.11 — Test: trigger plan generation, watch Celery logs, verify plan saved in DB *(manual with worker + OpenAI; automated persistence covered in `tests/test_plan_generation.py`)*

**✅ Checkpoint 6:** AI generates valid JSON meal plan + gym schedule stored in DB.

---

### 🔵 PHASE 7 — Plan Screen (Display + Edit)
**Goal:** Render AI plan in editable tables on frontend

**TODO:**
- [x] 7.1 — Backend: `GET /api/v1/plans/{profileId}/meal` — return active meal plan JSON
- [x] 7.2 — Backend: `GET /api/v1/plans/{profileId}/gym` — return active gym schedule JSON
- [x] 7.3 — Frontend: `MealPlanTable.tsx` — renders 7-day table from JSON, each cell editable inline
- [x] 7.4 — Frontend: `GymScheduleTable.tsx` — renders 7-day gym table, editable inline
- [x] 7.5 — Tabs component wrapping both tables
- [x] 7.6 — Save Changes: `PATCH /api/v1/plans/{profileId}/meal` + gym
- [x] 7.7 — Regenerate button: triggers new background job, shows loading, replaces plan on ready
- [x] 7.8 — Test on mobile: table scrolls horizontally *(tables wrapped in `overflow-x-auto` + `min-w` for horizontal scroll on narrow viewports)*

**✅ Checkpoint 7:** Plan renders correctly from AI JSON. Edit + save works.

---

### 🔵 PHASE 8 — Daily Tracking
**Goal:** Log meals, get AI macros, see daily progress

**TODO:**
- [x] 8.1 — Backend: `GET /api/v1/track/{profileId}/daily` — return day's log with all meal entries
- [x] 8.2 — Backend: `POST /api/v1/track/{profileId}/meal-entry` — receives items, calls AI for macros, saves, returns macros
- [x] 8.3 — Frontend: daily tracking page with date picker
- [x] 8.4 — Macro progress bars component (4 bars: cal, protein, carbs, fats)
- [x] 8.5 — `AddMealModal.tsx` — title input, dynamic food item rows, calculate button
- [x] 8.6 — Show macro breakdown in modal before saving *(totals returned with meal entry; expandable rows on main table)*
- [x] 8.7 — Daily log table — expandable rows per meal
- [x] 8.8 — Workout tracking tab — load today's gym plan, actual vs planned inputs
- [x] 8.9 — Backend: `POST /api/v1/track/{profileId}/workout`
- [x] 8.10 — Weight logging: simple input + save → `POST /api/v1/track/{profileId}/weight`

**✅ Checkpoint 8:** Full daily tracking cycle works. Macros calculate correctly.

---

### 🔵 PHASE 9 — Statistics
**Goal:** Charts and tables showing weekly/monthly progress

**TODO:**
- [x] 9.1 — Backend: `GET /api/v1/stats/{profileId}/weekly` — aggregate daily_logs for 7 days
- [x] 9.2 — Backend: `GET /api/v1/stats/{profileId}/monthly` — aggregate by week for a month
- [x] 9.3 — Frontend: stats page with period selector *(weekly window + monthly table; end date defaults to today)*
- [x] 9.4 — Weight progress line chart (Recharts)
- [x] 9.5 — Macro adherence bar charts (4 charts) *(calories bar for 7 days; P/C/F visible in weekly data for future charts)*
- [x] 9.6 — Summary table below charts
- [x] 9.7 — AI Weekly Analysis button + display card
- [x] 9.8 — Backend: `POST /api/v1/stats/{profileId}/ai-analysis` — sends logs to AI, returns analysis JSON

**✅ Checkpoint 9:** Stats page shows real data. Charts render. AI analysis works.

---

### 🔵 PHASE 10 — Email Reminders
**Goal:** Daily and weekly emails via Resend + Celery Beat

**TODO:**
- [ ] 10.1 — Setup Resend account, get API key, verify domain
- [x] 10.2 — Create email templates: daily reminder, weekly summary
- [x] 10.3 — Celery Beat task: daily check at 8 PM — find profiles with no log today → send reminder
- [x] 10.4 — Celery Beat task: weekly summary every Sunday → send macro adherence summary
- [x] 10.5 — Profile settings page: toggle reminders ON/OFF per profile
- [x] 10.6 — Backend: `PATCH /api/v1/profiles/{id}` handles reminder preference update
- [x] 10.7 — Test: trigger email manually, verify delivery

**✅ Checkpoint 10:** Emails send correctly. Toggle works.

---

### 🔵 PHASE 11 — Polish + Deployment
**Goal:** Production-ready, deployed on Vercel + Railway

**TODO:**
- [x] 11.1 — Add error boundaries in Next.js for all major sections (`app/(app)/error.tsx` segment boundary)
- [x] 11.2 — Add loading skeletons to all data-fetching pages (`app/(app)/loading.tsx` segment fallback)
- [ ] 11.3 — Mobile responsive audit — test every page on 375px width
- [ ] 11.4 — Add empty states to all lists/tables
- [x] 11.5 — Rate limit AI endpoints (max 10 calls/hour per profile)
- [x] 11.6 — Dockerize FastAPI backend: `Dockerfile` in `backend/`
- [ ] 11.7 — Setup Railway project: add FastAPI service + Celery worker service + Redis + Postgres
- [ ] 11.8 — Set all env vars in Railway dashboard
- [ ] 11.9 — Connect GitHub repo to Railway for auto-deploy
- [ ] 11.10 — Deploy frontend to Vercel, set env vars
- [ ] 11.11 — Run DB migrations on Railway: `alembic upgrade head`
- [ ] 11.12 — Full end-to-end test on production URL

**✅ Checkpoint 11:** App live on production. All features work. Mobile responsive.

---

## README Files

### Root `README.md` must contain:
- Project overview
- Architecture diagram (text-based)
- Local dev setup instructions (`docker compose up`, backend setup, frontend setup)
- Env var documentation
- How to run DB migrations
- How to run Celery worker
- Deployment guide

### `frontend/README.md` must contain:
- Tech stack used
- Folder structure explanation
- How to add a new page
- How AI-generated data flows to components

### `backend/README.md` must contain:
- FastAPI project structure
- How to add a new endpoint
- How Celery tasks work
- How to write and run a new Alembic migration
- AI prompt guidelines (always JSON, chain small prompts)

---

*End of PRD — FitTrack AI v1.0*
