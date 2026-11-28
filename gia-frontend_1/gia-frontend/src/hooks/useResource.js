// Hook para cargar datos de un servicio.
// Devuelve los datos, si están cargando, el error (si lo hubo) y una función para recargar.

import { useCallback, useEffect, useState } from 'react';

// Carga datos de un servicio y expone loading, error y reload.
export function useResource(loader, deps = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const load = useCallback(loader, deps);

  // Vuelve a pedir los datos al servicio.
  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await load());
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [load]);

  // Carga los datos la primera vez y cada vez que cambian las dependencias.
  useEffect(() => { reload(); }, [reload]);

  return { data, setData, loading, error, reload };
}
