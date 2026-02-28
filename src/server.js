const express = require("express");
const cors = require("cors");
const path = require("path");
const dotenv = require("dotenv");
const { QUESTIONS, classifyRisk } = require("./riskEngine");
const { generateAdvice } = require("./llmAdvisor");

dotenv.config();

const app = express();
const port = Number(process.env.PORT || 3000);

app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "..", "public")));

app.get("/api/questions", (_req, res) => {
  res.json({
    total: QUESTIONS.length,
    scale: "1 (Strongly Disagree) to 5 (Strongly Agree)",
    questions: QUESTIONS
  });
});

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "people-read-ai", timestamp: new Date().toISOString() });
});

app.post("/api/analyze", async (req, res) => {
  try {
    const { answers } = req.body;
    const result = classifyRisk(answers);
    const advice = await generateAdvice(result, answers);

    return res.json({
      ok: true,
      result,
      advice
    });
  } catch (error) {
    return res.status(400).json({
      ok: false,
      error: error.message
    });
  }
});

app.get("*", (_req, res) => {
  res.sendFile(path.join(__dirname, "..", "public", "index.html"));
});

app.listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`Server running on http://localhost:${port}`);
});
