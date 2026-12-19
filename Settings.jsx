import {useState} from 'react'
import Modal from './Modal'
export default function Settings({settings,close,save,t}) {
  const [draft,setDraft]=useState(settings)
  return <Modal title={t.settings} close={close}><form onSubmit={e=>{e.preventDefault();save(draft)}}>
    <p className="text-muted my-4">{t.settingsNote}</p>
    <label className="block font-bold">Kong proxy URL<input type="url" required={!draft.sample} placeholder="http://192.168.1.10:8000" value={draft.url} onChange={e=>setDraft({...draft,url:e.target.value})}/></label>
    <label className="check"><input type="checkbox" checked={draft.sample} onChange={e=>setDraft({...draft,sample:e.target.checked})}/> {t.sampleData}</label>
    <label className="check"><input type="checkbox" checked={draft.fail} onChange={e=>setDraft({...draft,fail:e.target.checked})}/> {t.simulate}</label>
    <button className="primary">{t.save}</button><button type="button" className="quiet" onClick={close}>{t.cancel}</button>
  </form></Modal>
}
