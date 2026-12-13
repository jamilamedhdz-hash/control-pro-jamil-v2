// ============================================
// CONTROL PRO 2.0 - APP.JS - POR JAMIL HERNANDEZ
// Traduce ABSOLUTAMENTE TODO: titulos, botones, placeholders, listas
// ============================================
let D = null;
let LOC = {};
let timer = null;
window.TR = {};
console.log('CONTROL PRO APP CARGADO ✅');

function applyTheme(name) {
  if (!name) name = 'azul_pro';
  document.documentElement.setAttribute('data-theme', name);
  localStorage.setItem('tema', name);
  let sel = document.getElementById('selTema');
  if (sel) sel.value = name;
}
async function cambiarTema(v) {
  applyTheme(v);
  try { await fetch('/api/config', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tema: v }) }); } catch (e) {}
  toast('Tema cambiado ✅');
}

// ---------- TRADUCCION TOTAL - CORREGIDO ----------
function applyLang() {
  let lang = D?.config?.idioma || 'es';
  let dict = LOC[lang] || {};
  window.TR = dict;
  document.querySelectorAll('[data-i18n]').forEach(el => {
    let k = el.getAttribute('data-i18n');
    if (dict[k]) el.textContent = dict[k];
  });
  document.querySelectorAll('[data-i18n-ph]').forEach(el => {
    let k = el.getAttribute('data-i18n-ph');
    if (dict[k]) el.placeholder = dict[k];
  });
  let sel = document.getElementById('selIdioma');
  if (sel) sel.value = lang;
}
async function cambiarIdioma(v) {
  try { await fetch('/api/config', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idioma: v }) }); } catch (e) {}
  await cargar();
  toast('Idioma cambiado ✅');
}

function show(v) {
  let todas = ['panel', 'materia', 'produccion', 'activos', 'pasivos', 'impuestos', 'kardex'];
  todas.forEach(x => {
    let vista = document.getElementById('v-' + x);
    let boton = document.getElementById('t-' + x);
    if (vista) vista.classList.toggle('hidden', x !== v);
    if (boton) boton.classList.toggle('active', x === v);
  });
}
function toast(m) {
  let t = document.getElementById('toast');
  if (!t) return;
  t.textContent = m; t.style.display = 'block';
  setTimeout(() => t.style.display = 'none', 2500);
}
async function loadConfig() {
  try { let r = await fetch('/api/config'); let j = await r.json(); LOC = j.locales || {}; } catch (e) {}
}
async function cargar() {
  try {
    await loadConfig();
    let r = await fetch('/api/datos');
    D = await r.json();
    if (!D) return;
    applyLang();
    applyTheme(D.config?.tema || localStorage.getItem('tema') || 'azul_pro');
    let T = window.TR;
    document.getElementById('negNombre').textContent = D.negocio.nombre;
    document.getElementById('liveHora').textContent = 'EN VIVO - ' + new Date().toLocaleTimeString('es-NI', { timeZone: 'America/Managua' });
    document.getElementById('ganNeta').textContent = D.negocio.moneda + ' ' + D.gananciaNeta.toFixed(2);
    document.getElementById('ganNeta').style.color = D.gananciaNeta < 0 ? '#b91c1c' : '#065f46';
    document.getElementById('ganNetaSub').textContent = D.gananciaNeta < 0 ? (T.en_perdida || 'Estás en pérdida') : (T.vas_ganando || 'Vas ganando');
    document.getElementById('ganVentas').textContent = D.negocio.moneda + ' ' + D.totalGananciaVentas.toFixed(2);
    document.getElementById('perdMerma').textContent = D.negocio.moneda + ' ' + D.totalMerma.toFixed(2);
    document.getElementById('valorTotal').textContent = D.negocio.moneda + ' ' + D.valorTotal.toFixed(2);
    document.getElementById('valorSub').textContent = 'MP ' + D.negocio.moneda + ' ' + D.valorMP.toFixed(2) + ' + PT ' + D.negocio.moneda + ' ' + D.valorPT.toFixed(2);
    document.getElementById('kpiActivos').textContent = D.negocio.moneda + ' ' + D.totalActivos.toFixed(2);
    document.getElementById('kpiPasivos').textContent = D.negocio.moneda + ' ' + D.totalPasivos.toFixed(2);
    document.getElementById('kpiPatrimonio').textContent = D.negocio.moneda + ' ' + D.patrimonio.toFixed(2);
    document.getElementById('kpiPatrimonio').style.color = D.patrimonio < 0 ? '#b91c1c' : '#065f46';
    document.getElementById('kpiGanReal').textContent = D.negocio.moneda + ' ' + D.gananciaReal.toFixed(2);
    document.getElementById('kpiIvaSub').textContent = 'IVA ' + D.ivaPct + '% = ' + D.negocio.moneda + ' ' + D.totalIVA.toFixed(2) + ' | Gastos ' + D.negocio.moneda + ' ' + D.totalGastos.toFixed(2);
    let cfgG = document.getElementById('cfgGastos'); if (cfgG) cfgG.value = D.negocio.gastosMensuales;
    let cfgGa = document.getElementById('cfgGanancia'); if (cfgGa) cfgGa.value = D.negocio.gananciaDeseada;
    let cfgM = document.getElementById('cfgMerma'); if (cfgM) cfgM.value = D.negocio.mermaPct;
    let cfgN = document.getElementById('cfgNombre'); if (cfgN) cfgN.value = D.negocio.nombre;
    let cfgI = document.getElementById('cfgIva'); if (cfgI) cfgI.value = D.ivaPct;
    let cfgMo = document.getElementById('cfgMoneda'); if (cfgMo) cfgMo.value = D.negocio.moneda;
    document.getElementById('recos').innerHTML = D.recos.map(rec => '<div class="reco ' + (rec.tipo === 'alerta' ? 'reco-red' : rec.tipo === 'ok' ? 'reco-green' : 'reco-info') + '">' + rec.texto + '</div>').join('');
    document.getElementById('listaAnalisis').innerHTML = D.analisis.map(p => {
      let cls = p.color === 'red' ? 'red' : p.color === 'yellow' ? 'yellow' : p.color === 'darkgreen' ? 'darkgreen' : 'green';
      return '<div class="row"><div><b>' + p.nombre + '</b> <span class="pill ' + cls + '">' + p.estado + '</span><br><span class="small">Costo MP ' + D.negocio.moneda + ' ' + p.costoMP + ' = Costo Total ' + D.negocio.moneda + ' ' + p.costoTotal + '<br>Precio Actual ' + D.negocio.moneda + ' ' + p.precio + ' | Ganas ' + D.negocio.moneda + ' ' + p.ganancia + ' (' + p.margen + '%) | Ideal ' + D.negocio.moneda + ' ' + p.precioIdeal + ' | Mínimo ' + D.negocio.moneda + ' ' + p.precioMinimo + '<br>' + p.reco + '</span></div><div style="text-align:right;min-width:190px"><input type="number" value="' + p.precio + '" id="precio-' + p.id + '" style="width:90px;display:inline-block"><button onclick="cambiarPrecio(' + p.id + ')" style="background:#111827;color:#fff;border:0;padding:9px 12px;border-radius:8px">' + (T.aplicar || 'Aplicar') + '</button><br><button onclick="usarIdeal(' + p.id + ',' + p.precioIdeal + ')" style="background:#ecfdf5;color:#065f46;border:1px solid #a7f3d0;padding:7px 10px;border-radius:8px;margin-top:6px;font-weight:700">' + (T.usar_ideal || 'Usar Ideal') + ' ' + D.negocio.moneda + ' ' + p.precioIdeal + '</button></div></div>';
    }).join('') || '<p class="small">' + (T.sin_productos || 'Sin productos.') + '</p>';
    document.getElementById('listaMP').innerHTML = D.materias.map(m => '<div class="row"><div><b>' + m.nombre + '</b><br><span class="small">Prov: ' + (m.proveedor || '-') + '</span></div><div style="text-align:right"><span class="pill ' + (m.stock <= m.min ? 'red' : 'green') + '">Stock ' + m.stock + ' ' + m.unidad + '</span><br><span class="small">Costo Prom ' + D.negocio.moneda + ' ' + m.costoProm + '</span></div></div>').join('');
    document.getElementById('entMP').innerHTML = D.materias.map(m => '<option>' + m.nombre + '</option>').join('');
    document.getElementById('salMP').innerHTML = D.materias.map(m => '<option>' + m.nombre + '</option>').join('') + D.productos.map(p => '<option>' + p.nombre + '</option>').join('');
    document.getElementById('listaPT').innerHTML = D.productos.map(p => '<div class="row"><div><b>' + p.nombre + '</b><br><span class="small">Receta: ' + (p.receta || []).map(r => r.materia + ': ' + r.cant).join(', ') + '</span></div><div style="text-align:right"><span class="pill green">Stock ' + p.stock + '</span><br><span class="small">Costo ' + D.negocio.moneda + ' ' + (p.costoUnit || 0) + ' | Precio ' + D.negocio.moneda + ' ' + p.precio + '</span></div></div>').join('');
    document.getElementById('prodSel').innerHTML = D.productos.map(p => '<option value="' + p.id + '">' + p.nombre + '</option>').join('');
    document.getElementById('venSel').innerHTML = D.productos.map(p => '<option value="' + p.id + '">' + p.nombre + ' - ' + D.negocio.moneda + ' ' + p.precio + ' (Stock ' + p.stock + ')</option>').join('');
    document.getElementById('listaVentas').innerHTML = D.ventas.slice(0, 8).map(v => '<div class="row"><span>' + v.producto + ' x' + v.cantidad + ' - ' + v.cliente + '</span><b>' + D.negocio.moneda + ' ' + v.total.toFixed(2) + ' | Ganancia ' + D.negocio.moneda + ' ' + v.ganancia.toFixed(2) + '</b></div>').join('') || '<p class="small">' + (T.sin_ventas || 'Sin ventas.') + '</p>';
    document.getElementById('listaActivos').innerHTML = (D.activos || []).map(a => '<div class="row"><div><b>' + a.nombre + '</b> - ' + a.tipo + '</div><b>' + D.negocio.moneda + ' ' + a.monto.toFixed(2) + '</b></div>').join('') || '<p class="small">' + (T.sin_activos || 'Sin activos.') + '</p>';
    document.getElementById('listaPasivos').innerHTML = (D.pasivos || []).map(a => '<div class="row"><div><b>' + a.nombre + '</b> - ' + a.tipo + '</div><b>' + D.negocio.moneda + ' ' + a.monto.toFixed(2) + '</b></div>').join('') || '<p class="small">' + (T.sin_pasivos || 'Sin pasivos.') + '</p>';
    document.getElementById('listaGastos').innerHTML = (D.gastos || []).map(a => '<div class="row"><div><b>' + a.nombre + '</b> - ' + a.tipo + '</div><b>' + D.negocio.moneda + ' ' + a.monto.toFixed(2) + '</b></div>').join('') || '<p class="small">' + (T.sin_gastos || 'Sin gastos.') + '</p>';
    renderK(); actualizarProd();
  } catch (e) { console.log('Error cargar', e); }
}
function actualizarProd() {
  if (!D) return;
  let sel = document.getElementById('prodSel'); if (!sel || !sel.value) return;
  let p = D.productos.find(x => x.id == sel.value);
  let cant = parseInt(document.getElementById('prodCant').value || 20);
  if (!p) return;
  document.getElementById('prodDetalle').innerHTML = (p.receta || []).map(r => { let m = D.materias.find(x => x.nombre === r.materia); let nec = r.cant * cant; let tiene = m ? m.stock : 0; return r.materia + ': Necesitas ' + nec + ' - Tienes ' + tiene + ' ' + (tiene >= nec ? '✅' : '❌'); }).join('<br>') || 'Sin receta';
}
function renderK() {
  if (!D) return;
  let q = (document.getElementById('filtroK').value || '').toLowerCase();
  let list = D.movimientos.filter(m => !q || m.nombre.toLowerCase().includes(q));
  document.getElementById('listaK').innerHTML = list.slice(0, 60).map(m => '<div class="row"><div><b>' + m.tipo + '</b> - ' + m.nombre + '<br><span class="small">' + m.fecha + ' - ' + m.motivo + '</span></div><b>' + (m.tipo === 'ENTRADA' ? '+' : '-') + m.cantidad + '</b></div>').join('');
}
async function post(u, b) { let r = await fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }); let j = await r.json(); if (!j.ok) toast('Error: ' + (j.error || '')); else toast('Guardado ✅'); await cargar(); return j; }
async function guardarConfig() { clearTimeout(timer); timer = setTimeout(async () => { await fetch('/api/negocio', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nombre: document.getElementById('cfgNombre').value, gastosMensuales: document.getElementById('cfgGastos').value, gananciaDeseada: document.getElementById('cfgGanancia').value, mermaPct: document.getElementById('cfgMerma').value }) }); await fetch('/api/config', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ivaPct: document.getElementById('cfgIva').value, moneda: document.getElementById('cfgMoneda').value }) }); await cargar(); }, 600); }
async function addMP() { if (!document.getElementById('mpNombre').value) { toast('Falta nombre'); return; } await post('/api/materia', { nombre: document.getElementById('mpNombre').value, unidad: document.getElementById('mpUnidad').value, proveedor: document.getElementById('mpProv').value, stock: document.getElementById('mpStock').value, costoProm: document.getElementById('mpCosto').value, min: document.getElementById('mpMin').value, vence: document.getElementById('mpVence').value }); }
async function entrada() { await post('/api/entrada', { nombre: document.getElementById('entMP').value, cantidad: document.getElementById('entCant').value, costo: document.getElementById('entCosto').value }); }
async function salida() { await post('/api/salida', { nombre: document.getElementById('salMP').value, cantidad: document.getElementById('salCant').value, motivo: document.getElementById('salMotivo').value }); }
async function addPT() { if (!document.getElementById('ptNombre').value) { toast('Falta nombre'); return; } let rec = (document.getElementById('ptReceta').value || '').split(',').filter(s => s.includes(':')).map(s => { let [materia, cant] = s.split(':'); return { materia: materia.trim(), cant: parseFloat(cant) } }); await post('/api/producto', { nombre: document.getElementById('ptNombre').value, precio: document.getElementById('ptPrecio').value, receta: rec }); }
async function producir() { let r = await fetch('/api/producir', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: parseInt(document.getElementById('prodSel').value), cantidad: parseInt(document.getElementById('prodCant').value) }) }); let j = await r.json(); if (!j.ok) toast(j.error); else toast('Producido ✅'); await cargar(); }
async function vender() { await post('/api/vender', { id: parseInt(document.getElementById('venSel').value), cantidad: parseInt(document.getElementById('venCant').value), cliente: document.getElementById('venCliente').value }); }
async function cambiarPrecio(id) { await post('/api/cambiar-precio', { id, precio: parseFloat(document.getElementById('precio-' + id).value) }); }
async function usarIdeal(id, p) { await post('/api/cambiar-precio', { id, precio: p }); }
async function addActivo() { await post('/api/activo', { nombre: document.getElementById('actNombre').value, tipo: document.getElementById('actTipo').value, monto: document.getElementById('actMonto').value }); }
async function addPasivo() { await post('/api/pasivo', { nombre: document.getElementById('pasNombre').value, tipo: document.getElementById('pasTipo').value, monto: document.getElementById('pasMonto').value }); }
async function addGasto() { await post('/api/gasto', { nombre: document.getElementById('gasNombre').value, tipo: document.getElementById('gasTipo').value, monto: document.getElementById('gasMonto').value }); }
window.show = show; window.cambiarTema = cambiarTema; window.cambiarIdioma = cambiarIdioma; window.guardarConfig = guardarConfig; window.addMP = addMP; window.entrada = entrada; window.salida = salida; window.addPT = addPT; window.producir = producir; window.vender = vender; window.cambiarPrecio = cambiarPrecio; window.usarIdeal = usarIdeal; window.addActivo = addActivo; window.addPasivo = addPasivo; window.addGasto = addGasto; window.renderK = renderK;
cargar(); setInterval(cargar, 5000);