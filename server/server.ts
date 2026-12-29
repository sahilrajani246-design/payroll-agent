import express from "express";
import { GoogleGenAI } from "@google/genai";

const app = express();
app.use(express.json());
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const models = ["gemini-3.5-flash", "gemini-3.8-flash", "gemini-flash-latest"];

const payslips = {
  november: { net: 50000, leaveDeduction: 0 },
  december: { net: 47000, leaveDeduction: 3000 },
};

const leaves = [
  { date: "2026-12-10", type: "unpaid", days: 1 },
  { date: "2026-12-11", type: "unpaid", days: 1 },
];

async function runAgent(model: string, history: { from: string; text: string }[]) {
const contents: any[] = history.map(m => ({
  role: m.from === "me" ? "user" : "model",
  parts: [{ text: m.text }],
}));

  for (let i = 0; i < 5; i++) {
    const reply = await ai.models.generateContent({
      model,
      contents,
      config: {
       systemInstruction: "Explain payslips simply. Use only tool data. Reply in plain text without Markdown symbols.",
    tools: [{ functionDeclarations: [
  { name: "get_payslips", description: "Get the November and December payslips" },
  { name: "get_leave_records", description: "Get the employee's leave records" },
] }],
      },
    });

    const calls = reply.functionCalls;
    if (!calls?.length) return reply.text;

    console.log("Agent used tool:", calls.map(c => c.name).join(", "));
    contents.push(reply.candidates![0].content);
   contents.push({ role: "user", parts: calls.map(c => ({
  functionResponse: {
    id: c.id,
    name: c.name,
    response: c.name === "get_leave_records" ? { leaves } : { payslips },
  },
})) });
  }
  return "Could not finish.";
}

app.post("/api/chat", async (req, res) => {
  for (const model of models) {
    console.log("Received:", JSON.stringify(req.body));
const history = req.body.history ?? [{ from: "me", text: req.body.question }];
    try {
const answer = await runAgent(model, history);
      console.log("Answered by", model);
      return res.json({ answer });
    } catch (err: any) {
      console.log(model, err.status, err.message);
    }
  }
  res.json({ answer: "All models are busy or failed. Please try again." });
});

app.listen(3000, () => console.log("Running on http://localhost:3000"));