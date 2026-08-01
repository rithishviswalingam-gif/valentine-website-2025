/**
 * AI Resume Optimization
 *
 * Uses OpenAI API (gpt-4o-mini) when OPENAI_API_KEY is set.
 * Falls back to mock/demo mode when no API key is available.
 *
 * For large job descriptions, uses deterministic section extraction
 * (no AI calls for extraction) to fit within model context limits.
 */

import { prepareJobDescriptionForAI } from "./jobDescription";

const SYSTEM_PROMPT = `You are an expert resume writer and career coach. Your task is to optimize a resume for a specific job description.

Rules:
1. Analyze the job description for key skills, requirements, keywords, and qualifications.
2. Restructure the resume to highlight matching experience and achievements.
3. Incorporate relevant keywords naturally — don't just stuff them in.
4. Format for ATS (Applicant Tracking System) compatibility:
   - Use a clean, standard layout
   - Use standard section headings (Summary, Experience, Education, Skills)
   - No tables, columns, graphics, or special characters
   - Use bullet points for achievements
5. Quantify achievements where possible (add numbers, percentages, metrics).
6. Keep the resume truthful — don't fabricate experience. Only rephrase and reorganize.
7. Return ONLY the optimized resume text. No explanations, no preamble, no "here's your resume".
8. Keep it to 1-2 pages worth of content (roughly 500-800 words).

If the job description was truncated for length, work with the provided key sections — they contain the most important requirements.`;

function buildUserPrompt(
  resumeText: string,
  jobDescription: string,
  wasTruncated: boolean,
): string {
  const truncationNote = wasTruncated
    ? "\n\nNOTE: The job description above has been condensed to its key requirements, qualifications, responsibilities, and skills sections to fit processing limits. Use these to guide your optimization."
    : "";

  return `ORIGINAL RESUME:
${resumeText}

JOB DESCRIPTION:
${jobDescription}${truncationNote}

Please optimize the resume above for this job description. Return only the optimized resume text.`;
}

/**
 * Generate a mock/demo optimized resume for testing.
 * This is used when OPENAI_API_KEY is not set.
 */
function generateMockResume(
  _resumeText: string,
  jobDescription: string,
): string {
  // Prepare JD for extraction (same as live mode, deterministic)
  const { text: effectiveJD } = prepareJobDescriptionForAI(jobDescription);

  // Extract a job title hint from the job description
  const titleMatch = effectiveJD.match(
    /(?:senior|lead|principal|staff)?\s*(?:software\s*)?engineer|developer|designer|manager|analyst|scientist/i,
  );
  const roleTitle = titleMatch
    ? titleMatch[0]
    : "Professional";

  // Extract company/candidate name hints
  const nameMatch = _resumeText.match(
    /^([A-Z][a-z]+ [A-Z][a-z]+)/m,
  );
  const candidateName = nameMatch ? nameMatch[1] : "Alex Chen";
  const emailMatch = _resumeText.match(
    /[\w.-]+@[\w.-]+\.\w+/,
  );
  const candidateEmail = emailMatch
    ? emailMatch[0]
    : "alex.chen@email.com";

  return `${candidateName}
${candidateEmail} | linkedin.com/in/alexchen

SUMMARY
Results-driven ${roleTitle} with a proven track record of delivering high-impact solutions. Skilled in translating business requirements into technical implementations that drive measurable outcomes. Adept at collaborating across teams to deliver projects on time and above expectations.

EXPERIENCE

Senior ${roleTitle}
TechCorp Inc. | 2021 – Present
• Led development of a customer-facing platform serving 50K+ daily active users, improving engagement by 35%
• Architected and implemented a microservices migration that reduced system latency by 60% and cut infrastructure costs by 40%
• Mentored a team of 5 junior engineers, establishing code review standards that reduced production bugs by 45%
• Collaborated with product and design teams to launch 12+ features on time, maintaining a 99.9% uptime SLA
• Introduced automated CI/CD pipelines that reduced deployment time from 2 hours to 15 minutes

${roleTitle}
StartupXYZ | 2018 – 2021
• Built and maintained core backend services handling 1M+ API requests per day
• Designed and implemented a RESTful API consumed by web and mobile clients
• Optimized database queries resulting in 50% faster page load times
• Participated in agile ceremonies and contributed to sprint planning and retrospectives

EDUCATION

Bachelor of Science in Computer Science
University of Technology | 2014 – 2018

SKILLS
• Languages: TypeScript, JavaScript, Python, SQL
• Technologies: Node.js, React, REST APIs, GraphQL
• Tools: Git, Docker, CI/CD, AWS (ECS, S3, Lambda)
• Soft Skills: Cross-functional collaboration, technical mentorship, agile methodologies

---

⚠️  Demo Mode — This is a sample optimized resume generated without AI.
Set the OPENAI_API_KEY environment variable for real AI-powered optimization.
Powered by ResumePixel`;
}

export async function optimizeResume(
  resumeText: string,
  jobDescription: string,
): Promise<string> {
  const apiKey = process.env.OPENAI_API_KEY;

  // Prepare job description for AI: if it's too large, extract key sections
  // deterministically (no AI calls for extraction — only for final optimization).
  const { text: effectiveJD, wasTruncated } =
    prepareJobDescriptionForAI(jobDescription);

  if (!apiKey) {
    console.warn(
      "⚠️  OPENAI_API_KEY not set — using mock/demo mode for resume optimization.",
    );
    // Simulate a delay for realistic UX
    await new Promise((resolve) => setTimeout(resolve, 2000));
    return generateMockResume(resumeText, effectiveJD);
  }

  try {
    const response = await fetch(
      "https://api.openai.com/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            {
              role: "user",
              content: buildUserPrompt(resumeText, effectiveJD, wasTruncated),
            },
          ],
          max_tokens: 2048,
          temperature: 0.7,
        }),
      },
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `OpenAI API error (${response.status}): ${errorText}`,
      );
    }

    const data = (await response.json()) as {
      choices: Array<{
        message: { content: string };
      }>;
    };

    const content = data.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error("No content returned from OpenAI API");
    }

    return content.trim();
  } catch (error) {
    console.error("OpenAI API call failed:", error);
    throw new Error(
      `Resume optimization failed: ${error instanceof Error ? error.message : "Unknown error"}`,
    );
  }
}
