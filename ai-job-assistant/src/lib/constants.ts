export const EDUCATION_LEVELS = [
  "不限",
  "高中",
  "中专/技校",
  "大专",
  "本科",
  "硕士",
  "博士",
] as const

export const JOB_SOURCES = [
  "BOSS直聘",
  "国聘",
  "前程无忧",
  "猎聘",
  "拉勾",
  "智联招聘",
  "LinkedIn",
  "实习僧",
  "校园招聘",
  "内推",
  "企业官网",
  "其他",
] as const

export const CITIES = [
  "北京",
  "上海",
  "广州",
  "深圳",
  "杭州",
  "南京",
  "苏州",
  "成都",
  "武汉",
  "西安",
  "重庆",
  "厦门",
  "长沙",
  "天津",
  "合肥",
  "郑州",
  "济南",
  "青岛",
  "大连",
  "远程",
] as const

/**
 * Merge standard options with dynamically discovered values, deduplicated and sorted
 * with standard options appearing first.
 */
export function mergeOptions(standard: readonly string[], dynamic: string[]): string[] {
  const standardSet = new Set(standard.map((s) => s.toLowerCase()))
  const extras = dynamic.filter((v) => !standardSet.has(v.toLowerCase())).sort()
  return [...standard, ...extras]
}
