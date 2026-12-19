import {money} from '../utils/money'
import {foodPhoto} from '../data/productPhotos'

export default function OrderPanel({cart,error,menuError,loading,busy,change,lines,unavailable,count,total,place,back,clearCart,t,orderType,setOrderType,paymentPreference,setPaymentPreference}) {
  return <aside id="order" className="card self-start scroll-mt-4 lg:sticky lg:top-6 lg:max-h-[calc(100dvh-3rem)] lg:overflow-y-auto">
    <div className="order-heading"><h2>{t.yourOrder}</h2><span className="order-count" aria-hidden="true">{count}</span></div><span role="status" className="sr-only">{count}, {t.total} {money(total)}</span>
    <fieldset disabled={busy} className="my-4"><legend className="font-bold">{t.orderType}</legend>
      <div className="flex flex-wrap gap-2">{[['DINE_IN',t.dineIn],['TAKEOUT',t.takeout]].map(([v,label])=><button key={v} className="tab" aria-pressed={orderType===v} onClick={()=>setOrderType(v)} type="button">{label}</button>)}</div>
    </fieldset>
    <label className="block font-bold">{t.payment}<select disabled={busy} value={paymentPreference} onChange={e=>setPaymentPreference(e.target.value)}>
      <option value="CASH">{t.cash}</option><option value="CARD">{t.card}</option><option value="E-WALLET">{t.wallet}</option>
    </select></label><p className="text-sm text-muted">{t.paymentNote}</p>
    {count===0 && <div className="empty-order"><span aria-hidden="true">{'\u2661'}</span><p>{t.empty}</p></div>}
    {lines.map(({item_code:code,name,price})=><div className="border-b border-edge py-4" key={code}>
      <div className="order-line"><div className="flex items-center gap-2 min-w-0">{foodPhoto({item_code:code,name}) && <img className="order-thumb" src={foodPhoto({item_code:code,name}).src} alt="" onError={e=>{e.currentTarget.hidden=true}}/>}<span>{name}</span></div><span>{money(price*cart[code])}</span></div>
      <p className="my-1 text-muted">{money(price)} {t.each}</p>
      <div className="flex flex-wrap items-center gap-3"><button disabled={busy} className="step" aria-label={'− '+name} onClick={()=>change(code,-1)}>-</button><b>{cart[code]}</b><button disabled={busy} className="step" aria-label={'+ '+name} onClick={()=>change(code,1)}>+</button><button disabled={busy} className="ml-auto p-2 font-bold text-rose-300" onClick={()=>change(code,-cart[code])}>{t.remove}</button></div>
    </div>)}
    {unavailable.map(code=><p key={code} role="alert">{code} unavailable. <button onClick={()=>change(code,-cart[code])}>{t.remove}</button></p>)}
    <div className="flex items-baseline justify-between py-5 text-2xl font-bold">{t.total} <span className="text-4xl">{money(total)}</span></div>
    {count>0 && <p className="discount-note">{t.discountNote}</p>}
    {error && <p role="alert" className="mb-3 text-rose-300">{error}</p>}
    <button className="primary" disabled={!count || busy || loading || !!menuError || unavailable.length>0} onClick={place}>{busy ? t.placing : t.place}</button>
    {count>0 && <button className="quiet" disabled={busy} onClick={clearCart}>{t.clear}</button>}
    <button className="quiet" onClick={back}>{t.back}</button>
  </aside>
}
