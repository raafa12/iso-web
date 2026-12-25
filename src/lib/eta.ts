// Plazo de entrega de la web: preparación bajo pedido + Correos = 3–5 días laborables
// (sin fines de semana ni festivos nacionales). Mismo plazo para el drop y la colección.
// (El correo de "enviado" calcula los 2 días laborables de Correos en netlify/lib/order-mail.js)
export const ETA_MIN = 3;
export const ETA_MAX = 5;
const HOLIDAYS = ["12-25", "01-01", "01-06", "05-01", "08-15", "10-12", "11-01", "12-06", "12-08"];
const md = (d: Date) => `${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export function addWorkDays(from: Date, n: number): Date {
  const d = new Date(from);
  while (n > 0) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() === 0 || d.getDay() === 6 || HOLIDAYS.includes(md(d))) continue;
    n--;
  }
  return d;
}
const MONTH = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const DOW = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
// "entre el mar 30 dic y el lun 4 ene"
export function etaRange(now = new Date()) {
  const a = addWorkDays(now, ETA_MIN), b = addWorkDays(now, ETA_MAX);
  const f = (d: Date) => `${DOW[d.getDay()]} ${d.getDate()} ${MONTH[d.getMonth()]}`;
  return { from: a, to: b, text: `entre el ${f(a)} y el ${f(b)}` };
}
