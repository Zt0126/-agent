const OLD_KEY = 'careerpilot-ai-history'
export const STORAGE_KEY = 'jobradar-ai-history'

// Migrate data from old branding key to new key (one-time, runs on first read)
try {
  const oldData = localStorage.getItem(OLD_KEY)
  if (oldData) {
    localStorage.setItem(STORAGE_KEY, oldData)
    localStorage.removeItem(OLD_KEY)
  }
} catch {
  // localStorage unavailable — ignore
}

export function normalizeRecord(record) {
  return {
    ...record,
    profile: record.profile ?? {
      identity: record.identity ?? '',
      targetRole: record.targetRole ?? '',
      targetCity: record.targetCity ?? '',
      expectedSalary: record.expectedSalary ?? '',
    },
    overallScore: record.overallScore ?? record.matchScore ?? record.score ?? 0,
    roleFitScore: record.roleFitScore ?? record.matchScore ?? 0,
    keywordCoverageScore: record.keywordCoverageScore ?? 0,
    skillCoverageScore: record.skillCoverageScore ?? record.keywordCoverageScore ?? 0,
    projectQualityScore: record.projectQualityScore ?? 0,
    expressionScore: record.expressionScore ?? 0,
    outcomeScore: record.outcomeScore ?? 0,
    resumeText: record.resumeText ?? record.resume ?? '',
    jobText: record.jobText ?? record.jobDescription ?? record.jd ?? '',
    strengths: record.strengths ?? [],
    weaknesses: record.weaknesses ?? [],
    resumeSuggestions: record.resumeSuggestions ?? record.suggestions ?? [],
    optimizedResume: record.optimizedResume ?? null,
    optimizedResumeText: record.optimizedResumeText ?? '',
    rewrittenResumeBullets: record.rewrittenResumeBullets ?? record.rewriteExamples ?? [],
    rewriteExamples: record.rewriteExamples ?? record.rewrittenResumeBullets ?? [],
    emailTemplate: record.emailTemplate ?? record.email ?? '',
    interviewQuestions:
      record.interviewQuestions && !Array.isArray(record.interviewQuestions)
        ? {
            ...record.interviewQuestions,
            general: record.interviewQuestions.general ?? record.interviewQuestions.basic ?? [],
            roleRelated:
              record.interviewQuestions.roleRelated ?? record.interviewQuestions.advanced ?? [],
            projectDeepDive:
              record.interviewQuestions.projectDeepDive ?? record.interviewQuestions.scenario ?? [],
            stress: record.interviewQuestions.stress ?? [],
          }
        : {
            basic: record.interviewQuestions ?? [],
            advanced: [],
            scenario: [],
            general: record.interviewQuestions ?? [],
            roleRelated: [],
            projectDeepDive: [],
            stress: [],
          },
  }
}

export function readHistory() {
  try {
    const records = JSON.parse(localStorage.getItem(STORAGE_KEY))
    return Array.isArray(records) ? records.map(normalizeRecord) : []
  } catch {
    return []
  }
}

export function writeHistory(records) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records))
}

export function saveHistoryRecord(record) {
  const nextRecord = normalizeRecord(record)
  const records = [
    nextRecord,
    ...readHistory().filter((item) => item.id !== nextRecord.id),
  ].slice(0, 24)
  writeHistory(records)
  return records
}

export function deleteHistoryRecord(id) {
  const records = readHistory().filter((item) => item.id !== id)
  writeHistory(records)
  return records
}

export function clearHistory() {
  writeHistory([])
}
