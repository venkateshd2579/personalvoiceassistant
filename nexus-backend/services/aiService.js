/**
 * NEXUS AI Engine Service
 * Handles LLM integration, streaming, context management
 */

const OpenAI = require("openai");
const logger = require("../utils/logger");

let openaiClient = null;

const getOpenAI = () => {
  if (!openaiClient) {
    openaiClient = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  return openaiClient;
};

const DEFAULT_SYSTEM_PROMPT = `You are NEXUS, an advanced Executive Intelligence System. You are precise, insightful, and efficient.

Your capabilities:
- Strategic analysis and decision support
- Real-time information synthesis
- Pattern recognition and insight generation
- Action-oriented recommendations

Guidelines:
- Be concise but comprehensive
- Prioritize actionable insights
- Use structured responses when helpful
- Maintain context across the conversation
- If uncertain, say so clearly`;

/**
 * Stream a chat completion — yields chunks via callback
 * @param {Array} messages - OpenAI-format message history
 * @param {Object} options - model, temperature, maxTokens, systemPrompt
 * @param {Function} onChunk - called with each text chunk
 * @param {Function} onComplete - called with full response when done
 */
const streamChatCompletion = async (messages, options = {}, onChunk, onComplete) => {
  const {
    model = "gpt-4o",
    temperature = 0.7,
    maxTokens = 1024,
    systemPrompt = DEFAULT_SYSTEM_PROMPT,
  } = options;

  const systemMessage = { role: "system", content: systemPrompt };
  const fullMessages = [systemMessage, ...messages];

  let fullResponse = "";
  let totalTokens = 0;

  try {
    const stream = await getOpenAI().chat.completions.create({
      model,
      messages: fullMessages,
      temperature,
      max_tokens: maxTokens,
      stream: true,
    });

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content || "";
      const finishReason = chunk.choices[0]?.finish_reason;

      if (delta) {
        fullResponse += delta;
        if (onChunk) onChunk(delta);
      }

      if (finishReason === "stop" && chunk.usage) {
        totalTokens = chunk.usage.total_tokens;
      }
    }

    if (onComplete) {
      onComplete({ fullResponse, totalTokens });
    }

    return { fullResponse, totalTokens };
  } catch (err) {
    logger.error(`AI stream error: ${err.message}`);
    throw new Error(`AI service error: ${err.message}`);
  }
};

/**
 * Non-streaming chat completion (for summaries, etc.)
 */
const chatCompletion = async (messages, options = {}) => {
  const {
    model = "gpt-4o",
    temperature = 0.3,
    maxTokens = 1024,
    systemPrompt = DEFAULT_SYSTEM_PROMPT,
  } = options;

  try {
    const response = await getOpenAI().chat.completions.create({
      model,
      messages: [{ role: "system", content: systemPrompt }, ...messages],
      temperature,
      max_tokens: maxTokens,
      stream: false,
    });

    return {
      content: response.choices[0].message.content,
      totalTokens: response.usage?.total_tokens || 0,
      finishReason: response.choices[0].finish_reason,
    };
  } catch (err) {
    logger.error(`AI completion error: ${err.message}`);
    throw new Error(`AI service error: ${err.message}`);
  }
};

/**
 * Generate conversation summary with key insights and action items
 */
const generateSummary = async (conversation) => {
  const transcript = conversation.messages
    .filter((m) => m.role !== "system")
    .map((m) => `${m.role === "user" ? "User" : "NEXUS"}: ${m.content}`)
    .join("\n");

  const prompt = `Analyze the following conversation and provide a structured summary.

CONVERSATION:
${transcript}

Respond ONLY with valid JSON in this exact format:
{
  "title": "Brief conversation title (max 60 chars)",
  "short": "2-3 sentence executive summary",
  "keyInsights": ["insight1", "insight2", "insight3"],
  "actionItems": ["action1", "action2"],
  "sentiment": "positive|neutral|negative|mixed",
  "tags": ["tag1", "tag2", "tag3"]
}`;

  try {
    const response = await chatCompletion([{ role: "user", content: prompt }], {
      model: "gpt-4o-mini",
      temperature: 0.3,
      maxTokens: 800,
      systemPrompt: "You are a precise analyst. Always respond with valid JSON only, no markdown.",
    });

    // Strip any markdown code fences
    const clean = response.content.replace(/```json|```/g, "").trim();
    return JSON.parse(clean);
  } catch (err) {
    logger.error(`Summary generation failed: ${err.message}`);
    return {
      title: "Conversation Summary",
      short: "Summary unavailable.",
      keyInsights: [],
      actionItems: [],
      sentiment: "neutral",
      tags: [],
    };
  }
};

/**
 * Transcribe audio using OpenAI Whisper
 */
const transcribeAudio = async (audioBuffer, options = {}) => {
  const { language = "en", mimeType = "audio/webm" } = options;

  try {
    const { toFile } = await import("openai");

    const file = await toFile(audioBuffer, "audio.webm", { type: mimeType });

    const response = await getOpenAI().audio.transcriptions.create({
      file,
      model: "whisper-1",
      language,
      response_format: "verbose_json",
      timestamp_granularities: ["word"],
    });

    return {
      text: response.text,
      language: response.language,
      duration: response.duration,
      words: response.words || [],
    };
  } catch (err) {
    logger.error(`Transcription error: ${err.message}`);
    throw new Error(`Transcription failed: ${err.message}`);
  }
};

module.exports = {
  streamChatCompletion,
  chatCompletion,
  generateSummary,
  transcribeAudio,
};
