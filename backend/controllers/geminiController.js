import { GoogleGenerativeAI } from '@google/generative-ai';

/**
 * @desc    Ask a question to Google Gemini
 * @route   POST /api/gemini/ask
 * @access  Public
 */
export const askGemini = async (req, res) => {
  try {
    const { prompt } = req.body;

    if (!prompt) {
      return res.status(400).json({
        success: false,
        message: 'Prompt is required',
      });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({
        success: false,
        message: 'Gemini API key is not configured',
      });
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    return res.status(200).json({
      success: true,
      data: text,
    });
  } catch (error) {
    console.error('Gemini Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to process query with Gemini API',
      error: error.message,
    });
  }
};
