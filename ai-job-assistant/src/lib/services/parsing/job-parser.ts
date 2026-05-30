const KEYWORD_RULES = [
  { label: 'React', aliases: ['react', 'hooks', 'frontend'] },
  { label: 'Vue', aliases: ['vue', 'vue3', 'pinia'] },
  { label: 'JavaScript', aliases: ['javascript', 'js', 'es6'] },
  { label: 'TypeScript', aliases: ['typescript', 'ts'] },
  { label: 'Node.js', aliases: ['node', 'express', 'koa'] },
  { label: 'Python', aliases: ['python', 'pandas', 'automation'] },
  { label: 'SQL', aliases: ['sql', 'sqlite', 'mysql', 'postgres'] },
  { label: 'AIGC', aliases: ['aigc', 'llm', 'chatgpt', '大模型'] },
  { label: 'Prompt', aliases: ['prompt', '提示词'] },
  { label: 'Data Analysis', aliases: ['数据分析', 'dashboard', 'bi'] },
  { label: 'Product', aliases: ['产品', 'prd', '需求分析'] },
  { label: 'Operations', aliases: ['运营', '增长', '转化'] },
]

const FIELD_ALIASES: Record<string, string[]> = {
  title: ['title', 'job title', '岗位名称', '招聘职位', '职位名称', '岗位', '职位'],
  company: ['company', 'company name', '公司名称', '招聘公司', '公司', '企业'],
  city: ['city', 'location', '工作城市', '工作地点', '地点', '城市'],
  salary: ['salary', '薪资范围', '薪资待遇', '薪酬', '薪资', '待遇'],
  education: ['education', 'degree', '学历要求', '学历'],
  experience: ['experience', '工作经验', '经验要求', '经验'],
  source: ['source', 'platform', '来源', '平台'],
  sourceUrl: ['sourceUrl', 'url', 'link', '链接'],
  phone: ['phone', 'tel', '电话', '联系电话', '联系方式', '手机'],
}

export interface ParsedJob {
  title: string
  company: string
  city: string
  salary: string
  education: string
  experience: string
  source: string
  sourceUrl: string
  contactPhone: string
  rawText: string
  keywords: string[]
}

export function parseJobText(rawText: string): ParsedJob {
  const text = String(rawText ?? '').trim()
  const fields = Object.fromEntries(
    Object.entries(FIELD_ALIASES).map(([field, aliases]) => [field, takeField(text, aliases)]),
  ) as Record<string, string>

  return {
    title: fields.title || detectTitle(text),
    company: fields.company || detectCompany(text),
    city: fields.city || detectCity(text),
    salary: fields.salary || detectSalary(text),
    education: fields.education || '',
    experience: fields.experience || '',
    source: fields.source || 'manual_text',
    sourceUrl: fields.sourceUrl || '',
    contactPhone: fields.phone || detectPhone(text),
    rawText: text,
    keywords: extractKeywords(text),
  }
}

export function extractKeywords(text: string): string[] {
  const normalized = String(text ?? '').toLowerCase()
  return KEYWORD_RULES.filter((rule) =>
    [rule.label, ...rule.aliases].some((alias) => normalized.includes(alias.toLowerCase())),
  ).map((rule) => rule.label)
}

function takeField(text: string, aliases: string[]): string {
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)

  for (const line of lines) {
    const [label, ...rest] = line.split(/[:：]/)
    if (!rest.length) continue

    const normalizedLabel = label.trim().toLowerCase()
    if (aliases.some((alias) => normalizedLabel === alias.toLowerCase())) {
      return cleanValue(rest.join(':'))
    }
  }

  return ''
}

function detectTitle(text: string): string {
  return (
    text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .find((line) => line && line.length <= 50) || 'Untitled job'
  )
}

function detectCompany(text: string): string {
  const match = text.match(/([一-龥A-Za-z0-9()（）·-]{2,40}(?:公司|集团|科技|网络|信息|教育|咨询))/)
  return cleanValue(match?.[1] || 'Unknown company')
}

function detectCity(text: string): string {
  const commonCities = ['北京', '上海', '广州', '深圳', '杭州', '南京', '苏州', '成都', '武汉', '西安', '重庆', '厦门', '长沙', '天津', 'Remote', '远程']
  return commonCities.find((city) => text.includes(city)) || ''
}

function detectSalary(text: string): string {
  const match = text.match(/(\d+(?:\.\d+)?\s*[kK千萬万]?\s*[-~到至]\s*\d+(?:\.\d+)?\s*[kK千萬万]?|\d+(?:\.\d+)?\s*[kK千萬万]\s*(?:\/月|每月|月)?)/)
  return cleanValue(match?.[1] || '')
}

function detectPhone(text: string): string {
  const match = text.match(/(?:(?:\+?86)?[-\s]?)?1[3-9]\d{9}|(?:\d{3,4}[-\s])?\d{7,8}/)
  return match ? match[0].trim() : ''
}

function cleanValue(value: string): string {
  return String(value ?? '').replace(/[，。；;]+$/g, '').trim()
}
