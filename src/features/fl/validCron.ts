const cronFields = [
  { min: 0, max: 59 },
  { min: 0, max: 23 },
  { min: 1, max: 31, allowLast: true },
  {
    min: 1,
    max: 12,
    names: 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' '),
  },
  { min: 0, max: 6, names: 'mon tue wed thu fri sat sun'.split(' ') },
]

function validCronExpression(
  expression: string,
  { min, max, names, allowLast }: (typeof cronFields)[number],
) {
  const numeric = /^(\*|\d+)(?:-(\d+))?(?:\/(\d+))?$/.exec(expression)
  if (numeric) {
    const [, first, last, step] = numeric
    if (first === '*' && last !== undefined) return false
    const start = first === '*' ? min : Number(first)
    const end = Number(
      last ?? (first === '*' || step !== undefined ? max : start),
    )
    return (
      start >= min &&
      start <= end &&
      end <= max &&
      (step === undefined || (Number(step) > 0 && Number(step) <= end - start))
    )
  }
  if (allowLast && expression === 'last') return true
  const named = /^([a-z]+)(?:-([a-z]+))?$/.exec(expression)
  if (!names || !named) return false
  const start = names.indexOf(named[1])
  const end = named[2] === undefined ? start : names.indexOf(named[2])
  return start >= 0 && end >= start
}

export function validCron(value: string) {
  if (value.length > 128) return false
  const fields = value.trim().toLowerCase().split(/\s+/)
  return (
    fields.length === cronFields.length &&
    fields.every((field, index) =>
      field.split(',').every((part) => validCronExpression(part, cronFields[index])),
    )
  )
}

