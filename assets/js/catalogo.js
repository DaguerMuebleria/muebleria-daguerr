
    let productos = [];
    let productoActual = null;
    let indiceImagenActual = 0;

    // CARGAR PRODUCTOS DESDE SUPABASE
    async function inicializarProductos() {
      try {
        const { data, error } = await supabaseClient
          .from('productos')
          .select('*');

        if (error) {
          console.error('Error al cargar desde Supabase:', error);
          return;
        }

        productos = (data || []).filter(p => p.oculto !== true && p.oculto !== 'true');
        cargarCatalogo(productos);
      } catch (err) {
        console.error('Excepción al conectar con Supabase:', err);
      }
    }

    function obtenerBadgesHTML(estado) {
      if (estado === 'disponible') {
        return `<span class="badge-estado disponible">Disponible</span>`;
      } else if (estado === 'pedido') {
        return `
          <span class="badge-estado agotado">No disponible</span>
          <span class="badge-estado pedido">Por Pedido</span>
        `;
      } else {
        return `<span class="badge-estado agotado">No disponible</span>`;
      }
    }

    function cargarCatalogo(lista = productos) {
      const catalogo = document.getElementById('contenedor-productos');
      if (!catalogo) return;
      catalogo.innerHTML = '';

      if (!lista || lista.length === 0) {
        catalogo.innerHTML = `<div class="mensaje-vacio">Proximamente tendremos productos disponibles en esta categoria. ¡Contactanos por WhatsApp para mas informacion!</div>`;
        return;
      }

      lista.forEach((item, index) => {
        const tarjeta = document.createElement('div');
        tarjeta.className = 'tarjeta-mueble';
        tarjeta.style.animationDelay = `${index * 0.05}s`;
        tarjeta.onclick = () => abrirModal(item.id);

        const imgSrc = (item.imagenes && item.imagenes.length > 0) ? item.imagenes[0] : '';
        const totalFotos = (item.imagenes && item.imagenes.length > 1) ? item.imagenes.length : 0;

        // Generar etiqueta HTML para el indicador de fotos si hay más de 1
        const badgeFotosHTML = totalFotos > 1 ? `
          <div class="badge-fotos-contador" title="${totalFotos} imágenes disponibles">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>
            <span>${totalFotos}</span>
          </div>
        ` : '';

        tarjeta.innerHTML = `
          <div class="contenedor-imagen-tarjeta">
            ${badgeFotosHTML}
            <img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(item.titulo || 'Mueble')}" class="imagen-mueble" loading="lazy">
          </div>
          <div class="info-mueble">
            <div class="contenedor-badges">
              ${obtenerBadgesHTML(item.estado)}
            </div>
            <h3>${escapeHtml(item.titulo)}</h3>
            <p>${escapeHtml(item.descripcion)}</p>
            <a href="${urlWhatsApp(item.titulo || '')}" target="_blank" class="btn-whatsapp" onclick="event.stopPropagation()">Cotizar por WhatsApp</a>
          </div>
        `;
        catalogo.appendChild(tarjeta);
      });
    }

    const normalizar = (texto) => (texto || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

    function filtrarCategoria(cat, btn) {
      document.querySelectorAll('.btn-filtro').forEach(b => b.classList.remove('activo'));
      if (btn) btn.classList.add('activo');

      const submenuLB = document.getElementById('submenuLineaBlanca');
      
      if (cat === 'Linea Blanca') {
        submenuLB.classList.add('activo');
        const primerSubBtn = submenuLB.querySelector('.btn-subfiltro');
        if (primerSubBtn) {
          const nombreSub = primerSubBtn.innerText;
          filtrarSubcategoria(nombreSub, primerSubBtn);
        } else {
          const lb = productos.filter(p => normalizar(p.categoria) === 'linea blanca');
          cargarCatalogo(lb);
        }
      } else {
        submenuLB.classList.remove('activo');
        if (cat === 'Todos') {
          // Muestra todos los productos ocultando los que estén marcados como ocultos
          cargarCatalogo(productos);
        } else {
          // CORRECCIÓN: Compara utilizando la función normalizar en ambos extremos
          const filtrados = productos.filter(p => normalizar(p.categoria) === normalizar(cat));
          cargarCatalogo(filtrados); 
        }
      }
    }

    function filtrarSubcategoria(subcat, btn) {
      document.querySelectorAll('.btn-subfiltro').forEach(b => b.classList.remove('activo'));
      if (btn) btn.classList.add('activo');

      const lineaBlancaProductos = productos.filter(p => normalizar(p.categoria) === 'linea blanca');
      const filtrados = lineaBlancaProductos.filter(p => normalizar(p.subcategoria) === normalizar(subcat));
      cargarCatalogo(filtrados);
    }

    function abrirModal(id) {
      productoActual = productos.find(p => p.id == id);
      if (!productoActual) return;

      indiceImagenActual = 0;
      actualizarImagenModal();

      document.getElementById('modal-titulo').innerText = productoActual.titulo || '';
      document.getElementById('modal-descripcion').innerText = productoActual.descripcion || '';
      
      document.getElementById('modal-estado-contenedor').innerHTML = obtenerBadgesHTML(productoActual.estado);
      document.getElementById('modal-btn-wa').href = `${urlWhatsApp(productoActual.titulo)}`;

      document.getElementById('modal-producto').classList.add('activo');
    }

    function cerrarModal() {
      document.getElementById('modal-producto').classList.remove('activo');
    }

    function cambiarImagen(direccion) {
      if (!productoActual || !productoActual.imagenes || productoActual.imagenes.length <= 1) return;
      
      indiceImagenActual += direccion;
      if (indiceImagenActual < 0) {
        indiceImagenActual = productoActual.imagenes.length - 1;
      } else if (indiceImagenActual >= productoActual.imagenes.length) {
        indiceImagenActual = 0;
      }
      actualizarImagenModal();
    }

    function actualizarImagenModal() {
      if (productoActual && productoActual.imagenes && productoActual.imagenes.length > 0) {
        document.getElementById('modal-img').src = productoActual.imagenes[indiceImagenActual];
      }
    }

    function abrirImagenGrande() {
      if (!productoActual || !productoActual.imagenes) return;
      document.getElementById('img-ampliada').src = productoActual.imagenes[indiceImagenActual];
      document.getElementById('modal-img-grande').classList.add('activo');
    }

    function cerrarImagenGrande() {
      document.getElementById('modal-img-grande').classList.remove('activo');
    }

    // ALTERNAR MODO OSCURO / CLARO MEDIANTE SWITCH
    function alternarModoOscuro() {
      const body = document.body;
      body.classList.toggle('modo-oscuro');
      const esOscuro = body.classList.contains('modo-oscuro');
      
      localStorage.setItem('modoOscuro', esOscuro ? 'activado' : 'desactivado');
    }

    let ultimoScrollY = window.pageYOffset;

    window.addEventListener('scroll', () => {
      const burbuja = document.getElementById('burbujaFlotante');
      const seccionContacto = document.getElementById('seccion-contacto');
      
      if (!burbuja || !seccionContacto) return;

      const rectSeccion = seccionContacto.getBoundingClientRect();
      const scrollActual = window.pageYOffset;
      const estaEnZona = rectSeccion.top <= window.innerHeight && rectSeccion.bottom >= 0;

      if (estaEnZona) {
        burbuja.classList.remove('visible-completa', 'visible-redonda');
      } else {
        if (scrollActual <= 50) {
          burbuja.classList.remove('visible-redonda');
          burbuja.classList.add('visible-completa');
        } else if (scrollActual > ultimoScrollY && scrollActual > 50) {
          burbuja.classList.remove('visible-completa');
          burbuja.classList.add('visible-redonda');
        } else if (scrollActual < ultimoScrollY) {
          burbuja.classList.remove('visible-redonda');
          burbuja.classList.add('visible-completa');
        }
      }
      ultimoScrollY = scrollActual <= 0 ? 0 : scrollActual;
    });

    document.addEventListener('DOMContentLoaded', () => {
      // Cargar preferencia guardada de modo oscuro y sincronizar switch
      if (localStorage.getItem('modoOscuro') === 'activado') {
        document.body.classList.add('modo-oscuro');
        const switchElem = document.getElementById('switchModoOscuro');
        if (switchElem) switchElem.checked = true;
      }

      inicializarProductos();

      const contenedorFiltros = document.getElementById('contenedor-filtros');
      if (contenedorFiltros) {
        contenedorFiltros.addEventListener('wheel', (e) => {
          if (e.deltaY !== 0 && e.target.closest('.filtros')) {
            e.preventDefault();
            contenedorFiltros.scrollLeft += e.deltaY;
          }
        }, { passive: false });
      }
    });

    document.addEventListener('DOMContentLoaded', () => {
      const btnArriba = document.getElementById('btnVolverArriba');
      if (btnArriba) {
        window.addEventListener('scroll', () => {
          if (window.pageYOffset > 500) {
            btnArriba.classList.add('visible');
          } else {
            btnArriba.classList.remove('visible');
          }
        }, { passive: true });
      }

      const elementosRevelado = document.querySelectorAll('.info-tarjeta, .nosotros-contenedor');
      if ('IntersectionObserver' in window && elementosRevelado.length) {
        const observadorRevelado = new IntersectionObserver((entradas) => {
          entradas.forEach((entrada) => {
            if (entrada.isIntersecting) {
              entrada.target.classList.add('visible');
              observadorRevelado.unobserve(entrada.target);
            }
          });
        }, { threshold: 0.15 });

        elementosRevelado.forEach((el) => observadorRevelado.observe(el));
      } else {
        elementosRevelado.forEach((el) => el.classList.add('visible'));
      }
    });
