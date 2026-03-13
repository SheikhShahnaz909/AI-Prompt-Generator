import express from "express";
import cors from "cors";

const app = express();

app.use(cors({ origin: "*" }));
app.use(express.json());

/* Health check */
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    message: "Server is running!"
  });
});

/* Generate prompt */
app.post("/api/generate", async (req, res) => {
  const { category, promptType, tone, topic, lengthInstruction } = req.body;

  if (!topic) {
    return res.status(400).json({ error: "Topic is required." });
  }

  try {

    const prompt = `You are an AI prompt engineer.

Write a high-quality AI prompt based on the following inputs.

Category: ${category}
Type: ${promptType}
Tone: ${tone}
Topic: ${topic}

Rules:
${lengthInstruction || "3-4 sentences max"}

Return ONLY the prompt text. Do not explain anything.
`;

    const response = await fetch("http://127.0.0.1:11434/api/generate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "phi3:mini",
        prompt: prompt,
        stream: false,
        options: {
          temperature: 0.7,
          num_predict: 200
        }
      })
    });

    if (!response.ok) {
      throw new Error(`Ollama API error: ${response.status}`);
    }

    const data = await response.json();

    res.json({
      result: data.response
    });

  } catch (err) {
    console.error("FULL ERROR:", err);

    res.status(500).json({
      error: "Cannot connect to Ollama. Make sure Ollama is running."
    });
  }
});

/* Start server */
app.listen(5000, () => {
  console.log("✅ Server running at http://localhost:5000");
  console.log("📌 Using model: phi3:mini");
});

