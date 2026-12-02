const SIN_FOTO = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='300' height='200'><rect width='100%' height='100%' fill='%23f3ece3'/><text x='50%' y='50%' fill='%2396887d' font-family='sans-serif' font-size='16' text-anchor='middle'>Sin foto</text></svg>";
let productosGlobales = [];
let categoriaActual = 'Todas';
let imagenesActuales = [];

function redondearArriba(valor) { return Math.ceil(valor); }

// Convierte a WebP y reduce a 1600 px de ancho máximo (si falla, sube el original)
async function convertirAWebp(file, anchoMax = 1600, calidad = 0.82) {
try {
  if (!file.type.startsWith('image/') || file.type === 'image/webp') return file;
  const bmp = await createImageBitmap(file);
  const escala = Math.min(1, anchoMax / bmp.width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bmp.width * escala);
  canvas.height = Math.round(bmp.height * escala);
  canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise(r => canvas.toBlob(r, 'image/webp', calidad));
  return blob && blob.type === 'image/webp' ? new File([blob], 'foto.webp', { type: 'image/webp' }) : file;
} catch (e) { console.warn('No se pudo convertir a WebP:', e); return file; }
}
window.addEventListener('DOMContentLoaded', async () => {
    const { data: { session } } = await supabaseClient.auth.getSession();
    if (session) {
        document.getElementById('loginScreen').style.display = 'none';
        cargarArticulos();
    }
    configurarDragAndDrop();
});

function toggleMenuMobil() {
    const sidebar = document.getElementById('appSidebar');
    const overlay = document.getElementById('sidebarOverlay');
    sidebar.classList.toggle('open');
    overlay.classList.toggle('open');
}

async function intentarLogin() {
    const usuarioIngresado = document.getElementById('userLogin').value.trim();
    const passIngresada = document.getElementById('passLogin').value.trim();
    if (!usuarioIngresado || !passIngresada) { document.getElementById('errorLogin').style.display = 'block'; return; }
    const emailFicticio = `${usuarioIngresado}@muebleriadaguerr.local`;
    const { data, error } = await supabaseClient.auth.signInWithPassword({ email: emailFicticio, password: passIngresada });
    if (error) { document.getElementById('errorLogin').style.display = 'block'; return; }
    document.getElementById('errorLogin').style.display = 'none';
    document.getElementById('loginScreen').style.display = 'none';
    cargarArticulos();
}

async function cerrarSesion() {
    await supabaseClient.auth.signOut();
    location.reload();
}

async function cargarArticulos() {
    const { data, error } = await supabaseClient.from('productos').select('*').order('id', { ascending: false });
    if (error) { console.error(error); return; }
    productosGlobales = data || [];
    actualizarEstadisticas();
    mostrarProductosFiltrados();
}

function actualizarEstadisticas() {
    const total = productosGlobales.length;
    const disponibles = productosGlobales.filter(p => (p.estado || 'disponible') === 'disponible').length;
    const pedido = productosGlobales.filter(p => p.estado === 'pedido').length;
    const agotado = productosGlobales.filter(p => p.estado === 'agotado').length;
    document.getElementById('statTotal').textContent = total;
    document.getElementById('statDisponible').textContent = disponibles;
    document.getElementById('statPedido').textContent = pedido;
    document.getElementById('statAgotado').textContent = agotado;
}

function filtrarCategoria(cat, elementoBtn) {
    categoriaActual = cat;
    document.querySelectorAll('.sidebar-btn-cat').forEach(btn => btn.classList.remove('active'));
    elementoBtn.classList.add('active');
    mostrarProductosFiltrados();
    if (window.innerWidth <= 768) toggleMenuMobil();
}

function filtrarPorBusqueda() {
    const textoBusqueda = document.getElementById('inputBuscador').value.toLowerCase().trim();
    let filtrados = productosGlobales.filter(p => categoriaActual === 'Todas' || p.categoria === categoriaActual);
    if (textoBusqueda !== '') {
        filtrados = filtrados.filter(p => (p.titulo && p.titulo.toLowerCase().includes(textoBusqueda)) || (p.id && p.id.toString().includes(textoBusqueda)));
    }
    renderizarLista(filtrados, document.getElementById('listaProductos'));
}

function mostrarProductosFiltrados() {
    const contenedor = document.getElementById('listaProductos');
    let filtrados = productosGlobales.filter(p => categoriaActual === 'Todas' || p.categoria === categoriaActual);
    renderizarLista(filtrados, contenedor);
}

function renderizarLista(lista, contenedor) {
    const contadorEl = document.getElementById('contadorResultados');
    if (contadorEl) contadorEl.textContent = `${lista.length} artículo${lista.length === 1 ? '' : 's'}`;

    if (lista.length === 0) { contenedor.innerHTML = '<div class="mensaje-vacio">No se encontraron artículos.</div>'; return; }
    let html = '';
    lista.forEach(prod => {
        let primeraImg = (prod.imagenes && prod.imagenes.length > 0) ? prod.imagenes[0] : SIN_FOTO;
        html += `
            <div class="product-card">
                <div class="product-card-img-wrap">
                    <span class="card-id-badge">#${prod.id}</span>
                    <span class="badge ${prod.estado || 'disponible'}">${prod.estado || 'disponible'}</span>
                    <img src="${escapeHtml(primeraImg)}" class="product-card-img" loading="lazy">
                </div>
                <div class="product-card-body">
                    <h3>${escapeHtml(prod.titulo)}</h3>
                    <span class="card-categoria">${escapeHtml(prod.categoria)}${prod.subcategoria ? ' · ' + escapeHtml(prod.subcategoria) : ''}</span>
                    <div class="card-precios">
                        <div><span>Contado</span><b>$${prod.precio_contado || 0}</b></div>
                        <div><span>Eng 2m</span><b>$${prod.enganche_2 || 0}</b></div>
                        <div><span>2m</span><b>$${prod.pago_mes_2 || 0}</b></div>
                        <div><span>Eng 3m</span><b>$${prod.enganche_3 || 0}</b></div>
                        <div><span>3m</span><b>$${prod.pago_mes_3 || 0}</b></div>
                        <div><span>Eng 6m</span><b>$${prod.enganche_6 || 0}</b></div>
                        <div><span>6m</span><b>$${prod.pago_mes_6 || 0}</b></div>
                        <div><span>12m</span><b>$${prod.pago_tarjeta_12 || 0}</b></div>
                    </div>
                    <div class="card-actions">
                        <button class="btn-action btn-edit" onclick="abrirModalEditar(${prod.id})">✏️ Editar</button>
                        <button class="btn-action btn-delete" onclick="eliminarProducto(${prod.id})">🗑️ Eliminar</button>
                    </div>
                </div>
            </div>
        `;
    });
    contenedor.innerHTML = html;
}

// ===== FUNCIÓN PARA CALCULAR PRECIOS AUTOMÁTICAMENTE (CORREGIDA) =====
function calcularPrecios() {
    const precioLista = parseFloat(document.getElementById('inputPrecioLista').value);
    if (!precioLista || precioLista <= 0) {
        alert('Ingresa un precio de lista válido.');
        return;
    }

    const selector = document.getElementById('selectorMeses').value;
    const grupo2 = document.getElementById('grupo2Meses');
    const grupo3 = document.getElementById('grupo3Meses');
    const grupo6 = document.getElementById('grupo6Meses');

    // Precio de contado = lista - 20% (SIN DECIMALES, redondeo normal)
    const precioContado = Math.round(precioLista * 0.8);
    document.getElementById('inputPrecioContado').value = precioContado;

    // 1. SIEMPRE calcular 12 meses (tarjeta) - se mantiene visible siempre
    const pago12 = redondearArriba(precioLista / 12);
    document.getElementById('inputTarjeta12').value = pago12;

    // 2. Ocultar todos los grupos primero
    grupo2.style.display = 'none';
    grupo3.style.display = 'none';
    grupo6.style.display = 'none';

    // 3. Mostrar y calcular según selección
    if (selector === '2') {
        grupo2.style.display = 'block';
        const enganche2 = redondearArriba(precioLista / 3);
        document.getElementById('inputEnganche2').value = enganche2;
        document.getElementById('inputPago2').value = enganche2;
    } else if (selector === '3') {
        grupo3.style.display = 'block';
        const enganche3 = redondearArriba(precioLista / 4);
        document.getElementById('inputEnganche3').value = enganche3;
        document.getElementById('inputPago3').value = enganche3;
    } else if (selector === '3y6') {
        grupo3.style.display = 'block';
        grupo6.style.display = 'block';

        const enganche3 = redondearArriba(precioLista / 4);
        document.getElementById('inputEnganche3').value = enganche3;
        document.getElementById('inputPago3').value = enganche3;

        const enganche6 = redondearArriba(enganche3 * 1.25);
        const precioConRecargo = precioLista * 1.25;
        const pago6 = redondearArriba((precioConRecargo - enganche6) / 6);

        document.getElementById('inputEnganche6').value = enganche6;
        document.getElementById('inputPago6').value = pago6;
    } else if (selector === '2y3y6') {
        grupo2.style.display = 'block';
        grupo3.style.display = 'block';
        grupo6.style.display = 'block';

        const enganche2 = redondearArriba(precioLista / 3);
        document.getElementById('inputEnganche2').value = enganche2;
        document.getElementById('inputPago2').value = enganche2;

        const enganche3 = redondearArriba(precioLista / 4);
        document.getElementById('inputEnganche3').value = enganche3;
        document.getElementById('inputPago3').value = enganche3;

        const enganche6 = redondearArriba(enganche3 * 1.25);
        const precioConRecargo = precioLista * 1.25;
        const pago6 = redondearArriba((precioConRecargo - enganche6) / 6);

        document.getElementById('inputEnganche6').value = enganche6;
        document.getElementById('inputPago6').value = pago6;
    }
}

function abrirModalNuevo() {
    document.getElementById('modalTitulo').textContent = 'Agregar Nuevo Artículo';
    document.getElementById('productoIdOriginal').value = '';
    document.getElementById('inputCustomId').value = '';
    document.getElementById('inputTitulo').value = '';
    document.getElementById('inputCategoria').value = 'Cocinas';
    document.getElementById('inputSubcategoria').value = '';
    document.getElementById('inputEstado').value = 'disponible';
    document.getElementById('inputDescripcion').value = '';
    document.getElementById('inputPrecioLista').value = '';
    document.getElementById('inputPrecioContado').value = '';
    document.getElementById('inputEnganche2').value = '';
    document.getElementById('inputPago2').value = '';
    document.getElementById('inputEnganche3').value = '';
    document.getElementById('inputPago3').value = '';
    document.getElementById('inputEnganche6').value = '';
    document.getElementById('inputPago6').value = '';
    document.getElementById('inputTarjeta12').value = '';
    document.getElementById('grupo2Meses').style.display = 'block';
    document.getElementById('grupo3Meses').style.display = 'block';
    document.getElementById('grupo6Meses').style.display = 'block';
    document.getElementById('grupo12Meses').style.display = 'block';
    imagenesActuales = [];
    renderizarPreviews();
    verificarLineaBlancaModal();
    document.getElementById('modalProducto').style.display = 'flex';
}

function abrirModalEditar(id) {
    const prod = productosGlobales.find(p => p.id === id);
    if (!prod) return;
    document.getElementById('modalTitulo').textContent = 'Editar Artículo';
    document.getElementById('inputCustomId').value = prod.id;
    document.getElementById('productoIdOriginal').value = prod.id;
    document.getElementById('inputTitulo').value = prod.titulo || '';
    document.getElementById('inputCategoria').value = prod.categoria || 'Cocinas';
    document.getElementById('inputSubcategoria').value = prod.subcategoria || '';
    document.getElementById('inputEstado').value = prod.estado || 'disponible';
    document.getElementById('inputDescripcion').value = prod.descripcion || '';
    document.getElementById('inputPrecioContado').value = prod.precio_contado || '';
    document.getElementById('inputEnganche2').value = prod.enganche_2 || '';
    document.getElementById('inputPago2').value = prod.pago_mes_2 || '';
    document.getElementById('inputEnganche3').value = prod.enganche_3 || '';
    document.getElementById('inputPago3').value = prod.pago_mes_3 || '';
    document.getElementById('inputEnganche6').value = prod.enganche_6 || '';
    document.getElementById('inputPago6').value = prod.pago_mes_6 || '';
    document.getElementById('inputTarjeta12').value = prod.pago_tarjeta_12 || '';
    document.getElementById('inputPrecioLista').value = '';
    document.getElementById('grupo2Meses').style.display = 'block';
    document.getElementById('grupo3Meses').style.display = 'block';
    document.getElementById('grupo6Meses').style.display = 'block';
    document.getElementById('grupo12Meses').style.display = 'block';
    verificarLineaBlancaModal();
    imagenesActuales = prod.imagenes ? [...prod.imagenes] : [];
    renderizarPreviews();
    document.getElementById('modalProducto').style.display = 'flex';
}

function cerrarModal() { document.getElementById('modalProducto').style.display = 'none'; }

function agregarUrlManual() {
    const input = document.getElementById('inputUrlManual');
    if(!input.value) return;
    imagenesActuales.push(input.value);
    input.value = '';
    renderizarPreviews();
}

async function eliminarImagenLocal(index) {
    const urlAEliminar = imagenesActuales[index];
    if (urlAEliminar && urlAEliminar.includes('supabase')) {
        try {
            const nombreArchivo = urlAEliminar.split('/').pop();
            const { error } = await supabaseClient.storage
                .from(APP_CONFIG.BUCKET)
                .remove([nombreArchivo]);
            if (error) console.error('Error al borrar del storage:', error);
        } catch (e) {
            console.error('No se pudo eliminar del servidor:', e);
        }
    }
    imagenesActuales.splice(index, 1);
    renderizarPreviews();
}

function moverImagen(index, direccion) {
    const nuevoIndex = index + direccion;
    if (nuevoIndex < 0 || nuevoIndex >= imagenesActuales.length) return;
    const temp = imagenesActuales[index];
    imagenesActuales[index] = imagenesActuales[nuevoIndex];
    imagenesActuales[nuevoIndex] = temp;
    renderizarPreviews();
}

function renderizarPreviews() {
    const container = document.getElementById('previewContainer');
    container.innerHTML = imagenesActuales.map((url, index) => `
        <div class="preview-item">
            <div class="preview-left">
                <div class="preview-thumb"><img src="${escapeHtml(url)}" loading="lazy"></div>
                <div class="preview-url-text">${index+1}. ${escapeHtml(url)}</div>
            </div>
            <div class="preview-actions">
                <button type="button" class="btn-img-action" onclick="moverImagen(${index}, -1)" ${index === 0 ? 'disabled' : ''}>▲</button>
                <button type="button" class="btn-img-action" onclick="moverImagen(${index}, 1)" ${index === imagenesActuales.length - 1 ? 'disabled' : ''}>▼</button>
                <button type="button" class="btn-img-action btn-img-delete" onclick="eliminarImagenLocal(${index})">✕</button>
            </div>
        </div>
    `).join('');
}

function verificarLineaBlancaModal() {
    document.getElementById('grupoSubModal').classList.toggle('oculto', document.getElementById('inputCategoria').value !== 'Linea Blanca');
}

function configurarDragAndDrop() {
    const dropZone = document.querySelector('.dropzone-box');
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(name => dropZone.addEventListener(name, (e) => e.preventDefault()));
    dropZone.addEventListener('drop', (e) => subirArchivosASupabase(e.dataTransfer.files));
}

async function subirArchivosASupabase(files) {
    if (files.length === 0) return;
    const msg = document.getElementById('msgLoader');
    msg.textContent = 'Subiendo...';
    let fallos = 0;
    for (let i = 0; i < files.length; i++) {
        const file = await convertirAWebp(files[i]);
        const ext = file.type === 'image/webp' ? 'webp' : (file.name.split('.').pop() || 'jpg');
        const ruta = `${Date.now()}_${i}.${ext}`;
        const { error } = await supabaseClient.storage.from(APP_CONFIG.BUCKET).upload(ruta, file, { contentType: file.type });
        if (error) { console.error(error); fallos++; continue; }
        const { data } = supabaseClient.storage.from(APP_CONFIG.BUCKET).getPublicUrl(ruta);
        imagenesActuales.push(data.publicUrl);
    }
    renderizarPreviews();
    msg.textContent = fallos ? `Subido con ${fallos} error(es). Revisa tu sesión o permisos.` : 'Subido.';
}

async function guardarProducto() {
    const idOriginal = document.getElementById('productoIdOriginal').value;
    const datos = {
        titulo: document.getElementById('inputTitulo').value.trim(),
        categoria: document.getElementById('inputCategoria').value,
        subcategoria: document.getElementById('inputSubcategoria').value || null,
        estado: document.getElementById('inputEstado').value,
        descripcion: document.getElementById('inputDescripcion').value.trim(),
        imagenes: imagenesActuales,
        precio_contado: parseInt(document.getElementById('inputPrecioContado').value) || 0,
        enganche_2: parseInt(document.getElementById('inputEnganche2').value) || 0,
        pago_mes_2: parseInt(document.getElementById('inputPago2').value) || 0,
        enganche_3: parseInt(document.getElementById('inputEnganche3').value) || 0,
        pago_mes_3: parseInt(document.getElementById('inputPago3').value) || 0,
        enganche_6: parseInt(document.getElementById('inputEnganche6').value) || 0,
        pago_mes_6: parseInt(document.getElementById('inputPago6').value) || 0,
        pago_tarjeta_12: parseInt(document.getElementById('inputTarjeta12').value) || 0
    };
    if (document.getElementById('inputCustomId').value) datos.id = parseInt(document.getElementById('inputCustomId').value);

    if (!datos.titulo) { alert('Escribe el título del artículo.'); return; }
    const { error } = idOriginal
        ? await supabaseClient.from('productos').update(datos).eq('id', idOriginal)
        : await supabaseClient.from('productos').insert([datos]);
    if (error) { console.error(error); alert('No se pudo guardar: ' + error.message); return; }

    cerrarModal();
    cargarArticulos();
}

async function eliminarProducto(id) {
    if (!confirm('¿Eliminar producto y todas sus imágenes asociadas?')) return;

    try {
        const { data: producto, error: fetchError } = await supabaseClient
            .from('productos')
            .select('imagenes')
            .eq('id', id)
            .single();

        if (fetchError) throw fetchError;

        if (producto && producto.imagenes && producto.imagenes.length > 0) {
            const rutasAborrar = producto.imagenes.map(url => url.split('/').pop());
            await supabaseClient.storage.from(APP_CONFIG.BUCKET).remove(rutasAborrar);
        }

        await supabaseClient.from('productos').delete().eq('id', id);
        alert('Producto e imágenes eliminados correctamente.');
        cargarArticulos();
    } catch (error) {
        console.error('Error al eliminar:', error);
        alert('Hubo un error al intentar eliminar el producto.');
    }
}
