import {useCallback,useEffect,useRef,useState} from 'react'
import {samples} from '../data/sampleMenu'
import {getMenu,submitOrder,requestId} from '../services/kioskApi'
import {readSettings,persistSettings} from '../utils/settings'
import {getLabels} from '../utils/language'

export default function useKiosk() {
  const [category,select] = useState('Mains')
  const [cart,setCart] = useState(Object.create(null))
  const [settings,setSettings] = useState(readSettings)
  const [modal,show] = useState(null)
  const [ticket,setTicket] = useState('')
  const [error,setError] = useState('')
  const [items,setItems] = useState([])
  const [menuError,setMenuError] = useState('')
  const [loading,setLoading] = useState(true)
  const [busy,setBusy] = useState(false)
  const [language,setLanguage] = useState(() => {
    try { return localStorage.getItem('kiosk-language') === 'fil' ? 'fil' : 'en' }
    catch { return 'en' }
  })
  const [orderType,setOrderTypeState] = useState('DINE_IN')
  const [paymentPreference,setPaymentPreferenceState] = useState('CASH')
  function setPaymentPreference(value) {
    if (lock.current || !['CASH','CARD','E-WALLET'].includes(value)) return
    attempt.current = null
    setPaymentPreferenceState(value)
  }
  function changeLanguage(value) {
    if (!['en','fil'].includes(value)) return
    setLanguage(value)
    try { localStorage.setItem('kiosk-language',value) } catch { /* session only */ }
  }
  function setOrderType(value) {
    if (lock.current || !['DINE_IN','TAKEOUT'].includes(value)) return
    attempt.current = null
    setOrderTypeState(value)
  }
  const lock = useRef(false)
  const attempt = useRef(null)
  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      setLoading(true)
      setMenuError('')
      try {
        const result = settings.sample ? samples : await getMenu(settings.url,controller.signal)
        if (!controller.signal.aborted) {
          setItems(result)
          select(result.find(item=>/pizza/i.test(item.category))?.category || result[0]?.category || '')
        }
      } catch (error) {
        if (!controller.signal.aborted) setMenuError('Menu unavailable. ' + error.message)
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    load()
    return () => controller.abort()
  },[settings])
  const menuStart = useRef(null)
  function change(name,delta) {
    if (lock.current) return
    attempt.current = null
    setError('')
    setCart(current => {
      const next = {...current}
      next[name] = (Object.hasOwn(current,name) ? current[name] : 0) + delta
      if(next[name] <= 0) delete next[name]
      return next
    })
  }
  const lines = Object.keys(cart).map(code=>items.find(item=>item.item_code===code)).filter(Boolean)
  const unavailable = Object.keys(cart).filter(code=>!items.some(item=>item.item_code===code))
  const count = Object.values(cart).reduce((a,b)=>a+b,0)
  const total = lines.reduce((sum,item)=>sum+cart[item.item_code]*item.price,0)
  async function place() {
    if(lock.current || loading || menuError || !count || lines.length !== Object.keys(cart).length) return
    lock.current = true
    setBusy(true)
    try {
      if(settings.fail) throw new Error('Simulated failure. Turn off the simulation in Settings to retry.')
      attempt.current ||= requestId()
      const number = settings.sample ? 'DEMO-'+attempt.current.slice(0,6).toUpperCase()
        : await submitOrder(settings.url,cart,attempt.current,orderType,paymentPreference)
      setTicket(number)
      setCart({})
      attempt.current = null
      setError('')
      show('receipt')
    } catch (err) {setError(err.message+' Your cart is still here.')}
    finally {lock.current=false;setBusy(false)}
  }
  function back() {menuStart.current.focus();menuStart.current.scrollIntoView({block:'start'})}
  const restart = useCallback(() => {
    show(null)
    setTicket('')
    setOrderTypeState('DINE_IN')
    setPaymentPreferenceState('CASH')
    select(items.find(item=>/pizza/i.test(item.category))?.category || items[0]?.category || '')
    requestAnimationFrame(() => {
      menuStart.current?.focus({preventScroll:true})
      window.scrollTo(0, 0)
    })
  }, [items])
  function saveSettings(value) {
    if (value.url !== settings.url || value.sample !== settings.sample) clearCart()
    setSettings(value)
    persistSettings(value)
    setError('')
    show(null)
  }
  function clearCart() {
    attempt.current = null
    setCart({})
    setOrderTypeState('DINE_IN')
    setPaymentPreferenceState('CASH')
    setError('')
  }
  function retryMenu() { setSettings({...settings}) }
  return { category,select,cart,settings,modal,show,ticket,error,items,menuError,loading,busy,menuStart,change,lines,unavailable,count,total,place,back,restart,saveSettings,clearCart,retryMenu,language,changeLanguage,t:getLabels(language),orderType,setOrderType,paymentPreference,setPaymentPreference }
}
