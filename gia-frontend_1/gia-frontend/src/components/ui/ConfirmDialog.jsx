// Ventana para confirmar acciones delicadas, como eliminar un empleado.
// Si el backend rechaza la acción, muestra el error dentro de la misma ventana.

import { useState } from 'react';
import Modal from './Modal.jsx';
import Button from './Button.jsx';

export default function ConfirmDialog({ open, title, message, confirmLabel = 'Confirmar', danger, onConfirm, onClose }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const close = () => { setError(null); onClose(); };
  // Ejecuta la acción; si falla, muestra el error y deja la ventana abierta.
  const confirm = async () => {
    setBusy(true);
    setError(null);
    try {
      await onConfirm();
      close();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal open={open} title={title} onClose={close} size="sm"
      footer={<>
        <Button variant="ghost" onClick={close}>Cancelar</Button>
        <Button variant={danger ? 'danger' : 'primary'} loading={busy} onClick={confirm}>{confirmLabel}</Button>
      </>}>
      <p className="confirm__msg">{message}</p>
      {error && <p className="alert alert--error" role="alert">{error}</p>}
    </Modal>
  );
}
