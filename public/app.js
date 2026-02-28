const state = {
  questions: [],
  current: 0,
  answers: []
};

const elements = {
  questionCard: document.getElementById("questionCard"),
  resultCard: document.getElementById("resultCard"),
  questionText: document.getElementById("questionText"),
  statusLine: document.getElementById("statusLine"),
  progressText: document.getElementById("progressText"),
  progressPercent: document.getElementById("progressPercent"),
  progressFill: document.getElementById("progressFill"),
  prevBtn: document.getElementById("prevBtn"),
  nextBtn: document.getElementById("nextBtn"),
  summaryText: document.getElementById("summaryText"),
  dominantPill: document.getElementById("dominantPill"),
  confidencePill: document.getElementById("confidencePill"),
  modelPill: document.getElementById("modelPill"),
  machScore: document.getElementById("machScore"),
  narcScore: document.getElementById("narcScore"),
  psyScore: document.getElementById("psyScore"),
  machBar: document.getElementById("machBar"),
  narcBar: document.getElementById("narcBar"),
  psyBar: document.getElementById("psyBar"),
  machBarLabel: document.getElementById("machBarLabel"),
  narcBarLabel: document.getElementById("narcBarLabel"),
  psyBarLabel: document.getElementById("psyBarLabel"),
  overallScore: document.getElementById("overallScore"),
  riskBandText: document.getElementById("riskBandText"),
  adviceList: document.getElementById("adviceList"),
  disclaimerText: document.getElementById("disclaimerText"),
  restartBtn: document.getElementById("restartBtn"),
  copyBtn: document.getElementById("copyBtn"),
  scaleButtons: [...document.querySelectorAll(".scale button")]
};

async function loadQuestions() {
  const response = await fetch("/api/questions");
  const data = await response.json();
  state.questions = data.questions;
  state.answers = new Array(state.questions.length).fill(null);
  renderQuestion();
}

function renderQuestion() {
  const total = state.questions.length;
  const index = state.current;
  const q = state.questions[index];
  const answeredValue = state.answers[index];
  const progress = Math.round(((index + 1) / total) * 100);

  elements.questionText.textContent = q;
  elements.progressText.textContent = `Question ${index + 1} of ${total}`;
  elements.progressPercent.textContent = `${progress}%`;
  elements.progressFill.style.width = `${progress}%`;
  elements.prevBtn.disabled = index === 0;
  elements.nextBtn.textContent = index === total - 1 ? "Analyze" : "Next";
  elements.nextBtn.disabled = answeredValue === null;

  elements.scaleButtons.forEach((btn) => {
    btn.classList.toggle("active", Number(btn.dataset.score) === answeredValue);
  });
  elements.statusLine.textContent =
    answeredValue === null ? "Select a score to continue." : `Selected score: ${answeredValue}/5`;
}

async function analyze() {
  const response = await fetch("/api/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ answers: state.answers })
  });
  const data = await response.json();

  if (!data.ok) {
    alert(data.error || "Analysis failed.");
    return;
  }

  const { result, advice } = data;

  elements.summaryText.textContent = advice.summary;
  elements.dominantPill.textContent = `Dominant: ${result.dominantProfile}`;
  elements.confidencePill.textContent = `Confidence: ${result.confidence}%`;
  elements.modelPill.textContent = `Model: ${result.modelVersion}`;
  elements.machScore.textContent = `${result.traitScores.machiavellianism}%`;
  elements.narcScore.textContent = `${result.traitScores.narcissism}%`;
  elements.psyScore.textContent = `${result.traitScores.psychopathy}%`;
  elements.machBar.style.width = `${result.traitScores.machiavellianism}%`;
  elements.narcBar.style.width = `${result.traitScores.narcissism}%`;
  elements.psyBar.style.width = `${result.traitScores.psychopathy}%`;
  elements.machBarLabel.textContent = `${result.traitScores.machiavellianism}%`;
  elements.narcBarLabel.textContent = `${result.traitScores.narcissism}%`;
  elements.psyBarLabel.textContent = `${result.traitScores.psychopathy}%`;
  elements.overallScore.textContent = `${result.overallRisk}%`;
  elements.riskBandText.textContent = `${result.riskBand.toUpperCase()} RISK: ${advice.riskSpecific}`;

  elements.adviceList.innerHTML = "";
  advice.actionPlan.forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item;
    elements.adviceList.appendChild(li);
  });
  elements.disclaimerText.textContent = advice.disclaimer || result.note;

  elements.questionCard.classList.add("hidden");
  elements.resultCard.classList.remove("hidden");
}

elements.scaleButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    state.answers[state.current] = Number(btn.dataset.score);
    renderQuestion();
  });
});

elements.prevBtn.addEventListener("click", () => {
  if (state.current > 0) {
    state.current -= 1;
    renderQuestion();
  }
});

elements.nextBtn.addEventListener("click", async () => {
  const isLast = state.current === state.questions.length - 1;
  if (isLast) {
    elements.nextBtn.disabled = true;
    elements.nextBtn.textContent = "Analyzing...";
    await analyze();
    return;
  }
  state.current += 1;
  renderQuestion();
});

elements.copyBtn.addEventListener("click", async () => {
  const report = [
    elements.summaryText.textContent,
    elements.dominantPill.textContent,
    elements.confidencePill.textContent,
    elements.modelPill.textContent,
    `Machiavellianism: ${elements.machScore.textContent}`,
    `Narcissism: ${elements.narcScore.textContent}`,
    `Psychopathy: ${elements.psyScore.textContent}`,
    `Overall Risk: ${elements.overallScore.textContent}`,
    elements.riskBandText.textContent,
    ...[...elements.adviceList.querySelectorAll("li")].map((li, i) => `${i + 1}. ${li.textContent}`),
    elements.disclaimerText.textContent
  ].join("\n");

  try {
    await navigator.clipboard.writeText(report);
    elements.copyBtn.textContent = "Copied";
    setTimeout(() => {
      elements.copyBtn.textContent = "Copy Report";
    }, 1200);
  } catch (_e) {
    alert("Copy failed on this browser.");
  }
});

elements.restartBtn.addEventListener("click", () => {
  state.current = 0;
  state.answers = new Array(state.questions.length).fill(null);
  elements.resultCard.classList.add("hidden");
  elements.questionCard.classList.remove("hidden");
  renderQuestion();
});

loadQuestions().catch(() => {
  elements.questionText.textContent = "Failed to load questions. Refresh page.";
});
