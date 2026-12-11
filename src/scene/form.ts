// Form state and validation.
//
// Plain signals plus a small validation contract. No schema library: the app
// owns the rules, the form owns touched/errors/submitting state.

import { dynamic, jsx } from './jsx'
import { createSignal } from './signals'
import type { SceneNode } from './types'

/**
 * type exported from `@devansharora18/tardis-ts`.
 *
 * @example
 * import { FormErrors } from '@devansharora18/tardis-ts'
 */
export type FormErrors<T> = Partial<Record<keyof T, string>>

/**
 * interface exported from `@devansharora18/tardis-ts`.
 *
 * @example
 * import { FormOptions } from '@devansharora18/tardis-ts'
 */
export interface FormOptions<T extends Record<string, unknown>> {
  initial: T
  validate?: (values: T) => FormErrors<T>
  /** Runs after sync validation passes, before `onSubmit`. */
  validateAsync?: (values: T) => Promise<FormErrors<T>>
  onSubmit?: (values: T) => void | Promise<void>
  onSubmitError?: (error: Error) => void
}

/**
 * interface exported from `@devansharora18/tardis-ts`.
 *
 * @example
 * import { FormFieldBinding } from '@devansharora18/tardis-ts'
 */
export interface FormFieldBinding<T, K extends keyof T> {
  /** Current field value. */
  value: () => T[K]
  /** Set the value and run synchronous validation. */
  onChange: (value: T[K]) => void
  /** Mark the field touched. */
  onBlur: () => void
  /** Validation message, present only after the field is touched. */
  error: () => string | undefined
}

/**
 * interface exported from `@devansharora18/tardis-ts`.
 *
 * @example
 * import { Form } from '@devansharora18/tardis-ts'
 */
export interface Form<T extends Record<string, unknown>> {
  /** Current values. */
  values: () => T
  /** Validation errors for every field, including untouched ones. */
  errors: () => FormErrors<T>
  /** Fields that were blurred or submitted. */
  touched: () => Partial<Record<keyof T, boolean>>
  /** True while `submit` waits for `onSubmit`. */
  submitting: () => boolean
  /** True after the first submit. */
  submitted: () => boolean
  /** Error thrown by `onSubmit`, if any. */
  submitError: () => Error | undefined
  /** Set one value and run synchronous validation. */
  setValue: <K extends keyof T>(key: K, value: T[K]) => void
  /** Mark one field touched and validate it. */
  blur: (key: keyof T) => void
  /** Mark every field touched, validate, then call `onSubmit`. */
  submit: () => Promise<void>
  /** Restore initial values and clear errors, touched, and submit state. */
  reset: () => void
  /** Binding for one field, ready for `FormField`. */
  field: <K extends keyof T>(key: K) => FormFieldBinding<T, K>
}

function clone<T extends Record<string, unknown>>(values: T): T {
  return { ...values }
}

/**
 * Manage form values, validation, touched state, submit state, and reset.
 *
 * @param options Initial values, validation, and submit handler.
 *
 * @example
 * import { createForm } from '@devansharora18/tardis-ts'
 */
export function createForm<T extends Record<string, unknown>>(
  options: FormOptions<T>
): Form<T> {
  const initial = (): T => clone(options.initial)
  const initialValues = initial()
  const [values, setValues] = createSignal<T>(initialValues)
  const [errors, setErrors] = createSignal<FormErrors<T>>(
    options.validate ? options.validate(initialValues) : {}
  )
  const [touched, setTouched] = createSignal<
    Partial<Record<keyof T, boolean>>
  >({})
  const [submitting, setSubmitting] = createSignal(false)
  const [submitted, setSubmitted] = createSignal(false)
  const [submitError, setSubmitError] = createSignal<Error | undefined>(undefined)

  const validate = (next: T): FormErrors<T> =>
    options.validate ? options.validate(next) : {}

  const update = (next: T): void => {
    setValues(next)
    setErrors(validate(next))
    setSubmitted(false)
  }

  const setValue = <K extends keyof T>(key: K, value: T[K]): void => {
    update({ ...values(), [key]: value })
  }

  const blur = (key: keyof T): void => {
    setTouched({ ...touched(), [key]: true })
    setErrors(validate(values()))
  }

  const submit = async (): Promise<void> => {
    const allTouched = Object.fromEntries(
      Object.keys(values()).map((key) => [key, true])
    ) as Partial<Record<keyof T, boolean>>
    setTouched(allTouched)
    let nextErrors = validate(values())
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return
    setSubmitting(true)
    setSubmitError(undefined)
    try {
      if (options.validateAsync) {
        nextErrors = await options.validateAsync(values())
        setErrors(nextErrors)
        if (Object.keys(nextErrors).length > 0) return
      }
      await options.onSubmit?.(values())
      setSubmitted(true)
    } catch (reason) {
      const error =
        reason instanceof Error ? reason : new Error(String(reason))
      setSubmitError(error)
      options.onSubmitError?.(error)
    } finally {
      setSubmitting(false)
    }
  }

  const reset = (): void => {
    setValues(initial())
    setErrors({})
    setTouched({})
    setSubmitted(false)
    setSubmitError(undefined)
  }

  const field = <K extends keyof T>(key: K): FormFieldBinding<T, K> => ({
    value: () => values()[key],
    onChange: (value: T[K]) => setValue(key, value),
    onBlur: () => blur(key),
    error: () => (touched()[key] ? errors()[key] : undefined),
  })

  return {
    values,
    errors,
    touched,
    submitting,
    submitted,
    submitError,
    setValue,
    blur,
    submit,
    reset,
    field,
  }
}

type MaybeGetter<T> = T | (() => T)

function read<T>(value: MaybeGetter<T> | undefined, fallback: T): T {
  if (value === undefined) return fallback
  return typeof value === 'function' ? (value as () => T)() : value
}

/**
 * interface exported from `@devansharora18/tardis-ts`.
 *
 * @example
 * import { FormFieldProps } from '@devansharora18/tardis-ts'
 */
export interface FormFieldProps {
  /** Visible label. */
  label: MaybeGetter<string>
  /** Validation message; shown only when present. */
  error?: MaybeGetter<string | undefined>
  /** Helper text; hidden while an error is present. */
  hint?: MaybeGetter<string | undefined>
  /** The control, usually `TextField`, `Select`, or `Checkbox`. */
  children?: unknown
}

/** Label + control + error/hint, with the same layout on both hosts. */
export function FormField(props: FormFieldProps): SceneNode {
  return jsx(
    'div',
    { style: { flexDirection: 'column', gap: 4 } },
    jsx(
      'label',
      { style: { fontSize: 13, color: '#a1a1a1' } },
      read(props.label, '')
    ),
    ...(Array.isArray(props.children)
      ? props.children
      : props.children === undefined
        ? []
        : [props.children]),
    dynamic(() => {
      const error = read(props.error, undefined)
      if (error) {
        return jsx(
          'span',
          { style: { fontSize: 12, color: '#ff7b72' } },
          error
        )
      }
      const hint = read(props.hint, undefined)
      if (hint) {
        return jsx('span', { style: { fontSize: 12, color: '#666666' } }, hint)
      }
      return null
    })
  )
}
