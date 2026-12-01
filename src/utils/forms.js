import { isBlank } from './validators'

/** Returns `{ field: 'required' }` for every empty field */
export function requiredErrors(values, fields) {
  const errors = {}
  fields.forEach((f) => {
    if (isBlank(values[f])) errors[f] = 'required'
  })
  return errors
}

/** Translates a field error code using `validation.<code>` keys */
export const errorText = (t, errors, field) => (errors?.[field] ? t(`validation.${errors[field]}`) : null)
