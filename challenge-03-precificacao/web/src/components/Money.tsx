const fmt = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
})

export function Money({ value }: { value: number }) {
  return <span>{fmt.format(value)}</span>
}
