import express from "express";
import cors from "cors";
import multer from "multer";
import dotenv from "dotenv";
import Groq from "groq-sdk";
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";
import mammoth from "mammoth";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

// File upload setup
const upload = multer({
  storage: multer.memoryStorage(),
});

// Groq setup
const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

// ATS Score
function calculateATS(text) {
  let score = 0;

  const lower = text.toLowerCase();

  if (lower.includes("project")) score += 15;
  if (lower.includes("experience")) score += 15;
  if (lower.includes("education")) score += 15;
  if (lower.includes("skills")) score += 15;
  if (lower.includes("github")) score += 10;
  if (lower.includes("intern")) score += 10;
  if (/[0-9]/.test(text)) score += 10;
  if (text.length > 1200) score += 10;

  return Math.min(score, 100);
}

// Resume vs JD Match Score
function calculateMatchScore(resumeText, jobDescription) {
  if (!jobDescription.trim()) return 0;

  const resume = resumeText.toLowerCase();

  const stopWords = [
    "requirements",
    "preferred",
    "responsibilities",
    "developer",
    "engineer",
    "intern",
    "experience",
    "knowledge",
    "skills",
    "ability",
    "candidate",
    "looking",
    "hiring",
    "role",
    "work",
    "years",
    "business",
    "understanding",
    "strong",
  ];

  const keywords = [
    ...new Set(
      jobDescription
        .toLowerCase()
        .split(/\W+/)
        .filter(
          (word) =>
            word.length > 3 &&
            !stopWords.includes(word)
        )
    ),
  ];

  let matched = 0;

  keywords.forEach((word) => {
    if (resume.includes(word)) {
      matched++;
    }
  });

  return Math.round(
    (matched / keywords.length) * 100
  );
}

// Missing Keywords
function getMissingKeywords(
  resumeText,
  jobDescription
) {
  if (!jobDescription.trim()) return [];

  const resume = resumeText.toLowerCase();

  const stopWords = [
    "requirements",
    "preferred",
    "responsibilities",
    "developer",
    "engineer",
    "intern",
    "experience",
    "knowledge",
    "skills",
    "ability",
    "candidate",
    "looking",
    "hiring",
    "role",
    "work",
    "years",
    "business",
    "understanding",
    "strong",
  ];

  const keywords = [
    ...new Set(
      jobDescription
        .toLowerCase()
        .split(/\W+/)
        .filter(
          (word) =>
            word.length > 3 &&
            !stopWords.includes(word)
        )
    ),
  ];

  return keywords
    .filter((word) => !resume.includes(word))
    .slice(0, 10);
}

// PDF / DOCX text extraction
async function extractText(file) {
  const mime = file.mimetype;

  // PDF
  if (mime === "application/pdf") {
    const data = new Uint8Array(file.buffer);

    const pdf = await pdfjsLib.getDocument({
      data,
    }).promise;

    let text = "";

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);

      const content = await page.getTextContent();

      const strings = content.items.map(
        (item) => item.str
      );

      text += strings.join(" ") + "\n";
    }

    return text;
  }

  // DOCX
  if (
    mime ===
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    const result = await mammoth.extractRawText({
      buffer: file.buffer,
    });

    return result.value;
  }

  return file.buffer.toString();
}

// AI Analysis
async function getAIAnalysis(
  resumeText,
  jobDescription
) {
  const response =
    await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        {
          role: "system",
          content:
            "You are an ATS expert and technical recruiter. Return clean markdown.",
        },
        {
          role: "user",
          content: `
Resume:

${resumeText}

Job Description:

${jobDescription}

Compare the resume against the job description.

Return markdown:

# Match Analysis

## Matching Skills

## Missing Skills

## Strengths

## Weaknesses

## Resume Improvements

## Interview Readiness
          `,
        },
      ],
    });

  return response.choices[0].message.content;
}

// Upload Route
app.post(
  "/upload",
  upload.single("resume"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          error: "No file uploaded",
        });
      }

      const text = await extractText(req.file);

      if (!text || text.trim().length < 20) {
        return res.status(400).json({
          success: false,
          error:
            "Could not extract text from file",
        });
      }

      const jobDescription =
        req.body.jobDescription || "";

      const score = calculateATS(text);

      const matchScore = calculateMatchScore(
        text,
        jobDescription
      );

      const missingKeywords = getMissingKeywords(
        text,
        jobDescription
      );

      const analysis = await getAIAnalysis(
        text,
        jobDescription
      );

      res.json({
        success: true,
        score,
        matchScore,
        missingKeywords,
        analysis,
      });
    } catch (error) {
      console.error(error);

      res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }
);

// Test Route
app.get("/", (req, res) => {
  res.send(
    "AI Resume Analyzer API Running"
  );
});

// Start Server
app.listen(5000, () => {
  console.log(
    "🚀 Server running on http://localhost:5000"
  );
});