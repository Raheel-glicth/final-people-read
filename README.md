# PeopleRead AI

Portfolio-ready full-stack web app that estimates interpersonal risk patterns using a hybrid of:
- Trainable multiclass logistic-regression model (12-item questionnaire)
- LLM-generated personalized coping/defense strategies
- Modern responsive frontend for assessment + report delivery

## What it does
- Asks 12 behavior-based questions on a 1-5 scale.
- Scores signals across:
  - Machiavellianism
  - Narcissism
  - Psychopathy
- Produces:
  - Dominant pattern
  - Overall risk band (low/moderate/high)
  - Confidence estimate
  - Practical action plan (fallback engine or OpenAI model)

## Tech Stack
- Frontend: HTML, CSS, JavaScript (vanilla)
- Backend: Node.js + Express
- AI:
  - Trained ML model artifact (`ml/model.json`)
  - Training pipeline in Python (`ml/train_model.py`)
  - Runtime inference + fallback rules (`src/riskEngine.js`)
  - Optional OpenAI API integration (`src/llmAdvisor.js`)

## Project Structure
```
projectpeopleread/
  public/
    index.html
    styles.css
    app.js
  ml/
    train_model.py
    model.json
  src/
    server.js
    riskEngine.js
    llmAdvisor.js
  .env.example
  package.json
```

## Run Locally
1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment:
   ```bash
   copy .env.example .env
   ```
   Add `OPENAI_API_KEY` if you want live LLM advice.
3. Start app:
   ```bash
   npm run dev
   ```
4. Open:
   - `http://localhost:3000`

## Train / Retrain the ML Model
Run:
```bash
npm run train
```
This runs the Python trainer and regenerates `ml/model.json` using multiclass logistic regression on a bootstrapped labeled dataset.
On Windows, if `python` is not in PATH:
```bash
npm run train:win
```

## API Endpoints
- `GET /api/questions` - returns 12 questions.
- `POST /api/analyze` - accepts `{ "answers": [1..5 x 12] }` and returns analysis + advice.
- `GET /api/health` - service health check.

## Resume Bullet Ideas
- Built a full-stack GenAI application that classifies interpersonal behavioral risk using a trainable 12-feature ML model and LLM-generated guidance.
- Built and deployed a trainable multiclass ML pipeline (logistic regression) for behavioral pattern classification, including artifact serialization and runtime inference integration.
- Designed and implemented an explainable risk engine producing multi-trait scores, confidence estimation, and actionable safety recommendations.
- Delivered an interactive, responsive assessment UX with real-time progress tracking and report visualization.
- Integrated secure environment-based model configuration with fallback advisory logic for reliability when external LLM APIs are unavailable.

## Important Note
This project is for educational and self-protection awareness use only. It is not a medical or legal diagnostic tool.
