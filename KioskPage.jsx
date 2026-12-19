import Menu from '../components/Menu'
import OrderPanel from '../components/OrderPanel'
import Settings from '../components/Settings'
import Receipt from '../components/Receipt'
import useKiosk from '../hooks/useKiosk'

export default function KioskPage() {
  const kiosk = useKiosk()
  return <main className="kiosk-layout">
    <Menu {...kiosk}/>
    <OrderPanel {...kiosk}/>
    {kiosk.modal === 'settings' && <Settings t={kiosk.t} settings={kiosk.settings} close={()=>kiosk.show(null)} save={kiosk.saveSettings}/>}
    {kiosk.modal === 'receipt' && <Receipt t={kiosk.t} sample={kiosk.settings.sample} ticket={kiosk.ticket} restart={kiosk.restart}/>}
  </main>
}
