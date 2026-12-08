/* CONFIG — todo lo que cambia por el negocio vive acá.
   Fuente única: lo leen los componentes .astro en el build y las islas en el cliente. */
export const CONFIG = {
  nombre:   "Bodegón MYKS",
  direccion:"Av. Principal, Urbanización Don Perucho",
  rif:      "V-19144828-2",
  whatsapp: "584247146194",            // +58 424-7146194
  whatsappVisible: "+58 424 7146194",
  mapsQuery:"Urbanización Don Perucho, Venezuela",
  horarios: "De 8:30 a.m. a 7:30 p.m.",
  /* DATOS FICTICIOS — reemplazar por los reales antes de compartir la página. */
  pago: {
    banco:   "Banco Provincial",
    cuenta:  "500000",
    telefono:"0412558995",
  },
  moneda:   "Bs.",
  /* Respaldo de la tasa Bs./USD cuando falla la consulta en vivo:
     el negocio lo actualiza cuando cambie. */
  tasaUsd:  932,
  zona:     "dentro de la urbanización Don Perucho",
} as const;

export const mediosPago: readonly string[] = [
  `Cuenta ${CONFIG.pago.cuenta} · ${CONFIG.pago.banco}`,
  `Cédula/RIF: ${CONFIG.rif}`,
  `Número de teléfono: ${CONFIG.pago.telefono}`,
];

/** Los tres medios de pago en una sola línea, unidos por « · »: el
    mensaje de WhatsApp y «Dónde estamos» (S1). */
export const mediosPagoTexto = mediosPago.join(' · ');

export const urlMaps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(CONFIG.mapsQuery)}`;
export const urlWa = `https://wa.me/${CONFIG.whatsapp}`;
export const urlMapaEmbebido = `https://maps.google.com/maps?q=${encodeURIComponent(CONFIG.mapsQuery)}&output=embed`;
