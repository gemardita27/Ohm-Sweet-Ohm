import {money} from '../utils/money'
import {endpoint} from '../services/kioskApi'
import {categoryLabel} from '../utils/language'
import {groupMenu} from '../data/productPhotos'

function FoodPhoto({image,name}) {
  return <div className={'food-photo '+(image?.kind || '')}>
    {image && <img src={image.src} alt={name} loading="lazy" onError={e=>{e.currentTarget.hidden=true}}/>}
    <span className="photo-placeholder" aria-hidden="true">{image?.kind==='drink'?'\u{1F964}':image?.kind==='pizza'?'\u{1F355}':'\u03A9'}</span>
  </div>
}
export default function Menu({category,select,cart,settings,show,items,menuError,loading,busy,menuStart,change,count,total,retryMenu,language,changeLanguage,t}) {
  const menuUrl = endpoint(settings.url, 'menu')
  const categories = [...new Set(items.map(item=>item.category))].sort((a,b)=>Number(!/pizza/i.test(a))-Number(!/pizza/i.test(b)))
  const groups = groupMenu(items.filter(item=>item.category===category))
  return <section className="menu-area">
    <header className="brand-header">
      <div className="brand-lockup">
        <span className="brand-mark" aria-hidden="true">Ω</span>
        <div><h1 ref={menuStart} tabIndex="-1">Ohm Sweet Ohm<span className="brand-dot">.</span></h1><span className="brand-sub">PIZZERIA &amp; SODA</span></div>
      </div>
      <div className="header-actions">
        <label className="language-control"><span>{t.language}</span><select value={language} onChange={e=>changeLanguage(e.target.value)}><option value="en">English</option><option value="fil">Filipino</option></select></label>
        <button disabled={busy} className="outline-btn settings-button" onClick={()=>show('settings')} aria-label={t.settings}>⚙ <span>{t.settings}</span></button>
      </div>
    </header>
    <div className="hero-banner">
      <div className="hero-copy">
        <p className="hero-kicker">{language==='fil'?'PIZZA + INUMIN':'PIZZA + GOOD COMPANY'}</p>
        <h2>{language==='fil'?<>Kain tayo,<br/><em>ka-ohm!</em></>:<>A slice of<br/><em>sweet ohm.</em></>}</h2>
        <p>{t.intro}</p>
        {settings.sample && <span className="sample-tag">{t.sample}</span>}
      </div>
      <div className="hero-food" aria-hidden="true"><img src="/food/supreme.webp" alt="" onError={e=>{e.currentTarget.hidden=true}}/></div>
      <div className="hero-checker" aria-hidden="true"/>
    </div>
    {loading && <p className="notice" role="status">{t.loading}</p>}
    {menuError && <div role="alert" className="notice my-5"><p>{menuError}</p><div className="mt-3 flex gap-4">
      <button className="outline-btn" onClick={retryMenu}>{t.retry}</button>
      {menuUrl && <a className="underline" href={menuUrl.href} target="_blank" rel="noreferrer">{t.api}</a>}
    </div></div>}
    {!loading && !menuError && !items.length && <p className="notice">{t.noDishes}</p>}
    <nav aria-label={t.categories} className="menu-tabs">{categories.map(c=><button key={c} aria-pressed={c===category} className="tab category-tab" onClick={()=>select(c)}><span aria-hidden="true">{/pizza/i.test(c)?'🍕':/drink/i.test(c)?'🥤':'•'}</span> {categoryLabel(c,language)}</button>)}</nav>
    {!loading && !menuError && groups.length>0 && <div className="section-heading"><h2>{categoryLabel(category,language)}</h2><span>{language==='fil'?'Piliin ang laki':'Choose your size'}</span></div>}
    <div className="dish-grid">{!loading && !menuError && groups.map(group=>{
      const quantity=group.variants.reduce((sum,item)=>sum+(cart[item.item_code]||0),0)
      return <article key={group.key} className="product-card">
        <div className="product-visual"><FoodPhoto image={group.image} name={group.name}/>{quantity>0 && <span className="badge">{quantity}</span>}</div>
        <div className="product-info">
          <h3>{group.name}</h3>
          {group.description && <p className="product-description">{group.description}</p>}
          <div className="size-grid">{group.variants.map(item=><button disabled={busy} key={item.item_code} className="size-button" data-selected={cart[item.item_code]>0} aria-label={t.add+' '+item.name+', '+money(item.price)} onClick={()=>change(item.item_code,1)}>
            <span>{item.size || t.add}</span><strong>{money(item.price)}</strong><span className="size-add" aria-hidden="true">+</span>
          </button>)}</div>
        </div>
      </article>
    })}</div>
    <a href="#order" className="mobile-order">{t.view} · {count} · {money(total)} <span aria-hidden="true">→</span></a>
    <footer className="menu-footer"><span>OHM SWEET OHM</span><span>Ω</span></footer>
  </section>
}
