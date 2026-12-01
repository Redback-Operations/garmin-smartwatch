
import { useState } from "react";

import "./RunningAssistant.css";

type RunMetrics = {

  distanceKm: number;

  durationSeconds: number;

  averageCadence: number | null;

  averageHeartRate: number | null;

};

export default function RunningAssistant({

  metrics,

}: {

  metrics: RunMetrics;

}) {

  const [question, setQuestion] = useState("");

  const [response, setResponse] = useState("");

  const [loading, setLoading] = useState(false);

  async function generateInsights() {

    setLoading(true);

    setResponse("");

    try {

      const result = await fetch("/api/running-insights", {

        method: "POST",

        headers: {

          "Content-Type": "application/json",

        },

        body: JSON.stringify({

          metrics,

          question: question.trim(),

        }),

      });

      if (!result.ok) {

        throw new Error("Request failed");

      }

      const data = await result.json();

      if (typeof data.insight !== "string") {

        throw new Error("Invalid response");

      }

      setResponse(data.insight);

    } catch {

      setResponse(

        "The AI service is currently unavailable. Please try again later."

      );

    } finally {

      setLoading(false);

    }

  }

  return (

    <section className="run-card running-assistant">

      <h2>AI Running Assistant</h2>

      <p className="run-muted">

        Explore your running performance using AI-generated insights.

      </p>

      <label htmlFor="running-question">

        Ask a question about your run

      </label>

      <textarea

        id="running-question"

        value={question}

        onChange={(event) => setQuestion(event.target.value)}

        placeholder="How consistent was my running cadence?"

        maxLength={500}

        rows={3}

      />

      <button

        type="button"

        onClick={generateInsights}

        disabled={loading}

      >

        {loading ? "Generating..." : "Generate AI Insights"}

      </button>

      {response && (

        <div className="assistant-response" aria-live="polite">

          {response}

        </div>

      )}

      <small className="run-muted">

        AI insights are informational and are not medical advice.

      </small>

    </section>

  );

}

