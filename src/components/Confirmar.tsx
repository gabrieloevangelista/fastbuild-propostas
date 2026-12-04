"use client";
import { useEffect, useRef } from "react";

// Diálogo de confirmação para ações que não têm volta.
export default function Confirmar({ aberto, titulo, texto, acao, ocupado, onConfirmar, onFechar }: {
  aberto: boolean; titulo: string; texto: React.ReactNode; acao: string; ocupado?: boolean;
  onConfirmar: () => void; onFechar: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (aberto && !d.open) d.showModal();
    if (!aberto && d.open) d.close();
  }, [aberto]);
  return (
    <dialog ref={ref} className="dialogo" onClose={onFechar} onClick={(e) => { if (e.target === e.currentTarget) onFechar(); }}>
      <div className="dialogo-corpo">
        <h3>{titulo}</h3>
        <p>{texto}</p>
        <div className="dialogo-acoes">
          <button className="btn" onClick={onFechar} disabled={ocupado}>Cancelar</button>
          <button className="btn perigo" onClick={onConfirmar} disabled={ocupado} autoFocus>{ocupado ? "Excluindo" : acao}</button>
        </div>
      </div>
    </dialog>
  );
}
