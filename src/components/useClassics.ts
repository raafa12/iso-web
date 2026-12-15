// Repinta el componente cuando los básicos se abren a la venta (a la hora fijada, sin recargar la página)
import { useEffect, useState } from "react";
import { refreshClassics } from "../lib/shop";

export function useClassicsOpen() {
  const [, setTick] = useState(0);
  useEffect(() => {
    const check = () => { if (refreshClassics()) setTick((n) => n + 1); };
    check();
    const id = window.setInterval(check, 20000);
    return () => window.clearInterval(id);
  }, []);
}
