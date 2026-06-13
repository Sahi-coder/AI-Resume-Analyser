import { useState } from "react";
import ReactMarkdown from "react-markdown";
import axios from "axios";

export default function App() {
  const [file, setFile] = useState(null);
  const [fileName, setFileName] = useState("");
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState("");
  const [score, setScore] = useState(0);
  const [matchScore, setMatchScore] = useState(0);
  const [jobDescription, setJobDescription] = useState("");
  const [error, setError] = useState("");
const [missingKeywords, setMissingKeywords] =
  useState([]);
  const handleFileChange = (e) => {
    const selected = e.target.files[0];

    if (!selected) return;

    setFile(selected);
    setFileName(selected.name);
  };

  const handleUpload = async () => {
    if (!file) {
      alert("Please select a resume");
      return;
    }

    const formData = new FormData();
    formData.append("resume", file);
    formData.append("jobDescription", jobDescription);
    setMissingKeywords([]);

    try {
      setLoading(true);
      setError("");
      setAnalysis("");
      setScore(0);
      setMatchScore(0);

      const res = await axios.post(
        "http://localhost:5000/upload",
        formData
      );

     setAnalysis(res.data.analysis);
setScore(res.data.score);
setMatchScore(res.data.matchScore || 0);
setMissingKeywords(
  res.data.missingKeywords || []
);
    } catch (err) {
      setError(
        err.response?.data?.error ||
          "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center p-6">
      <div className="w-full max-w-4xl bg-white rounded-3xl shadow-2xl overflow-hidden">

        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-8 text-white">
          <h1 className="text-4xl font-bold">
            🤖 AI Resume Analyzer
          </h1>

          <p className="mt-2 text-blue-100">
            Upload your resume and compare it with a job description
          </p>
        </div>

        <div className="p-8">

          {/* Upload Section */}
          <div className="border-2 border-dashed border-gray-300 rounded-2xl p-8 text-center">
            <input
              type="file"
              accept=".pdf,.docx"
              onChange={handleFileChange}
              className="hidden"
              id="resume-upload"
            />

            <label
              htmlFor="resume-upload"
              className="cursor-pointer inline-block bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl transition"
            >
              Choose Resume
            </label>

            {fileName && (
              <div className="mt-4 bg-green-50 border border-green-200 rounded-xl p-4">
                <p className="font-medium text-green-700">
                  📄 {fileName}
                </p>

                <p className="text-sm text-green-600 mt-1">
                  Ready for analysis
                </p>
              </div>
            )}
          </div>

          {/* Job Description */}
          <div className="mt-6">
            <label className="block text-lg font-semibold mb-2">
              📋 Job Description
            </label>

            <textarea
              rows="8"
              value={jobDescription}
              onChange={(e) =>
                setJobDescription(e.target.value)
              }
              placeholder="Paste the job description here..."
              className="w-full border border-gray-300 rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Analyze Button */}
          <button
            onClick={handleUpload}
            disabled={loading}
            className="w-full mt-6 bg-gradient-to-r from-blue-600 to-purple-600 text-white py-4 rounded-xl font-semibold text-lg hover:scale-[1.01] transition disabled:opacity-50"
          >
            {loading
              ? "🔍 Analyzing Resume..."
              : "🚀 Upload & Analyze"}
          </button>

          {/* Loading */}
          {loading && (
            <div className="mt-6 text-center">
              <div className="animate-pulse text-blue-600 font-medium">
                AI is reviewing your resume...
              </div>
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="mt-6 bg-red-50 border border-red-200 text-red-600 p-4 rounded-xl">
              {error}
            </div>
          )}

          {/* ATS Score */}
          {score > 0 && (
            <div className="mt-8 bg-slate-50 rounded-2xl p-6">
              <div className="flex justify-between items-center mb-3">
                <h2 className="text-xl font-bold">
                  ATS Score
                </h2>

                <span className="text-2xl font-bold text-green-600">
                  {score}/100
                </span>
              </div>

              <div className="w-full bg-gray-200 h-5 rounded-full overflow-hidden">
                <div
                  className="h-5 bg-gradient-to-r from-green-500 to-emerald-600 transition-all duration-700"
                  style={{
                    width: `${score}%`,
                  }}
                />
              </div>

              <p className="mt-3 text-gray-600">
                {score >= 80
                  ? "Excellent ATS compatibility"
                  : score >= 60
                  ? "Good ATS compatibility"
                  : "Needs optimization"}
              </p>
            </div>
          )}

          {/* Job Match Score */}
          {jobDescription.trim() && matchScore > 0 && (
            <div className="mt-6 bg-blue-50 rounded-2xl p-6">
              <div className="flex justify-between items-center mb-3">
                <h2 className="text-xl font-bold">
                  🎯 Job Match Score
                </h2>

                <span className="text-2xl font-bold text-blue-600">
                  {matchScore}%
                </span>
              </div>

              <div className="w-full bg-gray-200 h-5 rounded-full overflow-hidden">
                <div
                  className="h-5 bg-gradient-to-r from-blue-500 to-purple-600 transition-all duration-700"
                  style={{
                    width: `${matchScore}%`,
                  }}
                />
              </div>

              <p className="mt-3 text-gray-600">
                {matchScore >= 80
                  ? "Excellent match for this role"
                  : matchScore >= 60
                  ? "Good match for this role"
                  : "Resume needs more relevant keywords"}
              </p>
            </div>
          )}
          {missingKeywords.length > 0 && (
  <div className="mt-6 bg-red-50 border border-red-200 rounded-2xl p-6">
    <h2 className="text-xl font-bold mb-4">
      ❌ Missing Keywords
    </h2>

    <div className="flex flex-wrap gap-2">
      {missingKeywords.map((word, index) => (
        <span
          key={index}
          className="bg-red-100 text-red-700 px-3 py-1 rounded-full text-sm font-medium"
        >
          {word}
        </span>
      ))}
    </div>

    <p className="mt-4 text-gray-600 text-sm">
      Add these keywords naturally to your
      resume if they match your experience.
    </p>
  </div>
)}

          {/* Analysis */}
          {analysis && (
            <div className="mt-8">
              <div className="bg-slate-50 rounded-2xl p-6">
                <h2 className="text-2xl font-bold mb-5">
                  AI Resume Review
                </h2>

                <div className="prose max-w-none">
                  <ReactMarkdown>
                    {analysis}
                  </ReactMarkdown>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}