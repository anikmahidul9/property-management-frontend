'use client'

import { useRef, useState } from 'react'
import { ImagePlus, Link2, Loader2, Sparkles, Star, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { SAMPLE_PROPERTY_IMAGES } from '@/lib/property-images'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

const MAX_IMAGES = 12
const MAX_FILE_SIZE = 5 * 1024 * 1024

interface PropertyImageUploaderProps {
  images: string[]
  featuredImage: string
  onImagesChange: (images: string[]) => void
  onFeaturedChange: (image: string) => void
}

function readFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error(`${file.name} is not an image file.`))
      return
    }
    if (file.size > MAX_FILE_SIZE) {
      reject(new Error(`${file.name} is larger than 5MB.`))
      return
    }

    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error(`Could not read ${file.name}.`))
    reader.readAsDataURL(file)
  })
}

export function PropertyImageUploader({
  images,
  featuredImage,
  onImagesChange,
  onFeaturedChange,
}: PropertyImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [urlInput, setUrlInput] = useState('')
  const [reading, setReading] = useState(false)
  const [dragging, setDragging] = useState(false)

  const remaining = MAX_IMAGES - images.length

  const addImages = (nextImages: string[]) => {
    if (!nextImages.length) return
    const merged = [...images, ...nextImages].slice(0, MAX_IMAGES)
    onImagesChange(merged)
    if (!featuredImage || !merged.includes(featuredImage)) {
      onFeaturedChange(merged[0] ?? '')
    }
  }

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return

    if (remaining <= 0) {
      toast.error(`You can add up to ${MAX_IMAGES} images.`)
      return
    }

    setReading(true)
    const selected = Array.from(files).slice(0, remaining)
    const results = await Promise.allSettled(selected.map(readFile))
    const added = results
      .filter((result): result is PromiseFulfilledResult<string> => result.status === 'fulfilled')
      .map((result) => result.value)
    const failed = results.filter((result) => result.status === 'rejected')

    setReading(false)
    if (inputRef.current) inputRef.current.value = ''

    if (added.length) addImages(added)
    if (failed.length) {
      const first = failed[0] as PromiseRejectedResult
      toast.error(first.reason instanceof Error ? first.reason.message : 'Some images could not be added.')
    }
    if (files.length > selected.length) {
      toast.info(`Only ${remaining} more image${remaining === 1 ? '' : 's'} could be added.`)
    }
  }

  const addUrl = () => {
    const value = urlInput.trim()
    if (!value) return
    if (!/^https?:\/\//i.test(value)) {
      toast.error('Enter a valid image URL starting with http:// or https://.')
      return
    }
    if (images.includes(value)) {
      toast.error('That image has already been added.')
      return
    }
    if (remaining <= 0) {
      toast.error(`You can add up to ${MAX_IMAGES} images.`)
      return
    }

    addImages([value])
    setUrlInput('')
  }

  const addSamples = () => {
    if (remaining <= 0) {
      toast.error(`You can add up to ${MAX_IMAGES} images.`)
      return
    }
    const candidates = SAMPLE_PROPERTY_IMAGES.filter((image) => !images.includes(image)).slice(0, 4)
    if (!candidates.length) {
      toast.info('All sample photos have already been added.')
      return
    }
    addImages(candidates)
    toast.success('Sample photos added. You can remove them before publishing.')
  }

  const removeImage = (image: string) => {
    const next = images.filter((item) => item !== image)
    onImagesChange(next)
    if (featuredImage === image) onFeaturedChange(next[0] ?? '')
  }

  return (
    <div className="space-y-5">
      <div
        className={cn(
          'rounded-2xl border-2 border-dashed border-border bg-gray-50/60 px-5 py-8 text-center transition-colors hover:border-primary/40 hover:bg-green-50/40',
          dragging && 'border-primary bg-green-50/70',
        )}
        onDragEnter={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragOver={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={(event) => {
          event.preventDefault()
          if (event.currentTarget.contains(event.relatedTarget as Node)) return
          setDragging(false)
        }}
        onDrop={(event) => {
          event.preventDefault()
          setDragging(false)
          void handleFiles(event.dataTransfer.files)
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          id="property-image-input"
          onChange={(event) => void handleFiles(event.target.files)}
        />
        <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-white text-primary shadow-sm">
          {reading ? (
            <Loader2 className="size-5 animate-spin" aria-hidden="true" />
          ) : (
            <ImagePlus className="size-5" aria-hidden="true" />
          )}
        </span>
        <p className="mt-4 text-sm font-semibold text-foreground">
          {reading ? 'Reading your photos…' : 'Upload property photos'}
        </p>
        <p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-muted-foreground">
          Drag in or choose up to {MAX_IMAGES} images. JPG, PNG or WebP, up to 5MB each. Clear,
          well-lit photos help your listing stand out.
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <Button
            type="button"
            size="sm"
            onClick={() => inputRef.current?.click()}
            disabled={reading || remaining <= 0}
          >
            <ImagePlus className="size-4" aria-hidden="true" />
            Choose photos
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={addSamples} disabled={remaining <= 0}>
            <Sparkles className="size-4" aria-hidden="true" />
            Use sample photos
          </Button>
        </div>
        <p className="mt-3 text-[11px] text-gray-400">
          {images.length} of {MAX_IMAGES} images added
        </p>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          value={urlInput}
          onChange={(event) => setUrlInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              addUrl()
            }
          }}
          placeholder="Or paste an image URL (https://…)"
          aria-label="Image URL"
        />
        <Button type="button" variant="outline" onClick={addUrl} className="shrink-0">
          <Link2 className="size-4" aria-hidden="true" />
          Add URL
        </Button>
      </div>

      {images.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {images.map((image, index) => {
            const isFeatured = image === featuredImage
            return (
              <div
                key={`${image}-${index}`}
                className={cn(
                  'group relative aspect-[4/3] overflow-hidden rounded-xl border-2 bg-gray-100 transition-colors',
                  isFeatured ? 'border-primary' : 'border-transparent',
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={image}
                  alt={`Property photo ${index + 1}`}
                  className="size-full object-cover"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-gray-950/60 via-transparent to-transparent opacity-0 transition-opacity group-hover:opacity-100" />

                {isFeatured && (
                  <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-primary px-2 py-1 text-[10px] font-bold text-white shadow-sm">
                    <Star className="size-3 fill-current" aria-hidden="true" />
                    Featured
                  </span>
                )}

                <div className="absolute inset-x-2 bottom-2 flex items-center gap-1.5 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                  {!isFeatured && (
                    <button
                      type="button"
                      onClick={() => onFeaturedChange(image)}
                      className="flex h-8 flex-1 items-center justify-center gap-1 rounded-lg bg-white/95 text-[11px] font-semibold text-gray-700 shadow-sm transition-colors hover:bg-white hover:text-primary-dark"
                    >
                      <Star className="size-3" aria-hidden="true" />
                      Set featured
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => removeImage(image)}
                    aria-label={`Remove photo ${index + 1}`}
                    className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/95 text-red-600 shadow-sm transition-colors hover:bg-red-50"
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
