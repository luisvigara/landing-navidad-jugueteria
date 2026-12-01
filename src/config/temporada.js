/**
 * CONFIGURACIÓN DE TEMPORADA — único lugar para cambiar regalos, precios,
 * fechas de la campaña, promo y horarios.
 *
 * Todo lo que está acá es DATO DE EJEMPLO (sintético). Kodarvia o el negocio
 * lo reemplazan por los datos reales sin tocar el resto del código.
 *
 * Si cambiás regalos o precios, subí `versionCatalogo`: los borradores armados
 * con la versión anterior se detectan como desactualizados y se piden revisar.
 */
export const CONFIG = {
  tienda: {
    nombre: 'Juguetería El Trompo',
    aclaracion: 'nombre de prueba',
    ciudad: 'Neuquén',
    zonaHoraria: 'America/Argentina/Salta', // zona IANA que cubre Neuquén (UTC-3)
  },

  versionCatalogo: 'catalogo-2026.1',

  // Ciclo de campaña: del 1 de diciembre al 5 de enero SIGUIENTE, ambos inclusive.
  // Si `fin` es anterior a `inicio` en el calendario, la temporada cruza el año.
  temporada: {
    nombre: 'Navidad y Reyes',
    inicio: { mes: 12, dia: 1 },
    fin: { mes: 1, dia: 5 },
  },

  promo: {
    porcentajeEfectivo: 15,
    texto: '15% de descuento pagando en efectivo',
    aclaracion: 'Dato de ejemplo. Válido durante toda la temporada.',
  },

  franjasEdad: [
    { id: '0-2', etiqueta: '0 a 2 años' },
    { id: '3-5', etiqueta: '3 a 5 años' },
    { id: '6-8', etiqueta: '6 a 8 años' },
    { id: '9+', etiqueta: '9 años y más' },
  ],

  // `tope` en pesos argentinos enteros. null = sin tope (no hay importe de ejemplo aplicable).
  presupuestos: [
    { id: 'hasta-25000', etiqueta: 'Hasta $ 25.000', tope: 25000 },
    { id: '25000-50000', etiqueta: '$ 25.000 a $ 50.000', tope: 50000 },
    { id: 'mas-50000', etiqueta: 'Más de $ 50.000', tope: null },
  ],

  intereses: [
    { id: 'construir', etiqueta: 'Construir' },
    { id: 'pintar-crear', etiqueta: 'Pintar y crear' },
    { id: 'juego-roles', etiqueta: 'Juego de roles' },
    { id: 'juegos-mesa', etiqueta: 'Juegos de mesa' },
  ],
  maxIntereses: 3,

  // Los seis regalos de ejemplo. Precio en pesos argentinos enteros.
  regalos: [
    { id: 'reg-01', nombre: 'Sonajero de madera con cascabel', edad: '0-2', material: 'Madera de pino sin barniz', precio: 14900, icono: '🪇' },
    { id: 'reg-02', nombre: 'Bloques para apilar (30 piezas)', edad: '3-5', material: 'Madera de lenga', precio: 27800, icono: '🧱' },
    { id: 'reg-03', nombre: 'Muñeca de trapo con dos vestidos', edad: '3-5', material: 'Tela de algodón', precio: 32000, icono: '🧸' },
    { id: 'reg-04', nombre: 'Teatro de títeres de tela', edad: '6-8', material: 'Tela y madera', precio: 36900, icono: '🎭' },
    { id: 'reg-05', nombre: 'Telar de madera para principiantes', edad: '6-8', material: 'Madera y lana', precio: 41500, icono: '🧶' },
    { id: 'reg-06', nombre: 'Ajedrez de madera tallado', edad: '9+', material: 'Madera de algarrobo', precio: 56000, icono: '♟️' },
  ],

  horariosDiciembre: [
    { dias: 'Lunes a sábado', horario: '9:00 a 13:00 y 16:00 a 21:30' },
    { dias: 'Domingos 14 y 21', horario: '17:00 a 21:00' },
    { dias: '24 y 31 de diciembre', horario: '9:00 a 14:00' },
    { dias: '25 de diciembre y 1 de enero', horario: 'Cerrado' },
  ],

  almacenamiento: {
    claveDatos: 'jugueteria-navidad:datos',
    claveBorrador: 'jugueteria-navidad:borrador',
    claveUltima: 'jugueteria-navidad:ultima-consulta',
  },
}
