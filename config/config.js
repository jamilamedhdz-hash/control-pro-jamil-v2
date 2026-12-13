// CONFIG 100% MODIFICABLE - Sirve para CUALQUIER negocio, no solo panadería
module.exports = {
  negocio_defecto: {
    nombre: 'Mi Empresa',
    tipo: 'general', // panaderia | farmacia | pulperia | restaurante | ferreteria | general
    direccion: 'Managua, Nicaragua',
    moneda: 'C$',
    gastosMensuales: 3000,
    gananciaDeseada: 25,
    mermaPct: 5
  },
  moneda_defecto: 'C$',
  idioma_defecto: 'es', // es | en
  tema_defecto: 'azul_pro', // azul_pro | verde_dinero | oscuro_elite | claro_clean
  ivaPct: 15, // Cambialo: 15 Nicaragua, 13 El Salvador, 0 exento
  zona_horaria: 'America/Managua',
  // Tipos de negocio listos - Si mañana es farmacia, solo cambiás tipo arriba
  tipos_negocio: {
    panaderia: { unidad_defecto: 'lb', categorias: ['Materia Prima', 'Producto Terminado'] },
    farmacia: { unidad_defecto: 'unidad', categorias: ['Medicina', 'Insumo'] },
    pulperia: { unidad_defecto: 'unidad', categorias: ['Abarrotes', 'Bebidas'] },
    general: { unidad_defecto: 'unidad', categorias: ['Materia Prima', 'Producto'] }
  }
};