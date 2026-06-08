const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;

// ==========================================
// MOCK NLP GENERATORS (FALLBACK)
// ==========================================
const mockGenerateSummary = (title, content) => {
  const sentences = content.split(/[.!?]+/).map(s => s.trim()).filter(Boolean);
  const keyTerms = [];
  const bulletPoints = [];
  const actionItems = [];

  // Basic extraction for mock summary
  sentences.forEach((s, idx) => {
    if (s.toLowerCase().includes('important') || s.toLowerCase().includes('key') || idx === 0) {
      bulletPoints.push(s);
    } else if (s.toLowerCase().includes('should') || s.toLowerCase().includes('must') || s.toLowerCase().includes('need to')) {
      actionItems.push(s);
    } else if (idx < 5) {
      bulletPoints.push(s);
    }

    // Try to extract capitalized terms or concepts
    const words = s.split(/\s+/);
    if (words.length > 2 && words[0].match(/^[A-Z]/)) {
      const potentialTerm = words.slice(0, 2).join(" ").replace(/[^a-zA-Z ]/g, "");
      if (potentialTerm.length > 3 && !keyTerms.some(t => t.term === potentialTerm)) {
        keyTerms.push({
          term: potentialTerm,
          definition: `Important concept relating to "${title}" discussed in: "${s.substring(0, 60)}..."`
        });
      }
    }
  });

  if (bulletPoints.length === 0) bulletPoints.push("Review and expand on the core notes.");
  if (actionItems.length === 0) actionItems.push(`Create active recall tests for "${title}".`);
  if (keyTerms.length === 0) {
    keyTerms.push({ term: title, definition: "Primary subject of study." });
  }

  return {
    bulletPoints,
    keyTerms,
    actionItems
  };
};

const mockGenerateFlashcards = (content) => {
  const sentences = content
    .split(/[.!?]+/)
    .map(s => s.trim())
    .filter(Boolean);

  const cards = [];

  sentences.forEach((sentence) => {

    const words = sentence.split(" ");

    // Look for definition style:
    // "Planning is..."
    // "Dharma is..."
    // "Management is..."
    if (
      words.length > 4 &&
      words[1]?.toLowerCase() === "is"
    ) {
      const concept = words[0];

      cards.push({
        question: `What is ${concept}?`,

        answer: `📘 Definition:
${sentence}

🔑 Key Points:
• Important concept to remember
• Frequently asked in exams
• Helps understand the topic better

🧠 Memory Tip:
${concept} = ${sentence.split(" ").slice(2, 5).join(" ")}`
      });
    }
  });

  // Fallback if no definitions found
  if (cards.length === 0) {
    sentences.slice(0, 5).forEach((sentence, index) => {
      cards.push({
        question: `Explain Concept ${index + 1}`,

        answer: `📘 Definition:
${sentence}

🔑 Key Points:
• Review this concept carefully
• Important for revision
• Useful for active recall

🧠 Memory Tip:
Focus on the main idea.`
      });
    });
  }

  return cards;
};

const mockGenerateQuiz = (title, content) => {
  const sentences = content
    .split(/[.!?]+/)
    .map(s => s.trim())
    .filter(Boolean);

  const quiz = [];

  // Extract possible keywords
  const allWords = content
    .replace(/[^a-zA-Z\s]/g, "")
    .split(/\s+/)
    .filter(word => word.length > 4);

  const uniqueWords = [...new Set(allWords)];

  sentences.forEach((s, idx) => {
    if (idx < 5 && s.length > 20) {

      const words = s.split(/\s+/);
      let correctAnswer =
        words[words.length - 1]
          .replace(/[^a-zA-Z]/g, "");

      if (!correctAnswer || correctAnswer.length < 3) {
        return;
      }

      // Create distractors from actual note content
      const distractors = uniqueWords
        .filter(
          w =>
            w.toLowerCase() !== correctAnswer.toLowerCase()
        )
        .sort(() => Math.random() - 0.5)
        .slice(0, 3);

      while (distractors.length < 3) {
        distractors.push("Concept");
      }

      const options = [
        correctAnswer,
        ...distractors
      ].sort(() => Math.random() - 0.5);

      quiz.push({
        question: `Complete the statement:\n"${s.replace(correctAnswer, "______")}"`,
        options,
        correctAnswer,
        explanation: s
      });
    }
  });

  if (quiz.length === 0) {
    quiz.push({
      question: `What is the best study technique?`,
      options: [
        "Active Recall",
        "Passive Reading",
        "Cramming",
        "Skipping Revision"
      ],
      correctAnswer: "Active Recall",
      explanation:
        "Active recall improves long-term retention."
    });
  }

  return quiz;
};

// ==========================================
// GEMINI REST CALLER
// ==========================================
const callGemini = async (prompt, jsonMode = false) => {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`;
  
  const payload = {
    contents: [{
      parts: [{
        text: prompt
      }]
    }],
    generationConfig: jsonMode ? {
      responseMimeType: "application/json"
    } : {}
  };

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    throw new Error(`Gemini API error: ${response.statusText}`);
  }

  const data = await response.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  
  if (!text) {
    throw new Error("Empty response from Gemini API.");
  }

  return text;
};

// ==========================================
// EXPORTED SERVICES
// ==========================================
export const generateSummary = async (title, content) => {
  if (!GEMINI_API_KEY || GEMINI_API_KEY === "YOUR_API_KEY") {
    console.log("No Gemini API key. Using mock summary.");
    return new Promise(resolve => setTimeout(() => resolve(mockGenerateSummary(title, content)), 1500));
  }

  try {
    const prompt = `
      You are an expert AI Study Assistant. Summarize the following study note content.
      Provide the output in JSON format with these exact keys:
      {
        "bulletPoints": ["string"],
        "keyTerms": [
          { "term": "string", "definition": "string" }
        ],
        "actionItems": ["string"]
      }

      Note Title: ${title}
      Note Content: ${content}
    `;

    const resultText = await callGemini(prompt, true);
    return JSON.parse(resultText);
  } catch (error) {
    console.error("Gemini failed, falling back to mock summary:", error);
    return mockGenerateSummary(title, content);
  }
};

export const generateFlashcards = async (title, content) => {
  if (!GEMINI_API_KEY || GEMINI_API_KEY === "YOUR_API_KEY") {
    console.log("No Gemini API key. Using mock flashcard deck.");
    return new Promise(resolve => setTimeout(() => resolve(mockGenerateFlashcards(content)), 1500));
  }

  try {
    const prompt = `
      You are an expert AI Study Assistant. Create a list of 5 to 10 high-quality flashcards for active recall study based on the note below.
      Format the output as a JSON array of objects, where each object has "question" and "answer" keys:
      [
        { "question": "string", "answer": "string" }
      ]

      Note Title: ${title}
      Note Content: ${content}
    `;

    const resultText = await callGemini(prompt, true);
    return JSON.parse(resultText);
  } catch (error) {
    console.error("Gemini failed, falling back to mock flashcards:", error);
    return mockGenerateFlashcards(content);
  }
};

export const generateQuiz = async (title, content) => {
  if (!GEMINI_API_KEY || GEMINI_API_KEY === "YOUR_API_KEY") {
    console.log("No Gemini API key. Using mock quiz.");
    return new Promise(resolve => setTimeout(() => resolve(mockGenerateQuiz(title, content)), 1500));
  }

  try {
    const prompt = `
      You are an expert AI Study Assistant. Generate a multiple-choice quiz of 5 to 8 questions based on the note below.
      Each question must have exactly 4 options, a correct answer, and an explanation.
      Format the output as a JSON array of objects with the exact keys:
      [
        {
          "question": "string",
          "options": ["string", "string", "string", "string"],
          "correctAnswer": "string",
          "explanation": "string"
        }
      ]

      Note Title: ${title}
      Note Content: ${content}
    `;

    const resultText = await callGemini(prompt, true);
    return JSON.parse(resultText);
  } catch (error) {
    console.error("Gemini failed, falling back to mock quiz:", error);
    return mockGenerateQuiz(title, content);
  }
};
