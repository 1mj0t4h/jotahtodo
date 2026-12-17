import { useState, type ChangeEvent, type FormEvent, type KeyboardEvent } from 'react'

interface InlineComposerProps {
  placeholder: string
  submitLabel: string
  triggerLabel: string
  maxLength: number
  multiline?: boolean
  onSubmit: (value: string) => void
}

/** A "+ Add" button that expands into a small form. */
export function InlineComposer({
  placeholder,
  submitLabel,
  triggerLabel,
  maxLength,
  multiline = false,
  onSubmit,
}: InlineComposerProps) {
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState('')

  if (!open) {
    return (
      <button type="button" className="composer__trigger" onClick={() => setOpen(true)}>
        <span aria-hidden="true">+</span> {triggerLabel}
      </button>
    )
  }

  const close = () => {
    setOpen(false)
    setValue('')
  }

  const submit = (event?: FormEvent) => {
    event?.preventDefault()
    if (!value.trim()) return
    onSubmit(value)
    setValue('')
  }

  const fieldProps = {
    className: 'field',
    value,
    placeholder,
    maxLength,
    autoFocus: true,
    'aria-label': placeholder,
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setValue(event.target.value),
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
      if (event.key === 'Escape') close()
      if (multiline && event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault()
        submit()
      }
    },
  }

  return (
    <form className="composer" onSubmit={submit}>
      {multiline ? <textarea rows={3} {...fieldProps} /> : <input type="text" {...fieldProps} />}
      <div className="composer__actions">
        <button type="submit" className="btn btn--primary" disabled={!value.trim()}>
          {submitLabel}
        </button>
        <button type="button" className="btn btn--ghost" onClick={close} aria-label="Cancelar">
          ✕
        </button>
      </div>
    </form>
  )
}
