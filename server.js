import express from "express";
import cors from "cors";

const app = express();
app.use(cors({ origin: "http://localhost:5173" }));
app.use(express.json());

app.post("/api/generate", async (req, res) => {
  const { category, promptType, tone, length, topic } = req.body;

  if (!topic) {
    return res.status(400).json({ error: "Topic is required." });
  }

  try {
    const response = await fetch("http://localhost:11434/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "llama3.2",
        prompt: `Generate a high-quality AI prompt for:
Category: ${category}
Prompt Type: ${promptType}
Tone: ${tone}
Length: ${length}
Topic / Context: ${topic}

Output ONLY the ready-to-use prompt itself. No explanation, no preamble, no labels. Make it detailed, structured, and immediately usable.`,
        stream: false,
      }),
    });

    const data = await response.json();

    if (data.error) {
      return res.status(500).json({ error: data.error });
    }

    res.json({ result: data.response });
  } catch (err) {
    console.error("Ollama error:", err);
    res.status(500).json({
      error: "Cannot connect to Ollama. Make sure Ollama is running. Download from https://ollama.com then run: ollama pull llama3",
    });
  }
});

const PORT = 5000;
app.listen(PORT, () => {
  console.log(`✅ Server running at http://localhost:${PORT}`);
  console.log(`📌 Make sure Ollama is running with: ollama pull llama3`);
});
