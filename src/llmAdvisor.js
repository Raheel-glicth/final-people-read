function fallbackAdvice(result) {
  const { dominantProfile, riskBand } = result;

  const common = [
    "Document events and messages objectively to reduce self-doubt.",
    "Keep financial, social, and emotional boundaries explicit and written when possible.",
    "Use short, neutral responses in high-conflict moments; avoid over-explaining.",
    "Strengthen your support network before difficult conversations."
  ];

  const byTrait = {
    machiavellianism: [
      "Verify claims independently before agreeing to major decisions.",
      "Avoid giving strategic personal information that can be used against you.",
      "Set decision deadlines so manipulative delays cannot trap you."
    ],
    narcissism: [
      "Do not negotiate self-worth; keep focus on specific behaviors and limits.",
      "Expect defensive reactions to criticism and prepare concise boundary scripts.",
      "Reinforce consequences consistently when boundaries are crossed."
    ],
    psychopathy: [
      "Prioritize physical and digital safety planning.",
      "Reduce one-on-one exposure in volatile situations.",
      "If you feel unsafe, contact local support services immediately."
    ]
  };

  const riskSpecific =
    riskBand === "high"
      ? "High-risk pattern detected: prioritize safety planning and external support this week."
      : riskBand === "moderate"
        ? "Moderate-risk pattern detected: tighten boundaries and monitor behavior changes over time."
        : "Lower-risk pattern detected: continue monitoring and keep healthy boundaries."
;

  return {
    summary: `${dominantProfile} is currently the strongest pattern.`,
    riskSpecific,
    actionPlan: [...common, ...(byTrait[dominantProfile] || [])].slice(0, 6),
    disclaimer:
      "For education only, not medical/legal diagnosis. If danger exists, seek immediate local help."
  };
}

async function generateAdvice(result, answers) {
  const apiKey = process.env.OPENAI_API_KEY;
  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";

  if (!apiKey) return fallbackAdvice(result);

  const prompt = {
    result,
    answers,
    task:
      "Return JSON with keys summary, riskSpecific, actionPlan(array of 5-7 items), disclaimer. Keep it practical and safety-focused. Do not diagnose."
  };

  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model,
        temperature: 0.4,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              "You are a behavioral safety coach. Provide concise, realistic guidance and never label someone with a medical diagnosis."
          },
          { role: "user", content: JSON.stringify(prompt) }
        ]
      })
    });

    if (!response.ok) {
      return fallbackAdvice(result);
    }

    const data = await response.json();
    const text = data?.choices?.[0]?.message?.content;
    if (!text) return fallbackAdvice(result);

    const parsed = JSON.parse(text);
    if (!Array.isArray(parsed.actionPlan)) return fallbackAdvice(result);
    return parsed;
  } catch (err) {
    return fallbackAdvice(result);
  }
}

module.exports = { generateAdvice };
