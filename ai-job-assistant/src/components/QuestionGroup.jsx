import { ChevronDown } from 'lucide-react'

export default function QuestionGroup({ title, questions = [] }) {
  return (
    <details className="group rounded-lg border border-slate-200 bg-slate-50/80 p-4 open:bg-white" open>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
        <h4 className="font-black text-slate-950">{title}</h4>
        <ChevronDown size={17} className="text-slate-400 transition group-open:rotate-180" />
      </summary>
      <ul className="mt-3 grid gap-3">
        {questions.map((question) => (
          <li key={question} className="text-sm leading-6 text-slate-600">
            {question}
          </li>
        ))}
      </ul>
    </details>
  )
}
