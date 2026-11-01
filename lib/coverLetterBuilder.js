/**
 * lib/coverLetterBuilder.js
 * Generates tailored high-converting cold pitches and cover notes.
 */

function generateColdPitch(profile, job) {
  const company = job.company || 'Hiring Team';
  const title = job.title || 'Software Engineer';
  const keySkills = (job.matchedKeywords || []).slice(0, 3).join(', ') || 'Node.js, React, and MongoDB';

  const pitchText = `Hi ${company} Hiring Team,

I came across your opening for the ${title} role and noticed your strong focus on ${keySkills} — this aligns directly with my engineering background.

A quick snapshot of what I bring to ${company}:
• Full-Stack Architecture: Built production systems with Node.js, NestJS, React, MongoDB, and SQL.
• Scalability & Real-Time Systems: Architected QuickBite, an enterprise 4-tier restaurant management engine with live WebSocket queues and automated Razorpay billing.
• AI & Modern Pipelines: Developed Speak & Shine, an AI-powered communication platform with WebSocket rooms, Groq AI inference, and Cloudflare R2 storage.

I would love to bring this experience to ${company}. You can explore my live portfolio and architecture breakdowns here:
• Portfolio: ${profile.portfolio}
• GitHub: ${profile.github}
• LinkedIn: ${profile.linkedin}

Looking forward to connecting!

Best regards,
${profile.name}
${profile.email}`;

  return pitchText;
}

module.exports = { generateColdPitch };
