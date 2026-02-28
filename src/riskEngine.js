const fs = require("fs");
const path = require("path");

const QUESTIONS = [
  "They use charm strategically to get outcomes.",
  "They feel entitled to special treatment.",
  "They lie or hide facts when it benefits them.",
  "They show very low empathy for people they hurt.",
  "They pressure me to move too fast emotionally.",
  "They become hostile when criticized.",
  "They enjoy controlling conversations and decisions.",
  "They shift blame even when clearly at fault.",
  "They treat boundaries as obstacles to overcome.",
  "They use guilt, fear, or confusion to influence me.",
  "They show patterns of impulsive harmful behavior.",
  "They isolate me from trusted people."
];

const WEIGHTS = {
  machiavellianism: [9, 4, 9, 2, 6, 2, 8, 7, 7, 9, 3, 8],
  narcissism: [5, 9, 3, 4, 5, 9, 7, 8, 6, 5, 4, 6],
  psychopathy: [3, 4, 7, 10, 5, 7, 5, 6, 6, 8, 10, 7]
};

const MODEL_PATH = path.join(__dirname, "..", "ml", "model.json");

function normalize(score, max) {
  if (max <= 0) return 0;
  return Math.round((score / max) * 100);
}

function riskBand(value) {
  if (value < 35) return "low";
  if (value < 65) return "moderate";
  return "high";
}

function topTrait(scores) {
  return Object.entries(scores).sort((a, b) => b[1] - a[1])[0][0];
}

function softmax(logits) {
  const max = Math.max(...logits);
  const exps = logits.map((x) => Math.exp(x - max));
  const total = exps.reduce((a, b) => a + b, 0);
  return exps.map((x) => x / total);
}

function safeLoadModel() {
  try {
    if (!fs.existsSync(MODEL_PATH)) return null;
    const raw = fs.readFileSync(MODEL_PATH, "utf8");
    const model = JSON.parse(raw);
    if (
      !Array.isArray(model.coefficients) ||
      !Array.isArray(model.intercepts) ||
      !Array.isArray(model.labelOrder) ||
      model.questionCount !== QUESTIONS.length
    ) {
      return null;
    }
    return model;
  } catch (_e) {
    return null;
  }
}

function predictWithModel(answers, model) {
  const logits = model.labelOrder.map((_name, classIdx) => {
    let score = model.intercepts[classIdx] || 0;
    for (let i = 0; i < answers.length; i += 1) {
      const w = model.coefficients[classIdx][i] || 0;
      score += answers[i] * w;
    }
    return score;
  });
  const probs = softmax(logits);
  const traitScores = {
    machiavellianism: 0,
    narcissism: 0,
    psychopathy: 0
  };
  model.labelOrder.forEach((name, idx) => {
    traitScores[name] = Math.round((probs[idx] || 0) * 100);
  });
  return traitScores;
}

function computeWeightedScores(answers) {
  const raw = {
    machiavellianism: 0,
    narcissism: 0,
    psychopathy: 0
  };

  for (let i = 0; i < answers.length; i += 1) {
    raw.machiavellianism += answers[i] * WEIGHTS.machiavellianism[i];
    raw.narcissism += answers[i] * WEIGHTS.narcissism[i];
    raw.psychopathy += answers[i] * WEIGHTS.psychopathy[i];
  }

  const maxScores = {
    machiavellianism: 5 * WEIGHTS.machiavellianism.reduce((a, b) => a + b, 0),
    narcissism: 5 * WEIGHTS.narcissism.reduce((a, b) => a + b, 0),
    psychopathy: 5 * WEIGHTS.psychopathy.reduce((a, b) => a + b, 0)
  };

  return {
    machiavellianism: normalize(raw.machiavellianism, maxScores.machiavellianism),
    narcissism: normalize(raw.narcissism, maxScores.narcissism),
    psychopathy: normalize(raw.psychopathy, maxScores.psychopathy)
  };
}

function classifyRisk(answers) {
  if (!Array.isArray(answers) || answers.length !== QUESTIONS.length) {
    throw new Error(`Expected ${QUESTIONS.length} answers.`);
  }

  const validated = [];
  for (let i = 0; i < answers.length; i += 1) {
    const val = Number(answers[i]);
    if (Number.isNaN(val) || val < 1 || val > 5) {
      throw new Error(`Answer ${i + 1} must be between 1 and 5.`);
    }
    validated.push(val);
  }

  const model = safeLoadModel();
  const normalized = model ? predictWithModel(validated, model) : computeWeightedScores(validated);

  const overall =
    Math.round(
      0.38 * normalized.machiavellianism +
        0.31 * normalized.narcissism +
        0.31 * normalized.psychopathy
    );

  const profile = topTrait(normalized);
  const confidence = Math.min(
    95,
    55 + Math.round((Math.max(...Object.values(normalized)) - Math.min(...Object.values(normalized))) * 0.6)
  );

  return {
    traitScores: normalized,
    dominantProfile: profile,
    overallRisk: overall,
    riskBand: riskBand(overall),
    confidence,
    modelVersion: model ? model.version : "rules-fallback",
    trainedAt: model ? model.trainedAt : null,
    note:
      "This is an educational behavior-pattern estimate, not a clinical diagnosis."
  };
}

module.exports = {
  QUESTIONS,
  classifyRisk
};
