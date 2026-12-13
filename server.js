// ============================================
// CONTROL PRO 2.0 - SERVER - POR JAMIL HERNANDEZ
// Lenguajes: JavaScript, Node.js
// Base: datos.json - Listo para web permanente
// Sirve para CUALQUIER negocio: Panaderia, Farmacia, Pulperia, etc.
// ============================================
const http = require('http');
const fs = require('fs');
const path = require('path');
const CONFIG = require('./config/config.js');
const PORT = process.env.PORT || 3000;
const DB_FILE = 'datos.json';

// ---------- BASE DE DATOS ----------
let db = {
  negocio: { ...CONFIG.negocio_defecto },
  config: { idioma: CONFIG.idioma_defecto, tema: CONFIG.tema_defecto, ivaPct: CONFIG.ivaPct },
  materias: [], productos: [], movimientos: [], ventas: [],
  activos: [], pasivos: [], gastos: [],
  creador: 'Jamil Hernandez'
};

if (fs.existsSync(DB_FILE)) {
  try {
    let t = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
    db = { ...db, ...t, creador: 'Jamil Hernandez', config: { ...db.config, ...(t.config || {}) } };
    if (!db.activos) db.activos = [];
    if (!db.pasivos) db.pasivos = [];
    if (!db.gastos) db.gastos = [];
  } catch (e) {}
}

function guardar() { try { fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2)); } catch (e) {} }

function kardex(tipo, nombre, cantidad, costo, motivo, detalle) {
  db.movimientos.unshift({ id: Date.now() + Math.random(), fecha: new Date().toLocaleString('es-NI', { timeZone: CONFIG.zona_horaria }), tipo, nombre, cantidad: Number(cantidad) || 0, costo: Number(costo) || 0, motivo, detalle: detalle || '' });
  if (db.movimientos.length > 800) db.movimientos.pop();
  guardar();
}

// Datos de ejemplo solo si está vacío - Sirve para cualquier negocio, cambialos después
if (db.materias.length === 0 && db.productos.length === 0) {
  db.materias = [
    { id: 1, nombre: 'Harina de Trigo', unidad: 'lb', stock: 50, costoProm: 22, min: 10, proveedor: 'Distribuidora Central', vence: '2026-12-30' },
    { id: 2, nombre: 'Azucar', unidad: 'lb', stock: 20, costoProm: 18, min: 5, proveedor: 'Distribuidora Central', vence: '' },
    { id: 3, nombre: 'Manteca', unidad: 'lb', stock: 15, costoProm: 35, min: 5, proveedor: 'Proveedor Local', vence: '' }
  ];
  db.productos = [
    { id: 1, nombre: 'Pan Simple', precio: 19, stock: 10, costoUnit: 13.2, receta: [{ materia: 'Harina de Trigo', cant: 0.5 }, { materia: 'Azucar', cant: 0.1 }, { materia: 'Manteca', cant: 0.05 }] },
    { id: 2, nombre: 'Queque Vainilla', precio: 120, stock: 5, costoUnit: 85, receta: [{ materia: 'Harina de Trigo', cant: 1 }, { materia: 'Azucar', cant: 0.5 }, { materia: 'Manteca', cant: 0.3 }] }
  ];
  guardar();
}

// ---------- ANALISIS + IMPUESTOS + ACTIVOS / PASIVOS ----------
function analizar() {
  let gastoPorUnidad = (Number(db.negocio.gastosMensuales) || 3000) / 600;
  let mermaFactor = 1 + (Number(db.negocio.mermaPct) || 5) / 100;
  let gananciaFactor = 1 + (Number(db.negocio.gananciaDeseada) || 25) / 100;
  let ivaPct = Number(db.config.ivaPct ?? CONFIG.ivaPct) || 0;

  let analisis = db.productos.map(p => {
    let costoMP = Number(p.costoUnit) || 0;
    let costoRealActual = 0;
    (p.receta || []).forEach(r => { let m = db.materias.find(x => x.nombre === r.materia); if (m) costoRealActual += (Number(r.cant) || 0) * (Number(m.costoProm) || 0); });
    if (costoRealActual > 0) costoMP = costoRealActual;
    let costoConMerma = costoMP * mermaFactor;
    let costoTotal = costoConMerma + gastoPorUnidad;
    let precioIdeal = Math.ceil(costoTotal * gananciaFactor);
    let precioMinimo = Math.ceil(costoTotal * 1.05);
    let ganancia = (Number(p.precio) || 0) - costoTotal;
    let margen = p.precio > 0 ? (ganancia / p.precio * 100) : 0;
    let estado = 'EQUILIBRADO', color = 'green', reco = '';
    if (ganancia < 0) { estado = 'PERDIENDO'; color = 'red'; reco = 'Perdes ' + db.negocio.moneda + ' ' + Math.abs(ganancia).toFixed(2) + ' por unidad. Minimo ' + db.negocio.moneda + ' ' + precioMinimo + ' - Ideal ' + db.negocio.moneda + ' ' + precioIdeal; }
    else if (margen < 12) { estado = 'MUY JUSTO'; color = 'yellow'; reco = 'Ganas muy poco. Ideal ' + db.negocio.moneda + ' ' + precioIdeal; }
    else if (margen <= 35) { estado = 'EQUILIBRADO'; color = 'green'; reco = 'Bien equilibrado. Ideal ' + db.negocio.moneda + ' ' + precioIdeal; }
    else { estado = 'ALTO'; color = 'darkgreen'; reco = 'Precio alto pero saludable. Ideal ' + db.negocio.moneda + ' ' + precioIdeal; }
    let ventasP = db.ventas.filter(v => v.producto === p.nombre);
    return { ...p, costoMP: parseFloat(costoMP.toFixed(2)), costoConMerma: parseFloat(costoConMerma.toFixed(2)), gastoPorUnidad: parseFloat(gastoPorUnidad.toFixed(2)), costoTotal: parseFloat(costoTotal.toFixed(2)), ganancia: parseFloat(ganancia.toFixed(2)), margen: parseFloat(margen.toFixed(1)), precioIdeal, precioMinimo, estado, color, reco, gananciaTotal: ventasP.reduce((s, v) => s + (Number(v.ganancia) || 0), 0), veces: ventasP.reduce((s, v) => s + (Number(v.cantidad) || 0), 0) };
  });

  let totalGananciaVentas = db.ventas.reduce((s, v) => s + (Number(v.ganancia) || 0), 0);
  let totalMerma = db.movimientos.filter(m => m.motivo === 'Merma / Dano' || m.motivo === 'Vencimiento').reduce((s, m) => s + (Number(m.cantidad) || 0) * (Number(m.costo) || 0), 0);
  let valorMP = db.materias.reduce((s, m) => s + (Number(m.stock) || 0) * (Number(m.costoProm) || 0), 0);
  let valorPT = db.productos.reduce((s, p) => s + (Number(p.stock) || 0) * (Number(p.costoUnit) || 0), 0);
  let gananciaNeta = totalGananciaVentas - totalMerma;

  let totalVentasBrutas = db.ventas.reduce((s, v) => s + (Number(v.total) || 0), 0);
  let totalIVA = totalVentasBrutas * (ivaPct / 100);
  let totalGastos = (db.gastos || []).reduce((s, g) => s + (Number(g.monto) || 0), 0);
  let gananciaReal = totalGananciaVentas - totalIVA - totalGastos - totalMerma;

  let totalActivos = (db.activos || []).reduce((s, a) => s + (Number(a.monto) || 0), 0) + valorMP + valorPT;
  let totalPasivos = (db.pasivos || []).reduce((s, p) => s + (Number(p.monto) || 0), 0);
  let patrimonio = totalActivos - totalPasivos;

  let recos = [];
  let perdiendo = analisis.filter(a => a.ganancia < 0);
  if (perdiendo.length > 0) recos.push({ tipo: 'alerta', texto: 'Perdiendo en: ' + perdiendo.map(a => a.nombre + ' (ideal ' + db.negocio.moneda + ' ' + a.precioIdeal + ')').join(', ') });
  if (totalMerma > 0) recos.push({ tipo: 'alerta', texto: 'Perdiste ' + db.negocio.moneda + ' ' + totalMerma.toFixed(2) + ' por merma / vencimiento.' });
  let bajos = db.materias.filter(m => Number(m.stock) <= Number(m.min));
  if (bajos.length > 0) recos.push({ tipo: 'alerta', texto: 'Stock bajo: ' + bajos.map(m => m.nombre + ' (' + m.stock + ' ' + m.unidad + ')').join(', ') });
  if (gananciaNeta >= 0) recos.push({ tipo: 'ok', texto: 'En total vas ganando ' + db.negocio.moneda + ' ' + gananciaNeta.toFixed(2) + ' (ventas - merma).' });
  else recos.push({ tipo: 'alerta', texto: 'En total estas en perdida de ' + db.negocio.moneda + ' ' + Math.abs(gananciaNeta).toFixed(2) + '.' });
  recos.push({ tipo: 'info', texto: 'IVA ' + ivaPct + '% = ' + db.negocio.moneda + ' ' + totalIVA.toFixed(2) + ' | Gastos extras ' + db.negocio.moneda + ' ' + totalGastos.toFixed(2) + ' | Ganancia Real ' + db.negocio.moneda + ' ' + gananciaReal.toFixed(2) + ' | Patrimonio ' + db.negocio.moneda + ' ' + patrimonio.toFixed(2) });

  return { analisis, totalGananciaVentas, totalMerma, gananciaNeta, valorMP, valorPT, valorTotal: valorMP + valorPT, recos, gastoPorUnidad, totalIVA, totalGastos, gananciaReal, totalActivos, totalPasivos, patrimonio, ivaPct };
}

// ---------- SERVIDOR ----------
const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');

  // 1. Servir archivos de /public - ESTO HACE QUE FUNCIONE index.html, css y js
  if (req.method === 'GET' && (req.url === '/' || req.url.startsWith('/css/') || req.url.startsWith('/js/'))) {
    let file = req.url === '/' ? '/index.html' : req.url;
    let filePath = path.join(__dirname, 'public', file);
    if (fs.existsSync(filePath)) {
      let ext = path.extname(filePath);
      let type = ext === '.css' ? 'text/css' : ext === '.js' ? 'application/javascript' : 'text/html; charset=utf-8';
      res.setHeader('Content-Type', type);
      res.end(fs.readFileSync(filePath));
      return;
    }
  }

  if (req.url === '/api/datos' && req.method === 'GET') {
    let a = analizar();
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ ...db, ...a, creador: 'Jamil Hernandez' }));
    return;
  }

  if (req.url === '/api/config' && req.method === 'GET') {
    let locales = {};
    try { locales.es = JSON.parse(fs.readFileSync(path.join(__dirname, 'locales', 'es.json'), 'utf8')); } catch (e) { locales.es = {}; }
    try { locales.en = JSON.parse(fs.readFileSync(path.join(__dirname, 'locales', 'en.json'), 'utf8')); } catch (e) { locales.en = {}; }
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ config: db.config, locales }));
    return;
  }

  if (req.method === 'POST') {
    let b = ''; req.on('data', c => b += c); req.on('end', () => {
      let d = {}; try { d = JSON.parse(b || '{}'); } catch (e) { d = {}; }
      let ok = true, error = '';
      try {
        if (req.url === '/api/negocio') {
          if (d.nombre) db.negocio.nombre = d.nombre;
          if (d.gastosMensuales !== undefined && d.gastosMensuales !== '') db.negocio.gastosMensuales = parseFloat(d.gastosMensuales);
          if (d.gananciaDeseada !== undefined && d.gananciaDeseada !== '') db.negocio.gananciaDeseada = parseFloat(d.gananciaDeseada);
          if (d.mermaPct !== undefined && d.mermaPct !== '') db.negocio.mermaPct = parseFloat(d.mermaPct);
        }
        if (req.url === '/api/config') {
          if (d.idioma) db.config.idioma = d.idioma;
          if (d.tema) db.config.tema = d.tema;
          if (d.ivaPct !== undefined && d.ivaPct !== '') db.config.ivaPct = parseFloat(d.ivaPct);
          if (d.moneda) db.negocio.moneda = d.moneda;
        }
        if (req.url === '/api/materia') {
          if (!d.nombre) { ok = false; error = 'Falta nombre'; }
          else { let m = { id: Date.now(), nombre: d.nombre, unidad: d.unidad || 'lb', proveedor: d.proveedor || '', stock: parseFloat(d.stock || 0), costoProm: parseFloat(d.costoProm || 0), min: parseFloat(d.min || 5), vence: d.vence || '' }; db.materias.push(m); kardex('ENTRADA', m.nombre, m.stock, m.costoProm, 'Inventario Inicial', ''); }
        }
        if (req.url === '/api/producto') {
          if (!d.nombre || !d.precio) { ok = false; error = 'Falta nombre y precio'; }
          else { db.productos.push({ id: Date.now(), nombre: d.nombre, precio: parseFloat(d.precio), stock: 0, costoUnit: 0, receta: Array.isArray(d.receta) ? d.receta : [] }); }
        }
        if (req.url === '/api/entrada') { let m = db.materias.find(x => x.nombre === d.nombre); if (m && d.cantidad) { let ns = m.stock + parseFloat(d.cantidad); let nc = ((m.stock * m.costoProm) + (parseFloat(d.cantidad) * parseFloat(d.costo || m.costoProm))) / ns; m.stock = ns; m.costoProm = parseFloat(nc.toFixed(2)); kardex('ENTRADA', m.nombre, parseFloat(d.cantidad), parseFloat(d.costo || m.costoProm), 'Compra Proveedor', ''); } }
        if (req.url === '/api/salida') { let m = db.materias.find(x => x.nombre === d.nombre); let p = db.productos.find(x => x.nombre === d.nombre); let it = m || p; if (it && d.cantidad) { it.stock -= parseFloat(d.cantidad); if (it.stock < 0) it.stock = 0; kardex('SALIDA', it.nombre, parseFloat(d.cantidad), it.costoProm || it.costoUnit || 0, d.motivo || 'Salida', ''); } }
        if (req.url === '/api/producir') {
          let prod = db.productos.find(x => x.id == d.id);
          if (!prod) { ok = false; error = 'Producto no encontrado'; }
          else { let falta = []; (prod.receta || []).forEach(r => { let mat = db.materias.find(m => m.nombre === r.materia); if (!mat || mat.stock < (Number(r.cant) || 0) * Number(d.cantidad)) falta.push(r.materia); }); if (falta.length > 0) { ok = false; error = 'Falta: ' + falta.join(', '); } else { let costoTotal = 0; (prod.receta || []).forEach(r => { let mat = db.materias.find(m => m.nombre === r.materia); let usado = (Number(r.cant) || 0) * Number(d.cantidad); mat.stock -= usado; costoTotal += usado * mat.costoProm; kardex('SALIDA', mat.nombre, usado, mat.costoProm, 'Produccion', 'Para ' + prod.nombre); }); prod.stock += parseInt(d.cantidad); prod.costoUnit = parseFloat((costoTotal / Number(d.cantidad)).toFixed(2)); kardex('ENTRADA', prod.nombre, parseInt(d.cantidad), prod.costoUnit, 'Produccion', ''); } }
        }
        if (req.url === '/api/vender') {
          let prod = db.productos.find(x => x.id == d.id);
          if (!prod) { ok = false; error = 'Producto no encontrado'; } else if (prod.stock < Number(d.cantidad)) { ok = false; error = 'Sin stock. Tienes ' + prod.stock; } else { prod.stock -= Number(d.cantidad); let a = analizar(); let ana = a.analisis.find(x => x.id == prod.id); let costoReal = ana ? ana.costoTotal : (prod.costoUnit || 0); let total = prod.precio * Number(d.cantidad); let ganancia = (prod.precio - costoReal) * Number(d.cantidad); let iva = total * ((Number(db.config.ivaPct) || 0) / 100); db.ventas.unshift({ id: Date.now(), producto: prod.nombre, cantidad: Number(d.cantidad), total, ganancia, iva, cliente: d.cliente || 'Cliente General', fecha: new Date().toLocaleString('es-NI', { timeZone: CONFIG.zona_horaria }) }); kardex('SALIDA', prod.nombre, parseInt(d.cantidad), costoReal, 'Venta', ''); }
        }
        if (req.url === '/api/cambiar-precio') { let prod = db.productos.find(x => x.id == d.id); if (prod) prod.precio = parseFloat(d.precio); }
        if (req.url === '/api/eliminar') { if (d.tipo === 'materia') db.materias = db.materias.filter(x => x.id != d.id); if (d.tipo === 'producto') db.productos = db.productos.filter(x => x.id != d.id); if (d.tipo === 'activo') db.activos = db.activos.filter(x => x.id != d.id); if (d.tipo === 'pasivo') db.pasivos = db.pasivos.filter(x => x.id != d.id); if (d.tipo === 'gasto') db.gastos = db.gastos.filter(x => x.id != d.id); }
        if (req.url === '/api/activo') { if (!d.nombre || d.monto === undefined) { ok = false; error = 'Falta nombre y monto'; } else db.activos.push({ id: Date.now(), nombre: d.nombre, tipo: d.tipo || 'Efectivo', monto: parseFloat(d.monto), fecha: new Date().toLocaleString('es-NI', { timeZone: CONFIG.zona_horaria }) }); }
        if (req.url === '/api/pasivo') { if (!d.nombre || d.monto === undefined) { ok = false; error = 'Falta nombre y monto'; } else db.pasivos.push({ id: Date.now(), nombre: d.nombre, tipo: d.tipo || 'Proveedor', monto: parseFloat(d.monto), fecha: new Date().toLocaleString('es-NI', { timeZone: CONFIG.zona_horaria }) }); }
        if (req.url === '/api/gasto') { if (!d.nombre || d.monto === undefined) { ok = false; error = 'Falta nombre y monto'; } else db.gastos.push({ id: Date.now(), nombre: d.nombre, tipo: d.tipo || 'Impuesto', monto: parseFloat(d.monto), fecha: new Date().toLocaleString('es-NI', { timeZone: CONFIG.zona_horaria }) }); }
      } catch (err) { ok = false; error = err.message; }
      guardar(); res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify({ ok, error }));
    });
    return;
  }

  res.statusCode = 404; res.end('No encontrado');
});

server.listen(PORT, () => { console.log('CONTROL PRO 2.0 POR JAMIL HERNANDEZ - ENCENDIDO EN PUERTO ' + PORT); console.log('http://localhost:' + PORT); });