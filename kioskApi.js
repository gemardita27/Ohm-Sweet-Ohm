export function requestId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2,'0')).join('')
}

export function endpoint(base, path) {
  if (!URL.canParse(base)) return null
  const url = new URL(base)
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return null
  return new URL('/api/v1/' + path, url)
}

async function call(base, path, options) {
  const url = endpoint(base, path)
  if (!url) throw new Error('Enter the Kong address including http:// or https:// in Settings.')
  let response
  try {
    response = await fetch(url, options)
  } catch (error) {
    if (error.name === 'TimeoutError') throw new Error('No response from ' + url.host + ' within 15 seconds.', {cause: error})
    throw new Error('Cannot reach ' + url.host + ' or the browser blocked access. Check the network and Kong CORS settings.', {cause: error})
  }
  if (!response.ok) {
    const hints = {
      401: 'Check the API login requirements.',
      403: 'Check the route permissions.',
      404: 'Check the Kong route and backend path.',
      502: 'Check the upstream backend address and port.',
      503: 'Check that the backend is running.',
      504: 'The upstream request timed out.'
    }
    throw new Error('HTTP ' + response.status + ' on ' + url.pathname + '. ' + (hints[response.status] || 'Check the gateway logs.'))
  }
  const body = await response.json().catch(() => {
    throw new Error('Expected JSON from ' + url.pathname + '. Check the gateway route.')
  })
  if (!body) throw new Error('Empty API response from ' + url.pathname + '.')
  return body.message ?? body
}

export async function getMenu(base, signal) {
  const data = await call(base,'menu',{signal:AbortSignal.any([signal,AbortSignal.timeout(15000)])})
  const seen = new Set()
  if (!Array.isArray(data.items)) throw new Error('Missing menu items.')
  return data.items.map(item => {
    const name = item.name ?? item.item_name
    const category = item.category ?? item.item_group
    if (![item.item_code,name,category].every(value=>typeof value==='string' && value.trim())
        || seen.has(item.item_code) || item.item_code in Object.prototype
        || !Number.isFinite(item.price) || item.price<0) throw new Error('Invalid menu item.')
    seen.add(item.item_code)
    const fallback = category === 'Drinks' ? '🥤' : category === 'Pizzas' ? '🍕' : '🍽'
    return {
      ...item, name, category,
      icon: typeof item.icon === 'string' ? item.icon : fallback,
      description: typeof item.description === 'string' ? item.description : ''
    }
  })
}

export async function submitOrder(base, cart, key, orderType, paymentPreference) {
  const items = Object.entries(cart).map(([item_code,qty])=>({item_code,qty}))
  if (!items.length || items.some(item=>!Number.isSafeInteger(item.qty) || item.qty<1)) throw new Error('Check the order quantities.')
  const data = await call(base,'orders',{
    method:'POST', headers:{'Content-Type':'application/json','Idempotency-Key':key},
    body:JSON.stringify({items,order_type:orderType,payment_preference:paymentPreference}),signal:AbortSignal.timeout(15000)
  })
  if (typeof data.order_no!=='string' || !data.order_no.trim()) throw new Error('Missing order number. Retry the same order.')
  return data.order_no
}
