export interface OptimizedResume {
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

interface AnalysisResult {
  optimizedResume?: Partial<OptimizedResume>
  profile?: { identity?: string; targetCity?: string; targetRole?: string; expectedSalary?: string }
  rewrittenResumeBullets?: Array<{ after?: string }>
  rewriteExamples?: Array<{ after?: string }>
  strengths?: string[]
  matchedKeywords?: (string | { category?: string; keyword?: string })[]
  missingKeywords?: (string | { category?: string; keyword?: string })[]
}

const emptyResume: OptimizedResume = {
  basicInfo: {
    name: '未填写姓名',
    identity: '待补充',
    city: '待补充',
    phone: '待补充',
    email: '待补充',
  },
  jobIntention: {
    role: '目标岗位',
    city: '待补充',
    salary: '待补充',
  },
  personalAdvantages: [],
  skills: {
    matched: [],
    suggested: [],
  },
  projectExperiences: [],
  campusExperiences: [],
  education: [],
}

export function normalizeOptimizedResume(result: AnalysisResult | null): OptimizedResume {
  if (!result) return emptyResume

  const optimizedResume = result.optimizedResume ?? {}
  const profile = result.profile ?? {}
  const bullets = result.rewrittenResumeBullets ?? result.rewriteExamples ?? []

  return {
    basicInfo: {
      ...emptyResume.basicInfo,
      ...(optimizedResume.basicInfo ?? {}),
      identity: optimizedResume.basicInfo?.identity || profile.identity || emptyResume.basicInfo.identity,
      city: optimizedResume.basicInfo?.city || profile.targetCity || emptyResume.basicInfo.city,
    },
    jobIntention: {
      ...emptyResume.jobIntention,
      ...(optimizedResume.jobIntention ?? {}),
      role: optimizedResume.jobIntention?.role || profile.targetRole || emptyResume.jobIntention.role,
      city: optimizedResume.jobIntention?.city || profile.targetCity || emptyResume.jobIntention.city,
      salary:
        optimizedResume.jobIntention?.salary ||
        profile.expectedSalary ||
        emptyResume.jobIntention.salary,
    },
    personalAdvantages: optimizedResume.personalAdvantages ?? result.strengths ?? [],
    skills: {
      matched: optimizedResume.skills?.matched ?? stripKeywordCategories(result.matchedKeywords),
      suggested: optimizedResume.skills?.suggested ?? stripKeywordCategories(result.missingKeywords),
    },
    projectExperiences:
      optimizedResume.projectExperiences ??
      bullets.map((item) => item.after).filter(Boolean) as string[],
    campusExperiences: optimizedResume.campusExperiences ?? [],
    education: optimizedResume.education ?? [],
  }
}

export function hasOptimizedResumeContent(result: AnalysisResult | null): boolean {
  const resume = normalizeOptimizedResume(result)
  return [
    resume.personalAdvantages,
    resume.skills.matched,
    resume.skills.suggested,
    resume.projectExperiences,
    resume.campusExperiences,
    resume.education,
  ].some((items) => items.length > 0)
}

export function getOptimizedResumePlainText(result: AnalysisResult | null): string {
  const resume = normalizeOptimizedResume(result)
  return getResumeSections(resume)
    .flatMap((section) => [
      section.title,
      ...section.items.map((item) => `- ${item}`),
      '',
    ])
    .join('\n')
    .trim()
}

export async function copyOptimizedResume(result: AnalysisResult | null): Promise<void> {
  const text = getOptimizedResumePlainText(result)

  if (!text) {
    throw new Error('暂无可复制的优化后简历内容。')
  }

  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return
    } catch {
      copyWithTextarea(text)
      return
    }
  }

  copyWithTextarea(text)
}

function copyWithTextarea(text: string): void {
  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.setAttribute('readonly', '')
  textarea.style.position = 'fixed'
  textarea.style.opacity = '0'
  document.body.appendChild(textarea)
  textarea.select()
  const copied = document.execCommand('copy')
  textarea.remove()

  if (!copied) {
    throw new Error('复制失败，请检查浏览器剪贴板权限。')
  }
}

export async function exportResumeToDocx(optimizedResume: AnalysisResult | null): Promise<void> {
  const [{ Document, Packer, Paragraph, TextRun, AlignmentType, HeadingLevel }, { default: saveAs }] =
    await Promise.all([import('docx'), import('file-saver')])

  const result = optimizedResume
  const resume = normalizeOptimizedResume(result)
  ensureHasContent(result)

  const doc = new Document({
    creator: 'JobRadar AI',
    title: `${resume.basicInfo.name} ${resume.jobIntention.role} 优化简历`,
    sections: [
      {
        properties: {},
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            heading: HeadingLevel.TITLE,
            spacing: { after: 240 },
            children: [
              new TextRun({
                text: `${resume.basicInfo.name} - ${resume.jobIntention.role}`,
                bold: true,
                size: 34,
              }),
            ],
          }),
          ...getResumeSections(resume).flatMap((section) => [
            new Paragraph({
              heading: HeadingLevel.HEADING_2,
              spacing: { before: 180, after: 120 },
              children: [
                new TextRun({
                  text: section.title,
                  bold: true,
                  size: 26,
                  color: '1D4ED8',
                }),
              ],
            }),
            ...section.items.map(
              (item) =>
                new Paragraph({
                  text: item,
                  bullet: section.useBullets ? { level: 0 } : undefined,
                  spacing: { after: 100 },
                }),
            ),
          ]),
        ],
      },
    ],
  })

  const blob = await Packer.toBlob(doc)
  saveAs(blob, getResumeFileName(resume, 'docx'))
}

export async function exportResumeToPdf(
  optimizedResume: AnalysisResult | null,
  elementId: string | HTMLElement,
): Promise<void> {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
    import('html2canvas'),
    import('jspdf'),
  ])

  const result = optimizedResume
  ensureHasContent(result)
  const resumeElement =
    typeof elementId === 'string' ? document.getElementById(elementId) : elementId

  if (!resumeElement) {
    throw new Error('没有找到可导出的简历预览区域。')
  }

  const resume = normalizeOptimizedResume(result)
  const canvas = await html2canvas(resumeElement, {
    backgroundColor: '#ffffff',
    scale: 2,
    useCORS: true,
  })
  const imageData = canvas.toDataURL('image/png')
  const pdf = new jsPDF('p', 'mm', 'a4')
  const pageWidth = pdf.internal.pageSize.getWidth()
  const pageHeight = pdf.internal.pageSize.getHeight()
  const margin = 12
  const imageWidth = pageWidth - margin * 2
  const imageHeight = (canvas.height * imageWidth) / canvas.width
  const usableHeight = pageHeight - margin * 2
  let heightLeft = imageHeight
  let position = margin

  pdf.addImage(imageData, 'PNG', margin, position, imageWidth, imageHeight)
  heightLeft -= usableHeight

  while (heightLeft > 0) {
    pdf.addPage()
    position = margin - (imageHeight - heightLeft)
    pdf.addImage(imageData, 'PNG', margin, position, imageWidth, imageHeight)
    heightLeft -= usableHeight
  }

  pdf.save(getResumeFileName(resume, 'pdf'))
}

export const exportOptimizedResumeToWord = exportResumeToDocx
export const exportOptimizedResumeToPdf = exportResumeToPdf

interface ResumeSection {
  title: string
  items: string[]
  useBullets: boolean
}

export function getResumeSections(resume: OptimizedResume): ResumeSection[] {
  return [
    {
      title: '基本信息',
      items: [
        `姓名：${resume.basicInfo.name}`,
        `求职身份：${resume.basicInfo.identity}`,
        `所在/目标城市：${resume.basicInfo.city}`,
        `电话：${resume.basicInfo.phone}`,
        `邮箱：${resume.basicInfo.email}`,
      ],
      useBullets: false,
    },
    {
      title: '求职意向',
      items: [
        `目标岗位：${resume.jobIntention.role}`,
        `目标城市：${resume.jobIntention.city}`,
        `期望薪资：${resume.jobIntention.salary}`,
      ],
      useBullets: false,
    },
    {
      title: '个人优势',
      items: resume.personalAdvantages,
      useBullets: true,
    },
    {
      title: '技能清单',
      items: [
        `已匹配技能：${resume.skills.matched.join('、') || '待补充'}`,
        `建议补强技能：${resume.skills.suggested.join('、') || '继续强化项目证据和量化结果'}`,
      ],
      useBullets: true,
    },
    {
      title: '项目经历',
      items: resume.projectExperiences,
      useBullets: true,
    },
    {
      title: '实习/校园经历',
      items: resume.campusExperiences,
      useBullets: true,
    },
    {
      title: '教育背景',
      items: resume.education,
      useBullets: true,
    },
  ]
}

function ensureHasContent(result: AnalysisResult | null): void {
  if (!hasOptimizedResumeContent(result)) {
    throw new Error('暂无优化后简历内容，请先生成分析结果。')
  }
}

function getResumeFileName(resume: OptimizedResume, extension: string): string {
  const name = sanitizeFilePart(resume.basicInfo.name)
  const role = sanitizeFilePart(resume.jobIntention.role)

  if (isEmptyFilePart(name) || isEmptyFilePart(role)) {
    return `优化简历_CareerPilot.${extension}`
  }

  return `优化简历_${name}_${role}.${extension}`
}

function sanitizeFilePart(value: string): string {
  return String(value || '')
    .replace(/[\\/:*?"<>|]/g, '')
    .replace(/\s+/g, '')
    .trim()
}

function isEmptyFilePart(value: string): boolean {
  return !value || ['未填写姓名', '未填写', '待补充', '目标岗位'].includes(value)
}

function stripKeywordCategories(keywords: (string | { category?: string; keyword?: string })[] = []): string[] {
  return keywords.map((keyword) => String(typeof keyword === 'string' ? keyword : keyword.keyword || '').replace(/（.+?）/g, '')).filter(Boolean)
}
