const photo = (name) => '/food/' + name + '.webp'
const products = [
  { re: /^PZ01|pepperoni/i, image: 'pepperoni', kind: 'pizza' },
  { re: /^PZ02|margherita/i, image: 'margherita', kind: 'pizza' },
  { re: /^PZ03|hawaiian/i, image: 'hawaiian', kind: 'pizza' },
  { re: /^PZ04|spinach/i, image: 'spinach', kind: 'pizza' },
  { re: /^PZ05|4[- ]cheese|four cheese/i, image: 'four-cheese', kind: 'pizza' },
  { re: /^PZ06|all[- ]meat/i, image: 'all-meat', kind: 'pizza' },
  { re: /^PZ07|supreme/i, image: 'supreme', kind: 'pizza' },
  { re: /^CKZ(?:-|$)|coke zero/i, image: 'coke-zero', kind: 'drink' },
  { re: /^CK(?:-|$)|coke|cola/i, image: 'coke', kind: 'drink' },
  { re: /^SP(?:-|$)|sprite/i, image: 'sprite', kind: 'drink' },
  { re: /^RY(?:-|$)|royal/i, image: 'royal', kind: 'drink' },
  { re: /^IT(?:-|$)|iced tea/i, image: 'iced-tea', kind: 'drink' },
]
export function foodPhoto(item) {
  const product = products.find(p => p.re.test(item.item_code) || p.re.test(item.name || ''))
  return product ? {src: photo(product.image), kind: product.kind} : null
}
const sizeOrder = { S: 1, M: 2, L: 3, XL: 4 }
export function groupMenu(items) {
  const groups = new Map()
  for (const item of items) {
    const match = item.name.match(/^(.*?)[-\s]+(S|M|L|XL)$/i)
    const codeSize = item.item_code.match(/-(S|M|L|XL)$/i)
    const size = item.size || match?.[2]?.toUpperCase() || codeSize?.[1]?.toUpperCase() || ''
    const base = item.base_name || match?.[1] || item.name
    const key = item.category + ':' + (size ? item.item_code.replace(/-(S|M|L|XL)$/i, '') : item.item_code)
    if (!groups.has(key)) groups.set(key, {key, name: base, description: item.description, image: foodPhoto(item), variants: []})
    groups.get(key).variants.push({...item, size})
  }
  return [...groups.values()].map(group => ({...group, variants: group.variants.sort((a,b)=>(sizeOrder[a.size]||0)-(sizeOrder[b.size]||0))}))
}
