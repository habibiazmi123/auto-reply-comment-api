import { GoogleGenerativeAI } from "@google/generative-ai";

export class GeminiService {
  private genAI: GoogleGenerativeAI;

  constructor(apiKey: string) {
    if (!apiKey) {
      throw new Error("Gemini API key is required");
    }

    this.genAI = new GoogleGenerativeAI(apiKey);
  }

  async generateText(prompt: string): Promise<string> {
    try {
      const model = this.genAI.getGenerativeModel({ model: "gemini-2.5-pro" });

      const result = await model.generateContent(prompt);
      const response = result.response;

      return response.text() || "";
    } catch (error: any) {
      console.error("GeminiService.generateText error:", error.message || error);
      return "Thanks for your comment!";
    }
  }
}
