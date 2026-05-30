const KEYWORD_RULES = [
  { label: 'React', aliases: ['react', 'hooks', '前端框架', '组件化'] },
  { label: 'Vue', aliases: ['vue', 'vue3', 'pinia'] },
  { label: 'JavaScript', aliases: ['javascript', 'js', 'es6'] },
  { label: 'TypeScript', aliases: ['typescript', 'ts'] },
  { label: 'Python', aliases: ['python', 'pandas', '自动化'] },
  { label: 'SQL', aliases: ['sql', 'mysql', '数据库', '数据查询'] },
  { label: 'Excel', aliases: ['excel', '透视表', '函数', '数据表'] },
  { label: '数据分析', aliases: ['数据分析', '数据清洗', '分析报告', '指标'] },
  { label: '数据可视化', aliases: ['可视化', '看板', 'dashboard', 'bi'] },
  { label: 'AIGC', aliases: ['aigc', '生成式 ai', '大模型', 'llm', 'chatgpt'] },
  { label: 'Prompt 设计', aliases: ['prompt', '提示词', '提示工程'] },
  { label: '用户研究', aliases: ['用户研究', '访谈', '问卷', '调研'] },
  { label: '竞品分析', aliases: ['竞品', '市场分析', '行业分析'] },
  { label: '需求分析', aliases: ['需求分析', '需求拆解', 'prd', '用户故事'] },
  { label: '原型设计', aliases: ['原型', 'figma', 'axure', '交互设计'] },
  { label: '项目管理', aliases: ['项目管理', '排期', '里程碑', '推进'] },
  { label: '沟通协作', aliases: ['沟通', '协作', '跨部门', '汇报'] },
  { label: '运营增长', aliases: ['运营', '增长', '转化', '留存'] },
  { label: '内容运营', aliases: ['内容', '社群', '活动', '新媒体'] },
]

const DEGREE_WORDS = ['高中', '中专', '技校', '大专', '本科', '硕士', '研究生', '博士', '不限']
const COMMON_CITIES = [
  '北京',
  '上海',
  '广州',
  '深圳',
  '杭州',
  '南京',
  '苏州',
  '成都',
  '武汉',
  '西安',
  '重庆',
  '厦门',
  '长沙',
  '天津',
  '远程',
]

function normalizeText(text) {
  return String(text ?? '').toLowerCase().replace(/\s+/g, ' ')
}

function includesAny(text, aliases) {
  const normalized = normalizeText(text)
  return aliases.some((alias) => normalized.includes(alias.toLowerCase()))
}

function takeField(text, labels) {
  for (const label of labels) {
    const pattern = new RegExp(`${label}\\s*[:：]\\s*([^\\n\\r]+)`, 'i')
    const match = text.match(pattern)
    if (match?.[1]) return match[1].trim()
  }

  return ''
}

function cleanValue(value) {
  return String(value ?? '').replace(/[，,。；;]+$/g, '').trim()
}

function detectTitle(text) {
  const field = takeField(text, ['岗位名称', '招聘职位', '职位名称', '岗位', '职位'])
  if (field) return cleanValue(field)

  const line = String(text)
    .split(/\r?\n/)
    .map((item) => item.trim())
    .find((item) => item && item.length <= 32 && /(工程师|产品|运营|分析|设计|助理|实习|管培)/.test(item))

  return cleanValue(line || '未命名岗位')
}

function detectCompany(text) {
  const field = takeField(text, ['公司名称', '招聘公司', '公司', '企业', '单位'])
  if (field) return cleanValue(field)

  const match = text.match(/([\u4e00-\u9fa5A-Za-z0-9（）()·-]{2,30}(?:公司|集团|科技|网络|信息|教育|咨询|银行|证券))/)
  return cleanValue(match?.[1] || '未填写公司')
}

function detectCity(text) {
  const field = takeField(text, ['工作城市', '工作地点', '地点', '城市'])
  if (field) return cleanValue(field.split(/[，,、/\s]/)[0])

  return COMMON_CITIES.find((city) => text.includes(city)) || '未填写城市'
}

function detectSalary(text) {
  const field = takeField(text, ['薪资范围', '薪资待遇', '薪酬', '薪资', '待遇'])
  if (field) return cleanValue(field)

  const match = text.match(/(\d+(?:\.\d+)?\s*[kK千万]?\s*[-~到至]\s*\d+(?:\.\d+)?\s*[kK千万]?|\d+(?:\.\d+)?\s*[kK千万]\s*(?:\/月|每月|月)?)/)
  return cleanValue(match?.[1] || '面议')
}

function detectDegree(text) {
  const field = takeField(text, ['学历要求', '学历'])
  if (field) return cleanValue(field)

  return DEGREE_WORDS.find((degree) => text.includes(degree)) || '不限'
}

export function extractJobKeywords(job) {
  const text = `${job.title ?? ''} ${job.description ?? ''} ${job.rawText ?? ''}`
  return KEYWORD_RULES.filter((rule) => includesAny(text, [rule.label, ...rule.aliases])).map(
    (rule) => rule.label,
  )
}

export function parseJobText(rawText) {
  const text = String(rawText ?? '').trim()

  return {
    title: detectTitle(text),
    company: detectCompany(text),
    city: detectCity(text),
    salary: detectSalary(text),
    degree: detectDegree(text),
    source: takeField(text, ['来源', '平台']) || '手动粘贴',
    url: takeField(text, ['链接', 'URL', 'url']) || '',
    description: text,
    rawText: text,
  }
}

export function analyzeJob(job, resumeText = '') {
  const keywords = extractJobKeywords(job)
  const resume = normalizeText(resumeText)
  const matchedKeywords = KEYWORD_RULES.filter((rule) => keywords.includes(rule.label) && includesAny(resume, [rule.label, ...rule.aliases])).map(
    (rule) => rule.label,
  )
  const missingKeywords = keywords.filter((keyword) => !matchedKeywords.includes(keyword))
  const hasResume = resume.trim().length >= 20
  const keywordScore = keywords.length ? Math.round((matchedKeywords.length / keywords.length) * 100) : 58
  const completenessScore =
    [job.title, job.company, job.city, job.salary, job.degree, job.description].filter(Boolean).length * 4
  const baseScore = hasResume ? keywordScore : 52
  const matchScore = Math.max(35, Math.min(98, Math.round(baseScore * 0.72 + completenessScore + 12)))
  const topMatched = matchedKeywords.slice(0, 3).join('、') || '岗位基础能力'
  const topMissing = missingKeywords.slice(0, 3).join('、') || '更具体的项目成果'

  return {
    extractedKeywords: keywords,
    matchedKeywords,
    missingKeywords,
    matchScore,
    recommendation:
      matchScore >= 82
        ? '高度推荐投递'
        : matchScore >= 68
          ? '建议补充材料后投递'
          : '需要明显优化后再投递',
    reasons: [
      `岗位关键词集中在 ${keywords.slice(0, 5).join('、') || '通用能力'}，适合用项目证据做匹配说明。`,
      hasResume
        ? `简历已覆盖 ${topMatched}，可以放在简历摘要和投递邮件前半段。`
        : '尚未填写简历匹配基准，当前分数主要基于岗位信息完整度。建议在岗位库页补充简历文本。',
      missingKeywords.length
        ? `简历中缺少 ${topMissing} 的直接表达，建议用课程、实习或作品集证据补齐。`
        : '岗位核心关键词覆盖较完整，下一步重点强化成果数字和业务影响。',
    ],
    resumeSuggestions: [
      `围绕「${job.title || '目标岗位'}」重写简历摘要：目标岗位、核心技能、代表项目和量化结果各保留一句。`,
      `把 ${topMatched} 相关经历前置，并补充“背景、行动、结果”三段式描述。`,
      `针对 ${topMissing} 准备至少 1 个项目证据，避免只写“了解/熟悉”。`,
    ],
    interviewQuestions: [
      `请用 1 分钟说明你为什么投递 ${job.company || '该公司'} 的 ${job.title || '该岗位'}。`,
      `JD 中提到 ${keywords.slice(0, 3).join('、') || '岗位能力'}，你过去在哪个项目里使用过？`,
      `如果入职后第一周要补齐 ${topMissing}，你会如何安排学习和交付？`,
      '请拆解一个最相关项目：目标、你的职责、关键动作、结果指标分别是什么？',
    ],
  }
}
