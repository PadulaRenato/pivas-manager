import React, { useRef } from 'react'
import { X, Upload, Image as ImageIcon, List, LayoutGrid } from 'lucide-react'

interface ModalShellProps {
  open: boolean
  title: string
  subtitle?: string
  onClose: () => void
  footer?: React.ReactNode
  maxWidthClass?: string
  children: React.ReactNode
}

export const ModalShell: React.FC<ModalShellProps> = ({
  open,
  title,
  subtitle,
  onClose,
  footer,
  maxWidthClass = 'max-w-3xl',
  children,
}) => {
  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5">
      <div
        role="dialog"
        aria-modal="true"
        className={`bg-white w-full ${maxWidthClass} max-h-[92vh] rounded-2xl shadow-2xl border border-stone-200 flex flex-col overflow-hidden`}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-stone-200/80 flex items-start justify-between gap-4 bg-white shrink-0">
          <div>
            <h2 className="text-lg font-bold text-stone-900">{title}</h2>
            {subtitle && <p className="text-xs text-stone-500 mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4 bg-[#FAFAFA]">
          {children}
        </div>

        {/* Footer */}
        {footer && (
          <div className="px-6 py-3.5 border-t border-stone-200/80 bg-white flex items-center justify-end gap-2.5 shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  )
}

interface ImageDropzoneProps {
  value: string
  onChange: (dataUrl: string) => void
}

export const ImageDropzone: React.FC<ImageDropzoneProps> = ({ value, onChange }) => {
  const inputRef = useRef<HTMLInputElement>(null)

  const handleFile = (file?: File) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange(reader.result)
      }
    }
    reader.readAsDataURL(file)
  }

  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-semibold text-stone-800">Imagem</label>
      <p className="text-[11px] text-stone-500">JPG, PNG ou WebP.</p>
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          handleFile(e.dataTransfer.files?.[0])
        }}
        onClick={() => inputRef.current?.click()}
        className="border border-dashed border-stone-300 hover:border-brand-500 rounded-xl p-5 text-center bg-white cursor-pointer transition-colors"
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />

        {value ? (
          <div className="flex flex-col items-center gap-2">
            <img
              src={value}
              alt="Pré-visualização"
              className="w-24 h-24 object-cover rounded-xl border border-stone-200 shadow-xs"
            />
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-brand-700">Trocar imagem</span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  onChange('')
                }}
                className="text-xs font-semibold text-red-600 hover:underline"
              >
                Remover
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-1.5 text-stone-500">
            <Upload className="w-5 h-5 text-stone-400" />
            <p className="text-xs font-medium text-stone-700">Arraste uma imagem aqui</p>
            <p className="text-[11px] text-stone-400">ou</p>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 bg-white text-xs font-semibold text-stone-700 shadow-xs">
              <ImageIcon className="w-3.5 h-3.5 text-stone-500" />
              Enviar imagem
            </span>
          </div>
        )}
      </div>
    </div>
  )
}

interface ViewModeToggleProps {
  mode: 'lista' | 'cards'
  onChange: (mode: 'lista' | 'cards') => void
}

export const ViewModeToggle: React.FC<ViewModeToggleProps> = ({ mode, onChange }) => (
  <div className="inline-flex items-center rounded-xl border border-stone-200 bg-white p-0.5 shrink-0">
    <button
      type="button"
      onClick={() => onChange('lista')}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
        mode === 'lista'
          ? 'bg-brand-600 text-white shadow-xs'
          : 'text-stone-600 hover:text-stone-900'
      }`}
    >
      <List className="w-3.5 h-3.5" />
      <span>Lista</span>
    </button>
    <button
      type="button"
      onClick={() => onChange('cards')}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
        mode === 'cards'
          ? 'bg-brand-600 text-white shadow-xs'
          : 'text-stone-600 hover:text-stone-900'
      }`}
    >
      <LayoutGrid className="w-3.5 h-3.5" />
      <span>Cards</span>
    </button>
  </div>
)

interface EmptyStateCardProps {
  icon: React.ReactNode
  title: string
  description: string
  ctaLabel?: string
  onCta?: () => void
}

export const EmptyStateCard: React.FC<EmptyStateCardProps> = ({
  icon,
  title,
  description,
  ctaLabel,
  onCta,
}) => (
  <div className="bg-[#F4F5F4] rounded-2xl border border-stone-200/70 py-14 px-6 text-center flex flex-col items-center justify-center">
    <div className="w-12 h-12 rounded-full bg-stone-200/70 text-stone-500 flex items-center justify-center mb-3">
      {icon}
    </div>
    <h3 className="text-sm font-bold text-stone-800">{title}</h3>
    <p className="text-xs text-stone-500 mt-1 max-w-xs">{description}</p>
    {ctaLabel && onCta && (
      <button
        type="button"
        onClick={onCta}
        className="mt-4 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors"
      >
        {ctaLabel}
      </button>
    )}
  </div>
)
