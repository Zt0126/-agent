import type { AnalysisResult } from "@/types"

// ============================================================
// Keyword rules and category definitions (ported from analyzeResume.js)
// ============================================================

const CATEGORY_LABELS: Record<string, string> = {
  technical: "技术技能",
  office: "办公工具",
  ai: "AI 工具",
  data: "数据能力",
  communication: "沟通能力",
  project: "项目经验",
  responsibility: "岗位职责",
}

interface KeywordRule {
  label: string
  category: string
  aliases: string[]
}

const KEYWORD_RULES: KeywordRule[] = [
  { label: "React", category: "technical", aliases: ["react", "前端框架", "组件化", "hooks"] },
  { label: "Vue", category: "technical", aliases: ["vue", "vue3", "pinia"] },
  { label: "JavaScript", category: "technical", aliases: ["javascript", "js", "es6"] },
  { label: "TypeScript", category: "technical", aliases: ["typescript", "ts"] },
  { label: "Python", category: "technical", aliases: ["python", "pandas", "爬虫"] },
  { label: "SQL", category: "technical", aliases: ["sql", "mysql", "postgresql", "数据库", "数据查询"] },
  { label: "HTML/CSS", category: "technical", aliases: ["html", "css", "页面还原", "响应式"] },
  { label: "接口联调", category: "technical", aliases: ["接口", "api", "联调", "http"] },
  { label: "Excel", category: "office", aliases: ["excel", "透视表", "vlookup", "数据表", "函数"] },
  { label: "PPT", category: "office", aliases: ["ppt", "powerpoint", "汇报材料", "演示文稿"] },
  { label: "Word/文档", category: "office", aliases: ["word", "文档", "说明文档", "需求文档"] },
  { label: "Figma", category: "office", aliases: ["figma", "原型图", "设计稿"] },
  { label: "Axure", category: "office", aliases: ["axure", "rp", "交互原型"] },
  { label: "AIGC", category: "ai", aliases: ["aigc", "生成式 ai", "生成式人工智能"] },
  { label: "大模型/LLM", category: "ai", aliases: ["大模型", "llm", "gpt", "chatgpt", "通义", "kimi"] },
  { label: "Prompt 设计", category: "ai", aliases: ["prompt", "提示词", "提示工程"] },
  { label: "AI 工作流", category: "ai", aliases: ["智能体", "agent", "工作流", "自动化"] },
  { label: "数据分析", category: "data", aliases: ["数据分析", "数据清洗", "数据处理", "分析报告"] },
  { label: "指标体系", category: "data", aliases: ["指标", "指标体系", "北极星指标", "口径"] },
  { label: "数据可视化", category: "data", aliases: ["数据可视化", "看板", "dashboard", "bi"] },
  { label: "用户研究", category: "data", aliases: ["用户研究", "用户访谈", "调研", "问卷"] },
  { label: "竞品分析", category: "data", aliases: ["竞品分析", "市场分析", "行业分析"] },
  { label: "沟通表达", category: "communication", aliases: ["沟通", "表达", "汇报", "讲解"] },
  { label: "跨部门协作", category: "communication", aliases: ["跨部门", "协同", "协调", "对齐"] },
  { label: "需求澄清", category: "communication", aliases: ["需求澄清", "需求沟通", "访谈", "确认需求"] },
  { label: "书面表达", category: "communication", aliases: ["文档撰写", "周报", "复盘文档", "会议纪要"] },
  { label: "项目管理", category: "project", aliases: ["项目管理", "排期", "里程碑", "推进"] },
  { label: "实习经历", category: "project", aliases: ["实习", "intern", "校招", "校园经历"] },
  { label: "独立负责模块", category: "project", aliases: ["独立负责", "负责模块", "主导", "owner"] },
  { label: "上线交付", category: "project", aliases: ["上线", "交付", "落地", "发布"] },
  { label: "复盘优化", category: "project", aliases: ["复盘", "优化", "迭代", "改进"] },
  { label: "需求分析", category: "responsibility", aliases: ["需求分析", "需求拆解", "prd", "用户故事"] },
  { label: "原型设计", category: "responsibility", aliases: ["原型", "交互设计", "产品设计"] },
  { label: "版本迭代", category: "responsibility", aliases: ["版本迭代", "迭代计划", "版本规划"] },
  { label: "用户反馈整理", category: "responsibility", aliases: ["用户反馈", "反馈整理", "客诉", "问题收集"] },
  { label: "运营增长", category: "responsibility", aliases: ["运营", "增长", "转化率", "留存", "拉新"] },
  { label: "报表分析", category: "responsibility", aliases: ["报表", "周报", "日报", "月报"] },
]

const ROLE_KEYWORDS: Record<string, string[]> = {
  "前端开发工程师": ["React", "JavaScript", "TypeScript", "HTML/CSS", "接口联调", "项目管理"],
  "产品经理": ["需求分析", "原型设计", "用户研究", "竞品分析", "数据分析", "跨部门协作"],
  "数据分析师": ["SQL", "Python", "Excel", "数据分析", "指标体系", "数据可视化"],
  "AI 产品助理": ["AIGC", "大模型/LLM", "Prompt 设计", "需求分析", "用户研究", "数据分析"],
  "运营专员": ["运营增长", "Excel", "数据分析", "用户反馈整理", "报表分析", "沟通表达"],
}

const ACTION_VERBS = ["负责", "主导", "推进", "搭建", "设计", "分析", "优化", "落地", "协助", "输出", "完成"]
const RESULT_WORDS = ["提升", "降低", "增长", "减少", "节省", "转化", "留存", "上线", "交付", "获得", "支持"]
const WEAK_WORDS = ["熟悉", "了解", "参与", "学习过", "有一定", "相关工作"]

// ============================================================
// Utility functions
// ============================================================

function normalizeText(text: string): string {
  return String(text ?? "").toLowerCase().replace(/\s+/g, " ")
}

function includesAny(text: string, aliases: string[]): boolean {
  const normalized = normalizeText(text)
  return aliases.some((alias) => normalized.includes(alias.toLowerCase()))
}

function uniqueByLabel(items: KeywordRule[]): KeywordRule[] {
  return Array.from(new Map(items.map((item) => [item.label, item])).values())
}

function extractKeywords(text: string): KeywordRule[] {
  return KEYWORD_RULES.filter((rule) => includesAny(text, [rule.label, ...rule.aliases]))
}

function extractJdKeywords(jobText: string, targetRole: string): KeywordRule[] {
  const fromJd = extractKeywords(jobText)
  const roleFallback = KEYWORD_RULES.filter((rule) =>
    (ROLE_KEYWORDS[targetRole] ?? []).includes(rule.label),
  )
  return uniqueByLabel([...fromJd, ...roleFallback])
}

function isKeywordMatched(rule: KeywordRule, resumeText: string): boolean {
  return includesAny(resumeText, [rule.label, ...rule.aliases])
}

function clampScore(value: number, min = 35, max = 98): number {
  return Math.max(min, Math.min(max, Math.round(value)))
}

function percentScore(part: number, total: number): number {
  if (!total) return 68
  return clampScore((part / total) * 100)
}

function countOccurrences(text: string, words: string[]): number {
  return words.reduce((count, word) => count + (normalizeText(text).includes(word.toLowerCase()) ? 1 : 0), 0)
}

function extractNumbers(text: string): string[] {
  return String(text ?? "").match(/\d+(?:\.\d+)?\s*(?:%|人|个|次|天|周|月|万|小时|家|条|份|分|元|k|K)?/g) ?? []
}

function hasQuantifiedOutcome(text: string): boolean {
  return /(\d+%|\d+\s*(人|个|次|天|周|月|万|小时|家|条|份|分|元|k|K)|提升|降低|增长|节省|减少|转化|留存|上线)/.test(text)
}

function groupByCategory(rules: KeywordRule[]): Record<string, string[]> {
  return rules.reduce(
    (groups, rule) => {
      const category = CATEGORY_LABELS[rule.category]
      groups[category] = groups[category] ? [...groups[category], rule.label] : [rule.label]
      return groups
    },
    {} as Record<string, string[]>,
  )
}

function formatKeyword(rule: KeywordRule): string {
  return `${rule.label}（${CATEGORY_LABELS[rule.category]}）`
}

function getTopLabels(rules: KeywordRule[], max = 3): string {
  return rules.slice(0, max).map((rule) => rule.label).join("、") || "岗位核心能力"
}

// ============================================================
// Analysis builders
// ============================================================

interface BuildContext {
  matchedRules: KeywordRule[]
  missingRules: KeywordRule[]
  resumeText: string
  targetRole: string
  projectQualityScore: number
  outcomeScore: number
  expressionScore: number
}

function buildStrengths(ctx: BuildContext): string[] {
  const strengths: string[] = []
  const matchedByCategory = groupByCategory(ctx.matchedRules)

  Object.entries(matchedByCategory)
    .slice(0, 3)
    .forEach(([category, labels]) => {
      strengths.push(
        `简历已覆盖 JD 中的${category}要求：${labels.slice(0, 4).join("、")}，可作为简历摘要和面试开场的主证据。`,
      )
    })

  if (ctx.projectQualityScore >= 75) {
    strengths.push("项目经历有明确任务动作，适合继续补充「背景、行动、结果」三段式描述。")
  }

  if (ctx.outcomeScore >= 78) {
    strengths.push(
      `简历中已经出现 ${extractNumbers(ctx.resumeText).slice(0, 3).join("、")} 等数字，可继续围绕效率、规模、转化或交付周期强化成果。`,
    )
  }

  return strengths.slice(0, 5)
}

function buildWeaknesses(ctx: BuildContext): string[] {
  const weaknesses: string[] = []
  const missingByCategory = groupByCategory(ctx.missingRules)

  Object.entries(missingByCategory)
    .slice(0, 3)
    .forEach(([category, labels]) => {
      weaknesses.push(
        `JD 明确需要${category}，但简历未直接出现：${labels.slice(0, 4).join("、")}。建议用项目、课程或实习证据补齐。`,
      )
    })

  if (ctx.outcomeScore < 70) {
    weaknesses.push("量化结果不足：当前经历更像职责罗列，缺少「做了多少、影响多大、节省多少时间」等可验证结果。")
  }

  if (ctx.expressionScore < 70 || countOccurrences(ctx.resumeText, WEAK_WORDS) >= 2) {
    weaknesses.push("表达偏泛：存在「参与、熟悉、了解」等弱动词，建议替换为「负责、搭建、输出、推动上线」等强动作。")
  }

  return weaknesses.slice(0, 5)
}

function buildSuggestions(ctx: BuildContext): string[] {
  const matchedText = getTopLabels(ctx.matchedRules)
  const missingText = getTopLabels(ctx.missingRules, 4)
  const firstMissing = ctx.missingRules[0]
  const hasNumbers = hasQuantifiedOutcome(ctx.resumeText)

  return [
    `把「${matchedText}」相关经历前置到简历前 1/3，并在每条经历末尾补一句结果，例如「支持上线、减少人工统计、提升反馈处理效率」。`,
    firstMissing
      ? `针对缺失项「${firstMissing.label}」，补充一个可证明的场景：使用什么工具、处理什么任务、交付什么材料、服务哪个团队。`
      : `当前关键词覆盖较完整，下一步重点打磨与「${ctx.targetRole}」最相关的一段代表项目。`,
    `围绕「${missingText}」建立技能证据链，不只写关键词本身，要写「在什么项目中使用、解决什么问题、产出什么结果」。`,
    hasNumbers
      ? "保留已有数字，并补充数字背后的业务含义，例如用户规模、处理频次、上线周期、效率变化或质量改善。"
      : "每段项目经历至少补 1 个数字：用户/样本数量、处理条数、周期、效率变化、转化率或交付次数。缺数字会明显拉低可信度。",
    `为「${ctx.targetRole}」准备 3 句简历摘要：目标岗位、最匹配能力、最能证明能力的一项成果，避免只写性格评价。`,
  ]
}

function buildRewrittenBullets(ctx: BuildContext) {
  const matchedText = getTopLabels(ctx.matchedRules, 2)
  const missingText = getTopLabels(ctx.missingRules, 2)

  return [
    {
      before: "参与项目需求分析，完成相关工作。",
      after: `围绕${ctx.targetRole}岗位要求，拆解目标用户在「${matchedText}」场景下的核心需求，整理需求清单和优先级，并输出可评审的方案文档。`,
    },
    {
      before: "负责数据整理和报告制作。",
      after: "使用 Excel/SQL 清洗并汇总业务数据，沉淀周度指标表和异常问题清单，帮助团队更快定位高频问题和优化方向。",
    },
    {
      before: "学习过相关工具，具备沟通能力。",
      after: `在项目推进中对齐研发、设计或运营同学的交付节点，基于「${missingText}」补充任务说明、验收标准和复盘结论。`,
    },
  ]
}

function buildInterviewQuestions(ctx: BuildContext) {
  const matchedText = getTopLabels(ctx.matchedRules, 3)
  const missingText = getTopLabels(ctx.missingRules, 3)

  return {
    general: [
      `请用 1 分钟介绍自己，并说明你为什么投递${ctx.targetRole}。`,
      `你目前最能证明「${matchedText}」能力的一段经历是什么？请讲清背景、行动和结果。`,
      "如果只能保留简历中的一个项目给面试官看，你会选哪个？为什么？",
    ],
    roleRelated: [
      `JD 中强调「${matchedText}」，你过去具体在哪个任务中用过？产出物是什么？`,
      `如果入职后第一个任务涉及「${missingText}」，你会如何在两周内补齐并交付？`,
      `你如何判断一个${ctx.targetRole}任务是否真正完成，而不是只完成了表面动作？`,
    ],
    projectDeepDive: [
      "请拆解一个项目：目标是什么、你负责哪一块、关键难点是什么、最后如何衡量结果？",
      "项目中如果协作方没有按时交付，你做过哪些推进或降级方案？",
      "你简历里的数据或成果数字是如何统计出来的？口径是什么？是否可复现？",
    ],
    stress: [
      `你的简历里缺少「${missingText}」的直接证据，为什么你认为自己仍然适合这个岗位？`,
      "如果面试官认为你的项目更像课程作业而不是真实业务，你会如何回应？",
      "如果入职后发现岗位节奏比预期快很多，你会如何保证前三周不掉队？",
    ],
    basic: [
      `请用 1 分钟介绍自己，并说明你为什么投递${ctx.targetRole}。`,
      `你目前最能证明「${matchedText}」能力的一段经历是什么？请讲清背景、行动和结果。`,
    ],
    advanced: [
      `JD 中强调「${matchedText}」，你过去具体在哪个任务中用过？产出物是什么？`,
      `如果入职后第一个任务涉及「${missingText}」，你会如何在两周内补齐并交付？`,
    ],
    scenario: [
      "项目中如果协作方没有按时交付，你做过哪些推进或降级方案？",
      `你的简历里缺少「${missingText}」的直接证据，为什么你认为自己仍然适合这个岗位？`,
    ],
  }
}

function takeResumeField(text: string, labels: string[]): string {
  for (const label of labels) {
    const pattern = new RegExp(`${label}\\s*[:：]\\s*([^\\n\\r，,；;|｜]+)`)
    const match = String(text ?? "").match(pattern)
    if (match?.[1]) return match[1].trim()
  }
  return ""
}

function extractResumeLines(text: string, keywordPattern: RegExp, max = 4): string[] {
  return String(text ?? "")
    .split(/\r?\n/)
    .map((line) => line.trim().replace(/^[-*•\d.、\s]+/, ""))
    .filter((line) => line.length >= 6 && line.length <= 140 && keywordPattern.test(line))
    .slice(0, max)
}

function getCandidateName(resumeText: string): string {
  const fieldName = takeResumeField(resumeText, ["姓名", "名字", "Name"])
  if (fieldName) return fieldName

  const firstLine = String(resumeText ?? "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find((line) => /^[一-龥]{2,4}$/.test(line))

  return firstLine || "未填写姓名"
}

function uniqueLabels(rules: KeywordRule[]): string[] {
  return Array.from(new Set(rules.map((rule) => rule.label)))
}

// ============================================================
// Optimized resume builders
// ============================================================

interface OptimizedResume {
  basicInfo: {
    name: string
    identity: string
    city: string
    phone: string
    email: string
  }
  jobIntention: {
    role: string
    city: string
    salary: string
  }
  personalAdvantages: string[]
  skills: {
    matched: string[]
    suggested: string[]
  }
  projectExperiences: string[]
  campusExperiences: string[]
  education: string[]
}

function buildOptimizedResume(ctx: {
  formData: AnalyzeInput
  targetRole: string
  resumeText: string
  matchedRules: KeywordRule[]
  missingRules: KeywordRule[]
  strengths: string[]
  resumeSuggestions: string[]
  rewrittenResumeBullets: { before: string; after: string }[]
}): OptimizedResume {
  const { formData, targetRole, resumeText, matchedRules, missingRules, strengths, resumeSuggestions, rewrittenResumeBullets } = ctx
  const matchedSkills = uniqueLabels(matchedRules)
  const suggestedSkills = uniqueLabels(missingRules).slice(0, 6)
  const projectLines = extractResumeLines(resumeText, /项目|作品|课设|系统|平台|工具|负责|主导|上线|交付/, 3)
  const campusLines = extractResumeLines(resumeText, /实习|校园|学生会|社团|比赛|竞赛|志愿|运营|团队/, 3)
  const educationLines = extractResumeLines(resumeText, /教育|大学|本科|硕士|博士|专业|GPA|成绩|学士|研究生/, 3)

  return {
    basicInfo: {
      name: getCandidateName(resumeText),
      identity: formData.identity || "待补充",
      city: formData.targetCity || "待补充",
      phone: takeResumeField(resumeText, ["电话", "手机", "联系方式"]) || "待补充",
      email: takeResumeField(resumeText, ["邮箱", "Email", "email"]) || "待补充",
    },
    jobIntention: {
      role: targetRole,
      city: formData.targetCity || "待补充",
      salary: formData.expectedSalary || "待补充",
    },
    personalAdvantages: [...strengths, ...resumeSuggestions.slice(0, 2)].slice(0, 5),
    skills: {
      matched: matchedSkills.length ? matchedSkills : ["岗位基础能力"],
      suggested: suggestedSkills,
    },
    projectExperiences: [...rewrittenResumeBullets.map((item) => item.after), ...projectLines].slice(0, 5),
    campusExperiences: campusLines.length
      ? campusLines
      : ["结合目标岗位补充一段实习、校园项目、社团、竞赛或课程实践经历，突出个人职责、协作对象和交付结果。"],
    education: educationLines.length
      ? educationLines
      : [`${formData.identity || "教育背景"}，建议补充学校、专业、学历、毕业时间、核心课程或荣誉奖项。`],
  }
}

function buildOptimizedResumeText(resume: OptimizedResume): string {
  const sections: [string, string[]][] = [
    [
      "基本信息",
      [
        `姓名：${resume.basicInfo.name}`,
        `身份：${resume.basicInfo.identity}`,
        `城市：${resume.basicInfo.city}`,
        `电话：${resume.basicInfo.phone}`,
        `邮箱：${resume.basicInfo.email}`,
      ],
    ],
    [
      "求职意向",
      [
        `目标岗位：${resume.jobIntention.role}`,
        `目标城市：${resume.jobIntention.city}`,
        `期望薪资：${resume.jobIntention.salary}`,
      ],
    ],
    ["个人优势", resume.personalAdvantages],
    [
      "技能清单",
      [
        `已匹配技能：${resume.skills.matched.join("、")}`,
        resume.skills.suggested.length
          ? `建议补强技能：${resume.skills.suggested.join("、")}`
          : "建议补强技能：继续强化量化成果和岗位相关项目证据",
      ],
    ],
    ["项目经历", resume.projectExperiences],
    ["实习/校园经历", resume.campusExperiences],
    ["教育背景", resume.education],
  ]

  const lines: string[] = []
  for (const [title, items] of sections) {
    lines.push(`## ${title}`)
    for (const item of items) {
      lines.push(`- ${item}`)
    }
    lines.push("")
  }
  return lines.join("\n").trim()
}

// ============================================================
// Main analyze function
// ============================================================

export interface AnalyzeInput {
  identity: string
  targetRole: string
  targetCity: string
  expectedSalary: string
  resumeText: string
  jobText: string
}

export function analyzeResume(input: AnalyzeInput): AnalysisResult {
  const resumeText = input.resumeText.trim()
  const jobText = input.jobText.trim()
  const targetRole = input.targetRole || "目标岗位"

  const expectedRules = extractJdKeywords(jobText, targetRole)
  const matchedRules = expectedRules.filter((rule) => isKeywordMatched(rule, resumeText))
  const missingRules = expectedRules.filter((rule) => !isKeywordMatched(rule, resumeText))
  const skillRules = expectedRules.filter((rule) => ["technical", "office", "ai", "data"].includes(rule.category))
  const matchedSkillRules = skillRules.filter((rule) => isKeywordMatched(rule, resumeText))

  const actionVerbCount = countOccurrences(resumeText, ACTION_VERBS)
  const resultWordCount = countOccurrences(resumeText, RESULT_WORDS)
  const weakWordCount = countOccurrences(resumeText, WEAK_WORDS)
  const numberCount = extractNumbers(resumeText).length
  const hasProject = /项目|实习|负责|主导|上线|交付|作品|课设/.test(resumeText)
  const hasStructure = /(背景|目标|问题|动作|方案|结果|复盘|产出|指标)/.test(resumeText)

  const keywordCoverageScore = percentScore(matchedSkillRules.length, skillRules.length || expectedRules.length)
  const skillCoverageScore = keywordCoverageScore
  const roleFitScore = percentScore(matchedRules.length, expectedRules.length)
  const projectQualityScore = clampScore(
    42 +
      (hasProject ? 14 : 0) +
      Math.min(actionVerbCount * 5, 20) +
      (hasStructure ? 10 : 0) +
      (matchedRules.some((rule) => ["project", "responsibility"].includes(rule.category)) ? 12 : 0),
  )
  const expressionScore = clampScore(
    48 +
      Math.min(actionVerbCount * 4, 18) +
      Math.min(resultWordCount * 5, 18) +
      (hasStructure ? 10 : 0) -
      Math.min(weakWordCount * 5, 16),
  )
  const outcomeScore = clampScore(
    38 +
      Math.min(numberCount * 11, 33) +
      Math.min(resultWordCount * 8, 24) +
      (hasQuantifiedOutcome(resumeText) ? 10 : 0),
  )
  const overallScore = clampScore(
    roleFitScore * 0.28 +
      skillCoverageScore * 0.24 +
      projectQualityScore * 0.2 +
      expressionScore * 0.15 +
      outcomeScore * 0.13,
  )

  const buildCtx: BuildContext = {
    matchedRules,
    missingRules,
    resumeText,
    targetRole,
    projectQualityScore,
    outcomeScore,
    expressionScore,
  }

  const strengths = buildStrengths(buildCtx)
  const weaknesses = buildWeaknesses(buildCtx)
  const resumeSuggestions = buildSuggestions(buildCtx)
  const rewrittenResumeBullets = buildRewrittenBullets(buildCtx)
  const optimizedResume = buildOptimizedResume({
    formData: input,
    targetRole,
    resumeText,
    matchedRules,
    missingRules,
    strengths,
    resumeSuggestions,
    rewrittenResumeBullets,
  })
  const optimizedResumeText = buildOptimizedResumeText(optimizedResume)
  const interviewQuestions = buildInterviewQuestions(buildCtx)

  return {
    profile: {
      identity: input.identity,
      targetRole: input.targetRole,
      targetCity: input.targetCity,
      expectedSalary: input.expectedSalary,
    },
    overallScore,
    roleFitScore,
    keywordCoverageScore,
    skillCoverageScore,
    projectQualityScore,
    expressionScore,
    outcomeScore,
    matchedKeywords: matchedRules.map(formatKeyword),
    missingKeywords: missingRules.map(formatKeyword),
    suggestions: [...strengths, ...weaknesses, ...resumeSuggestions],
    interviewQuestions: [
      ...interviewQuestions.general,
      ...interviewQuestions.roleRelated,
    ],
    optimizedResume: optimizedResumeText,
    resumeText,
    jobText,
  }
}

export async function analyzeResumeAsync(input: AnalyzeInput): Promise<AnalysisResult> {
  // Try real AI API first; fall back to local analysis
  try {
    const response = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    })

    if (!response.ok) {
      const body = await response.json().catch(() => ({}))
      if (response.status === 503) {
        console.warn("AI backend not configured, using local mock analysis.")
      } else {
        console.warn(`AI analysis unavailable (${response.status}): ${body.error || body.detail || "unknown"}`)
      }
      throw new Error(body.detail || body.error || "AI analysis unavailable")
    }

    const { data } = await response.json()
    if (!data) throw new Error("Empty response from AI analysis")
    return data
  } catch (error) {
    console.warn("Falling back to local mock analysis:", (error as Error).message)
    return analyzeResume(input)
  }
}

export function getRoleOptions(): string[] {
  return Object.keys(ROLE_KEYWORDS)
}

// Lightweight match score — only keyword matching, no suggestion generation
export function computeJobMatchScore(resumeText: string, jobText: string, targetRole?: string): number {
  if (!resumeText.trim() || !jobText.trim()) return 0

  const role = targetRole || "目标岗位"
  const expectedRules = extractJdKeywords(jobText, role)
  if (!expectedRules.length) return 0

  const matchedRules = expectedRules.filter((rule) => isKeywordMatched(rule, resumeText))
  const skillRules = expectedRules.filter((rule) => ["technical", "office", "ai", "data"].includes(rule.category))
  const matchedSkillRules = skillRules.filter((rule) => isKeywordMatched(rule, resumeText))

  const actionVerbCount = countOccurrences(resumeText, ACTION_VERBS)
  const resultWordCount = countOccurrences(resumeText, RESULT_WORDS)
  const weakWordCount = countOccurrences(resumeText, WEAK_WORDS)
  const numberCount = extractNumbers(resumeText).length
  const hasProject = /项目|实习|负责|主导|上线|交付|作品|课设/.test(resumeText)
  const hasStructure = /(背景|目标|问题|动作|方案|结果|复盘|产出|指标)/.test(resumeText)

  const roleFitScore = percentScore(matchedRules.length, expectedRules.length)
  const skillCoverageScore = percentScore(matchedSkillRules.length, skillRules.length || expectedRules.length)
  const projectQualityScore = clampScore(
    42 + (hasProject ? 14 : 0) + Math.min(actionVerbCount * 5, 20) + (hasStructure ? 10 : 0) +
    (matchedRules.some((rule) => ["project", "responsibility"].includes(rule.category)) ? 12 : 0),
  )
  const expressionScore = clampScore(
    48 + Math.min(actionVerbCount * 4, 18) + Math.min(resultWordCount * 5, 18) +
    (hasStructure ? 10 : 0) - Math.min(weakWordCount * 5, 16),
  )
  const outcomeScore = clampScore(
    38 + Math.min(numberCount * 11, 33) + Math.min(resultWordCount * 8, 24) +
    (hasQuantifiedOutcome(resumeText) ? 10 : 0),
  )

  return clampScore(
    roleFitScore * 0.28 + skillCoverageScore * 0.24 + projectQualityScore * 0.2 +
    expressionScore * 0.15 + outcomeScore * 0.13,
  )
}
