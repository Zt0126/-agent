declare module 'file-saver' {
  const saveAs: (blob: Blob, filename: string) => void
  export default saveAs
}

declare module 'mammoth/mammoth.browser' {
  const mammoth: {
    extractRawText: (options: { arrayBuffer: ArrayBuffer }) => Promise<{ value: string }>
  }
  export default mammoth
}

declare module 'pdfjs-dist/build/pdf.worker.mjs?url' {
  const url: string
  export default url
}
