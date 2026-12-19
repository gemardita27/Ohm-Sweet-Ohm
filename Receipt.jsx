import {useEffect,useState} from 'react'
import Modal from './Modal'

function ReceiptCountdown({onFinish,t}) {
  const [seconds,setSeconds] = useState(15)
  useEffect(() => {
    const deadline = Date.now()+15000
    function tick() {
      const remaining = Math.max(0,Math.ceil((deadline-Date.now())/1000))
      if (!remaining) onFinish()
      else setSeconds(remaining)
    }
    const timer=window.setInterval(tick,250)
    document.addEventListener('visibilitychange',tick)
    return () => {window.clearInterval(timer);document.removeEventListener('visibilitychange',tick)}
  },[onFinish])
  return <p role="timer" className="mb-3 text-muted">{t.returning} {seconds} {t.seconds}.</p>
}
export default function Receipt({sample,ticket,restart,t}) {
  return <Modal title={sample ? t.samplePlaced : t.placed} close={restart}><div className="text-center">
    <p className="mt-3 text-muted">{t.number}</p><strong className="receipt-number my-4 block text-accent">{ticket}</strong>
    <p className="text-muted">{t.watch}</p>
    <ol className="my-5 list-decimal rounded-2xl bg-canvas py-4 pl-12 pr-4 text-left"><li>{t.step1}</li><li>{t.step2}</li><li>{t.step3}</li></ol>
    <ReceiptCountdown onFinish={restart} t={t}/>
    <button className="primary" onClick={restart}>{t.start}</button>
  </div></Modal>
}
