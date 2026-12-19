import {useEffect,useRef} from 'react'
export default function Modal({title, close, children}) {
  const ref = useRef(null)
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return <dialog ref={ref} aria-labelledby="dialog-title" onCancel={close}>
    <h2 id="dialog-title">{title}</h2>{children}
  </dialog>
}
