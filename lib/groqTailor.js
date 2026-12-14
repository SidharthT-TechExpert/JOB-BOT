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
      }),
      signal: AbortSignal.timeout(15000)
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
  const role = job.title || 'Full Stack Developer';
  const matchedStack = (job.matchedKeywords || []).slice(0, 4).join(', ') || 'JavaScript, Node.js, React, NestJS, MongoDB, and SQL';

  if (apiKey) {
    const prompt = `You are a technical career advisor for Sidharth T, a Full Stack Developer specializing in JavaScript, Node.js, NestJS, React, MongoDB, and PostgreSQL/SQL.
Company: ${company}
Job Title: ${role}
Matched Tech Stack: ${matchedStack}

Generate a concise JSON response with:
1. "whyUs": 2-sentence genuine answer for why Sidharth wants to join ${company} for this ${role} position.
2. "hardestBug": 3-sentence technical answer detailing a real challenge solved and technical decision made in Speak & Shine (WhatsApp automation / 93% RAM reduction), HIRED (NestJS + React auth & B2B dispatch), or QuickBite (multi-role NestJS RBAC & PostgreSQL ACID locking).
3. "interviewQuestions": array of 2 likely technical questions ${company} will ask for ${role}, plus 1-sentence recommended talking points.

Return ONLY valid raw JSON with keys: "whyUs", "hardestBug", "interviewQuestions".`;

    const llmOutput = await callGroqLLM(prompt, apiKey);
    if (llmOutput) {
      try {
        const parsed = JSON.parse(llmOutput.replace(/^```json\s*/i, '').replace(/```\s*$/i, ''));
        if (parsed && typeof parsed.whyUs === 'string' && typeof parsed.hardestBug === 'string' && Array.isArray(parsed.interviewQuestions)) {
          return parsed;
        }
      } catch (_) {
        // Fall back to deterministic generator if JSON parse fails
      }
    }
  }

  return {
    whyUs: `I am excited about ${company}'s engineering work and see a strong match with my hands-on experience shipping production systems in ${matchedStack}. I want to contribute directly to ${company}'s ${role} roadmap by building reliable APIs, clean React interfaces, and well-tested database workflows.`,
    hardestBug: `In Speak & Shine, uploading full video streams caused server memory exhaustion under concurrent users. I moved frame extraction to the browser (16 frames + WebRTC/RNNoise preprocessing), reducing server RAM usage by 93%, and paired it with Redis queue controls and retry-safe WhatsApp/API webhooks so concurrent analyses stayed stable.`,
    interviewQuestions: [
      {
        question: `How do you design full-stack authentication, RBAC, and database integrity in Node.js/NestJS?`,
        tip: `Walk through HIRED and QuickBite: Argon2id hashing, dual-mode JWT rotation, default-deny NestJS guards, and PostgreSQL/Prisma ACID transactions.`
      },
      {
        question: `How do you handle third-party API failures, webhooks, and frontend state synchronization?`,
        tip: `Reference Speak & Shine's WhatsApp/Groq API retries, idempotent webhook handling, and React + WebSocket/Redis state updates.`
      }
    ]
  };
}

module.exports = { generateDeepTailoring };
