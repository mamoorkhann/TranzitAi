// lib/openrouter.js
import fetch from "node-fetch";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

// List of models to try in order
const MODELS = [
  "openai/gpt-4o-mini",
  "deepseek/deepseek-chat",
  "anthropic/claude-3.5",
];

export async function callOpenRouter(prompt) {
  for (let i = 0; i < MODELS.length; i++) {
    const model = MODELS[i];
    try {
      const res = await fetch(OPENROUTER_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
        },
        body: JSON.stringify({
          model,
          messages: [{ role: "user", content: prompt }],
          temperature: 0.7,
          max_tokens: 1200,
        }),
      });

      const data = await res.json();

      if (!data.choices || !data.choices.length) {
        throw new Error(`No response from model ${model}`);
      }

      const text = data.choices[0].message.content;
      const cleanedText = text.replace(/```(?:json)?\n?/g, "").trim();

      return cleanedText;
    } catch (error) {
      console.warn(`Model ${model} failed: ${error.message}`);
      if (i === MODELS.length - 1) {
        throw new Error("All models failed. Please try again later.");
      }
    }
  }
}
