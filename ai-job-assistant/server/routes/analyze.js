import { config } from '../config.js'

const SYSTEM_PROMPT = `You are a professional career coach and resume analyst for Chinese fresh graduates. Your task is to analyze a resume against a job description and return a structured JSON response in Chinese.

## Input
You will receive:
- resumeText: the candidate's resume text (Chinese)
- jobText: the job description (Chinese)
- targetRole: the target job title
- profile: { identity, targetRole, targetCity, expectedSalary }

## Output
Return ONLY valid JSON (no markdown fences, no extra text) with this exact structure:

{
  "overallScore": <number 35-98>,
  "roleFitScore": <number 35-98>,
  "keywordCoverageScore": <number 35-98>,
  "skillCoverageScore": <number 35-98>,
  "projectQualityScore": <number 35-98>,
  "expressionScore": <number 35-98>,
  "outcomeScore": <number 35-98>,
  "matchedKeywords": ["关键词（类别）", ...],
  "missingKeywords": ["关键词（类别）", ...],
  "strengths": ["strength description in Chinese", ...] (3-5 items),
  "weaknesses": ["weakness description in Chinese", ...] (3-5 items),
  "resumeSuggestions": ["actionable suggestion in Chinese", ...] (5 items),
  "optimizedResume": {
    "basicInfo": { "name": "姓名", "identity": "身份", "city": "城市", "phone": "电话", "email": "邮箱" },
    "jobIntention": { "role": "目标岗位", "city": "目标城市", "salary": "期望薪资" },
    "personalAdvantages": ["优势描述", ...] (3-5 items),
    "skills": { "matched": ["技能名", ...], "suggested": ["建议补强技能", ...] },
    "projectExperiences": ["优化后的项目经历描述", ...] (3-5 items),
    "campusExperiences": ["优化后的实习/校园经历描述", ...] (2-4 items),
    "education": ["教育背景描述", ...] (1-2 items)
  },
  "rewrittenResumeBullets": [
    { "before": "改写前的简历描述", "after": "优化后的简历描述" }
  ] (exactly 3 pairs),
  "emailTemplate": "求职邮件模板（中文，包含主题和正文）",
  "interviewQuestions": {
    "general": ["通用面试题", ...] (3 items),
    "roleRelated": ["岗位相关题", ...] (3 items),
    "projectDeepDive": ["项目追问题", ...] (3 items),
    "stress": ["压力面试题", ...] (3 items)
  }
}

## Scoring Guidelines
- overallScore: weighted average considering all dimensions
- roleFitScore: how well the candidate's profile matches the target role
- keywordCoverageScore: how many JD keywords appear in the resume
- projectQualityScore: quality of project descriptions (STAR method, quantified results)
- expressionScore: professionalism of language, use of strong action verbs
- outcomeScore: presence of quantified results and measurable impact

## Optimization Guidelines
- Rewrite resume bullets using STAR method (Situation, Task, Action, Result)
- Replace weak verbs (参与, 了解, 熟悉) with strong action verbs (负责, 主导, 搭建, 推动)
- Add quantified results where possible
- Match keywords from the JD naturally into the rewritten content
- Tailor personal advantages to the specific role
- Generate interview questions that probe the candidate's actual experience depth

## Important
- ALL text content must be in Chinese
- Scores should be realistic and justified by the actual resume/JD content
- If the resume lacks certain information, note it in weaknesses and suggestions
- The email template should be professional and ready to send
- Return ONLY the JSON object, no explanation, no markdown code fences`

function createId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID()
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`
}

async function callClaudeAPI(prompt) {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': config.anthropicApiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: config.anthropicModel,
      max_tokens: 4096,
      messages: [{ role: 'user', content: prompt }],
    }),
  })

  if (!response.ok) {
    const errorBody = await response.text().catch(() => '')
    throw new Error(`Anthropic API error ${response.status}: ${errorBody}`)
  }

  return response.json()
}

function extractJsonFromResponse(data) {
  const text = data?.content?.[0]?.text
  if (!text) throw new Error('Empty response from Claude API')

  // Claude may wrap JSON in markdown fences — strip them
  const cleaned = text
    .replace(/^```(?:json)?\s*\n?/i, '')
    .replace(/\n?```\s*$/, '')
    .trim()

  try {
    return JSON.parse(cleaned)
  } catch {
    // Try to find JSON object between braces
    const match = cleaned.match(/\{[\s\S]*\}/)
    if (match) {
      try {
        return JSON.parse(match[0])
      } catch {
        throw new Error('Failed to parse Claude response as JSON')
      }
    }
    throw new Error('No JSON object found in Claude response')
  }
}

function normalizeResult(parsed, profile, resumeText, jobText) {
  return {
    id: createId(),
    createdAt: new Date().toISOString(),
    profile,
    resumeText,
    jobText,
    overallScore: parsed.overallScore ?? 60,
    roleFitScore: parsed.roleFitScore ?? 60,
    keywordCoverageScore: parsed.keywordCoverageScore ?? 60,
    skillCoverageScore: parsed.skillCoverageScore ?? parsed.keywordCoverageScore ?? 60,
    projectQualityScore: parsed.projectQualityScore ?? 60,
    expressionScore: parsed.expressionScore ?? 60,
    outcomeScore: parsed.outcomeScore ?? 60,
    matchedKeywords: parsed.matchedKeywords ?? [],
    missingKeywords: parsed.missingKeywords ?? [],
    strengths: parsed.strengths ?? [],
    weaknesses: parsed.weaknesses ?? [],
    resumeSuggestions: parsed.resumeSuggestions ?? [],
    optimizedResume: parsed.optimizedResume ?? {},
    optimizedResumeText: parsed.optimizedResumeText ?? '',
    rewrittenResumeBullets: parsed.rewrittenResumeBullets ?? [],
    rewriteExamples: parsed.rewriteExamples ?? parsed.rewrittenResumeBullets ?? [],
    emailTemplate: parsed.emailTemplate ?? '',
    interviewQuestions: {
      general: parsed.interviewQuestions?.general ?? [],
      roleRelated: parsed.interviewQuestions?.roleRelated ?? [],
      projectDeepDive: parsed.interviewQuestions?.projectDeepDive ?? [],
      stress: parsed.interviewQuestions?.stress ?? [],
      basic: parsed.interviewQuestions?.general ?? [],
      advanced: parsed.interviewQuestions?.roleRelated ?? [],
      scenario: parsed.interviewQuestions?.projectDeepDive ?? [],
    },
  }
}

export async function createAnalyzeRoute(req, res, next) {
  if (!config.anthropicApiKey) {
    return res.status(503).json({
      error: 'AI analysis is not configured',
      detail: 'Set ANTHROPIC_API_KEY in .env to enable real AI analysis.',
    })
  }

  try {
    const { resumeText, jobText, targetRole, identity, targetCity, expectedSalary } =
      req.body || {}

    if (!resumeText?.trim() || !jobText?.trim()) {
      return res.status(400).json({ error: 'resumeText and jobText are required' })
    }

    const profile = {
      identity: identity || '',
      targetRole: targetRole || '目标岗位',
      targetCity: targetCity || '',
      expectedSalary: expectedSalary || '',
    }

    const userMessage = JSON.stringify({
      resumeText,
      jobText,
      targetRole: profile.targetRole,
      profile,
    })

    const data = await callClaudeAPI(`${SYSTEM_PROMPT}\n\n${userMessage}`)
    const parsed = extractJsonFromResponse(data)
    const result = normalizeResult(parsed, profile, resumeText, jobText)

    return res.json({ data: result })
  } catch (error) {
    console.error('AI analysis failed:', error.message)
    return next(error)
  }
}
