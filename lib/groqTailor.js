/**
 * lib/groqTailor.js
 * Deep tailoring engine using Groq API (Llama 3.3 70B) or smart deterministic generator.
 * Generates tailored screening question answers and interview cheat sheets for each company.
 */

async function callGroqLLM(prompt, apiKey) {
  try {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.5,
        max_tokens: 800
      })
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.choices?.[0]?.message?.content?.trim();
  } catch (err) {
    return null;
  }
}

async function generateDeepTailoring(profile, job, apiKey = process.env.GROQ_API_KEY) {
  const company = job.company || 'the company';
  const role = job.title || 'Software Engineer';
  const matchedStack = (job.matchedKeywords || []).slice(0, 4).join(', ') || 'Node.js, React, and SQL';

  // 1. If Groq API Key is provided, use LLM
  if (apiKey) {
    const prompt = `You are an elite career advisor for Sidharth T, a Junior Full-Stack Developer specializing in Node.js, NestJS, React, MongoDB, SQL.
Company: ${company}
Job Title: ${role}
Matched Tech Stack: ${matchedStack}

Generate a concise JSON response with:
1. "whyUs": 2-sentence genuine answer for why Sidharth wants to join ${company}.
2. "hardestBug": 3-sentence technical answer detailing a real challenge (e.g. race condition during inventory checkout in Electro, or low-latency WebSocket sync in QuickBite).
3. "interviewQuestions": array of 2 likely technical questions ${company} will ask, plus 1-sentence recommended talking points.

Return ONLY valid raw JSON with keys: "whyUs", "hardestBug", "interviewQuestions".`;

    const llmOutput = await callGroqLLM(prompt, apiKey);
    if (llmOutput) {
      try {
        const parsed = JSON.parse(llmOutput.replace(/^```json\s*/i, '').replace(/```\s*$/i, ''));
        return parsed;
      } catch (e) {
        // Fall back to template if parse fails
      }
    }
  }

  // 2. High-Fidelity Smart Fallback (100% Free, Zero API Key required)
  return {
    whyUs: `I am excited about ${company}'s work and see an immediate alignment with my background building high-reliability backend APIs and responsive user interfaces with ${matchedStack}. I want to contribute to ${company}'s production systems while learning alongside an engineering team that values clean architecture and performance.`,
    hardestBug: `While engineering the inventory pipeline for Electro, concurrent checkouts caused race conditions and negative inventory stock. I resolved this by designing an idempotent stock reservation system using Redis atomic operations and distributed locks, ensuring zero oversells and consistent state across Razorpay webhook callbacks.`,
    interviewQuestions: [
      {
        question: `How do you handle real-time concurrency and state synchronization?`,
        tip: `Discuss QuickBite's WebSocket architecture and how you segregated kitchen queues and customer reservation slots.`
      },
      {
        question: `How do you secure Node.js APIs in production?`,
        tip: `Mention your security implementation in Speak & Shine: JWT rotation with reuse detection, Argon2 hashing, 4-tier RBAC, and Helmet CSP.`
      }
    ]
  };
}

module.exports = { generateDeepTailoring };
