const BOM = '﻿'

function escapeCsvField(value) {
  const str = String(value ?? '')
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

export async function exportJobsToCsv(jobs, filename = 'jobradar-jobs.csv') {
  if (!jobs?.length) return

  const { saveAs } = await import('file-saver')

  const headers = ['岗位名称', '公司名称', '城市', '薪资', '学历', '来源', '投递状态', '匹配度', '关键词']
  const rows = jobs.map((job) => [
    job.title,
    job.company,
    job.city,
    job.salary,
    job.degree,
    job.source,
    job.status,
    job.match_score ?? '',
    Array.isArray(job.keywords) ? job.keywords.join('；') : (job.keywords ?? ''),
  ])

  const csv = BOM + [headers, ...rows].map((row) => row.map(escapeCsvField).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
  saveAs(blob, filename)
}
