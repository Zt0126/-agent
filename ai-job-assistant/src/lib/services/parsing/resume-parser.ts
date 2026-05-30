export const PARSE_FAILED_MESSAGE = '文件解析失败，请尝试复制简历文本粘贴到输入框。'
export const SCANNED_PDF_MESSAGE =
  '该 PDF 可能是扫描件，暂不支持 OCR，请复制文本或上传可选中文字的 PDF。'

const DOCX_MIME_TYPE =
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'

async function getMammoth() {
  const mammoth = await import('mammoth/mammoth.browser')
  return mammoth.default ?? mammoth
}

async function getPdfjs() {
  const pdfjsLib = await import('pdfjs-dist')
  // Use CDN for worker — the Vite-specific `?url` suffix does not work with Next.js webpack/turbopack
  pdfjsLib.GlobalWorkerOptions.workerSrc =
    'https://unpkg.com/pdfjs-dist@5.7.284/build/pdf.worker.min.mjs'
  return pdfjsLib
}

export async function parseDocxFile(file: File): Promise<string> {
  try {
    const mammoth = await getMammoth()
    const arrayBuffer = await file.arrayBuffer()
    const result = await mammoth.extractRawText({ arrayBuffer })
    const text = normalizeParsedText(result.value)

    if (!text) {
      throw new Error(PARSE_FAILED_MESSAGE)
    }

    return text
  } catch (error) {
    if ((error as Error)?.message === PARSE_FAILED_MESSAGE) throw error
    throw new Error(PARSE_FAILED_MESSAGE, { cause: error })
  }
}

export async function parsePdfFile(file: File): Promise<string> {
  try {
    const pdfjsLib = await getPdfjs()
    const arrayBuffer = await file.arrayBuffer()
    const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) })
    const pdf = await loadingTask.promise
    const pageTexts: string[] = []

    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber)
      const textContent = await page.getTextContent()
      const pageText = textContent.items
        .map((item) => ('str' in item ? (item as { str: string }).str : ''))
        .filter(Boolean)
        .join(' ')

      if (pageText.trim()) {
        pageTexts.push(pageText)
      }
    }

    const text = normalizeParsedText(pageTexts.join('\n\n'))

    if (!text || text.length < 10) {
      const scannedPdfError = new Error(SCANNED_PDF_MESSAGE)
      ;(scannedPdfError as Error & { code: string }).code = 'SCANNED_PDF'
      throw scannedPdfError
    }

    return text
  } catch (error) {
    const err = error as Error & { code?: string }
    if (err?.code === 'SCANNED_PDF' || err?.message === SCANNED_PDF_MESSAGE) {
      throw error
    }

    throw new Error(PARSE_FAILED_MESSAGE, { cause: error })
  }
}

export async function parseResumeFile(file: File): Promise<string> {
  const extension = getFileExtension(file.name)

  if (extension === 'docx' || file.type === DOCX_MIME_TYPE) {
    return parseDocxFile(file)
  }

  if (extension === 'pdf' || file.type === 'application/pdf') {
    return parsePdfFile(file)
  }

  if (extension === 'doc') {
    throw new Error('暂不支持旧版 .doc 文件，请先另存为 .docx 后导入。')
  }

  throw new Error('仅支持上传 .docx 或 .pdf 简历文件。')
}

function normalizeParsedText(text: string): string {
  return String(text ?? '')
    .replace(/\r/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim()
}

function getFileExtension(fileName = ''): string {
  return fileName.split('.').pop()?.toLowerCase() ?? ''
}
