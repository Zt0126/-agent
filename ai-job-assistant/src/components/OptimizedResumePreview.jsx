import { FileText } from 'lucide-react'
import { getResumeSections, normalizeOptimizedResume } from '../utils/exportResume'

function OptimizedResumePreview({ result, id }) {
  const resume = normalizeOptimizedResume(result)
  const sections = getResumeSections(resume)

  return (
    <div
      id={id}
      className="resume-export-surface rounded-lg border border-slate-200 bg-white p-5 text-slate-900"
    >
      <div className="border-b border-blue-200 pb-4">
        <div className="flex items-center gap-2 text-blue-700">
          <FileText size={19} />
          <span className="text-xs font-black uppercase tracking-[0.16em]">
            Optimized Resume
          </span>
        </div>
        <h3 className="mt-2 text-2xl font-black text-slate-950">
          {resume.basicInfo.name} - {resume.jobIntention.role}
        </h3>
      </div>

      <div className="mt-5 grid gap-5">
        {sections.map((section) => (
          <section key={section.title}>
            <h4 className="mb-2 text-base font-black text-blue-700">{section.title}</h4>
            {section.useBullets ? (
              <ul className="grid gap-2 pl-5 text-sm leading-7 text-slate-700">
                {section.items.length ? (
                  section.items.map((item) => (
                    <li key={item} className="list-disc">
                      {item}
                    </li>
                  ))
                ) : (
                  <li className="list-disc text-slate-400">待补充</li>
                )}
              </ul>
            ) : (
              <dl className="grid gap-2 sm:grid-cols-2">
                {section.items.map((item) => {
                  const [label, ...valueParts] = item.split('：')
                  return (
                    <div key={item} className="grid gap-1">
                      <dt className="text-xs font-black text-slate-400">{label}</dt>
                      <dd className="text-sm font-semibold leading-6 text-slate-800">
                        {valueParts.join('：') || '待补充'}
                      </dd>
                    </div>
                  )
                })}
              </dl>
            )}
          </section>
        ))}
      </div>
    </div>
  )
}

export default OptimizedResumePreview
