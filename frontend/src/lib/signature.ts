/** Helpers for turning a drawn / typed / uploaded signature into a tight, transparent PNG. */

export const TYPED_SIGNATURE_FONTS = [
  { id: 'script', label: 'Script', css: '"Segoe Script", "Brush Script MT", "Apple Chancery", cursive' },
  { id: 'serif', label: 'Classic', css: 'italic "Georgia", "Times New Roman", serif' },
  { id: 'hand', label: 'Handwritten', css: '"Segoe Print", "Bradley Hand", "Comic Sans MS", cursive' },
] as const

export type TypedFontId = (typeof TYPED_SIGNATURE_FONTS)[number]['id']

/** Crop transparent margins so the signature's width maps to its actual ink. */
export function trimCanvas(source: HTMLCanvasElement, padding = 6): HTMLCanvasElement | null {
  const ctx = source.getContext('2d')
  if (!ctx) return null
  const { width, height } = source
  const { data } = ctx.getImageData(0, 0, width, height)

  let minX = width
  let minY = height
  let maxX = -1
  let maxY = -1
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 8) {
        if (x < minX) minX = x
        if (x > maxX) maxX = x
        if (y < minY) minY = y
        if (y > maxY) maxY = y
      }
    }
  }
  if (maxX < 0) return null

  minX = Math.max(0, minX - padding)
  minY = Math.max(0, minY - padding)
  maxX = Math.min(width - 1, maxX + padding)
  maxY = Math.min(height - 1, maxY + padding)

  const out = document.createElement('canvas')
  out.width = maxX - minX + 1
  out.height = maxY - minY + 1
  out.getContext('2d')?.drawImage(source, minX, minY, out.width, out.height, 0, 0, out.width, out.height)
  return out
}

export function renderTypedSignature(text: string, fontId: TypedFontId, color = '#1f2937'): HTMLCanvasElement | null {
  const value = text.trim()
  if (!value) return null

  const font = TYPED_SIGNATURE_FONTS.find((f) => f.id === fontId) ?? TYPED_SIGNATURE_FONTS[0]
  const size = 120
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  const fontSpec = font.css.startsWith('italic') ? `italic ${size}px ${font.css.replace('italic ', '')}` : `${size}px ${font.css}`
  ctx.font = fontSpec
  const metrics = ctx.measureText(value)
  canvas.width = Math.ceil(metrics.width) + 40
  canvas.height = Math.ceil(size * 1.6)

  // Resizing a canvas resets its state.
  ctx.font = fontSpec
  ctx.fillStyle = color
  ctx.textBaseline = 'middle'
  ctx.fillText(value, 20, canvas.height / 2)

  return trimCanvas(canvas)
}

export function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), 'image/png'))
}

/** Load an uploaded image, downscale if huge, and return it as a transparent-friendly canvas. */
export async function imageFileToCanvas(file: File, maxWidth = 900): Promise<HTMLCanvasElement> {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('Could not read this image.'))
      el.src = url
    })
    const scale = Math.min(1, maxWidth / img.naturalWidth)
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale))
    canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height)
    return canvas
  } finally {
    URL.revokeObjectURL(url)
  }
}
