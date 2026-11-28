// Reglas de los 3 esquemas de comisiones.
// Para cambiar un tramo, una tasa o un valor por defecto, edita ESQUEMAS. Las dos páginas lo leen de aquí.

window.ESQUEMAS = {
  // Venta mensual mínima para cobrar comisión (aplica a los 3 esquemas)
  ventaMinimaMensual: 5000,

  // Esquema 1: la tasa depende del tamaño de la venta mensual en dólares
  esquema1: {
    nombre: "Esquema 1",
    cortes: [5000, 12000, 25000, 45000],        // límites de venta mensual
    tasas:  [0, 0.12, 0.15, 0.20, 0.24],        // una tasa más que cortes
    bonoCumplimiento: { desde: 1.2, puntos: 0.02 } // +2 puntos desde 120% de la meta
  },

  // Esquema 2: la tasa depende del % de cumplimiento de la meta individual
  esquema2: {
    nombre: "Esquema 2",
    cortes: [0.6, 0.8, 1.0, 1.2],
    tasas:  [0.12, 0.15, 0.20, 0.24, 0.26]
  },

  // Esquema 3: Esquema 2 + bono por clientes nuevos
  esquema3: {
    nombre: "Esquema 3",
    bono: { cortes: [0.6, 0.8, 1.0, 1.2], tasas: [0.01, 0.02, 0.03, 0.04, 0.05] },
    clientesMes: 3,
    ticket: 1500,
    montoMinimoBono: 5000                       // sin bono si (meta de clientes × % cumplimiento) es menor
  },

  // Objetivo ajustado = el mayor entre la meta 2027, el promedio digital + % del print, y el mínimo
  objetivoAjustado: { pctPrint: 0.30, minimo: 6000 },

  // Valores iniciales de los controles
  defaults: { cumplimiento: 1.0, cumplimientoClientes: 0.8, ajusteMetas: 0, modoObjetivo: "porEsquema" }
};

// ---------- Cálculo (no hace falta editar) ----------
window.Calc = (function () {
  const E = window.ESQUEMAS;

  function tramo(cortes, x) { let i = 0; while (i < cortes.length && x >= cortes[i] - 1e-9) i++; return i; }

  function objetivoAjustado(p, opt) {
    const o = Object.assign({}, E.objetivoAjustado, opt || {});
    return Math.max(p.meta2027, p.promDigital + o.pctPrint * p.promPrint, o.minimo);
  }

  // Tasa Esquema 1. v = venta mensual, c = % cumplimiento
  function tasaE1(v, c) {
    if (v < E.ventaMinimaMensual) return { tasa: 0, tramo: 0 };
    const i = tramo(E.esquema1.cortes, v);
    const b = c >= E.esquema1.bonoCumplimiento.desde - 1e-9 ? E.esquema1.bonoCumplimiento.puntos : 0;
    return { tasa: E.esquema1.tasas[i] + b, tramo: i };
  }

  // Tasa Esquema 2
  function tasaE2(v, c) {
    const i = tramo(E.esquema2.cortes, c);
    if (v < E.ventaMinimaMensual) return { tasa: 0, tramo: i };
    return { tasa: E.esquema2.tasas[i], tramo: i };
  }

  // Bono Esquema 3. k = % cumplimiento clientes nuevos
  function bonoE3(k, opt) {
    const o = Object.assign({ clientesMes: E.esquema3.clientesMes, ticket: E.esquema3.ticket }, opt || {});
    const meta = o.clientesMes * o.ticket * 12;
    if (meta * k < E.esquema3.montoMinimoBono) return 0;
    return E.esquema3.bono.tasas[tramo(E.esquema3.bono.cortes, k)];
  }

  // Etiquetas de tramos para mostrar en pantalla
  const $k = n => "$" + (n >= 1000 ? Math.round(n / 1000) + "K" : n);
  const pc = x => Math.round(x * 100) + "%";
  function etiquetasE1() {
    const c = E.esquema1.cortes, t = E.esquema1.tasas;
    return t.map((tasa, i) => [i === 0 ? "Venta mensual < " + $k(c[0]) : i === c.length ? $k(c[i - 1]) + " o más" : $k(c[i - 1]) + " – " + $k(c[i]), tasa]);
  }
  function etiquetasCumplimiento(cortes, tasas) {
    return tasas.map((tasa, i) => [i === 0 ? "< " + pc(cortes[0]) : i === cortes.length ? pc(cortes[i - 1]) + " o más" : pc(cortes[i - 1]) + " – " + (Math.round(cortes[i] * 100) - 1) + "%", tasa]);
  }
  function etiquetasE2() { return etiquetasCumplimiento(E.esquema2.cortes, E.esquema2.tasas); }

  return { tramo, objetivoAjustado, tasaE1, tasaE2, bonoE3, etiquetasE1, etiquetasE2, etiquetasCumplimiento };
})();
