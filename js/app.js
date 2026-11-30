const TELEFONO_WHATSAPP = '593969504030';
let productosGlobal = [];

const estado = {
  categoria: 'todos',
  busqueda: ''
};

const gridContainer = document.getElementById('catalogo-grid');
const filtrosContainer = document.getElementById('filtros-container');
const buscadorInput = document.getElementById('buscador-input');
const modal = document.getElementById('producto-modal');
const modalContenido = document.getElementById('modal-contenido');

const PLACEHOLDER = 'https://placehold.co/600x400/171717/f97316?text=JS+Tech';

async function cargarProductos() {
  try {
    const respuesta = await fetch('./js/productos.json');
    if (!respuesta.ok) throw new Error('Error al leer productos.json');
    productosGlobal = await respuesta.json();
    aplicarFiltros();
    inicializarOrbita(productosGlobal);
  } catch (error) {
    console.error(error);
    gridContainer.innerHTML = `<p class="col-span-full text-center text-red-400 py-8">Error cargando catálogo. Abre con Live Server.</p>`;
  }
}

function normalizarTexto(texto) {
  if (!texto) return '';
  return texto
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function distanciaLevenshtein(a, b) {
  const matriz = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 0; j <= b.length; j++) matriz[0][j] = j;

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const costo = a[i - 1] === b[j - 1] ? 0 : 1;
      matriz[i][j] = Math.min(
        matriz[i - 1][j] + 1,
        matriz[i][j - 1] + 1,
        matriz[i - 1][j - 1] + costo
      );
    }
  }
  return matriz[a.length][b.length];
}

function aplicarFiltros() {
  const terminoLimpio = normalizarTexto(estado.busqueda);

  const filtrados = productosGlobal.filter(prod => {
    const coincideCategoria = estado.categoria === 'todos' || prod.categoria === estado.categoria;
    if (!coincideCategoria) return false;
    if (!terminoLimpio) return true;

    const textoCompletoProducto = normalizarTexto([
      prod.titulo,
      prod.descripcion,
      prod.etiqueta,
      ...(prod.keywords || [])
    ].join(' '));

    if (textoCompletoProducto.includes(terminoLimpio)) return true;

    const palabrasBusqueda = terminoLimpio.split(/\s+/);
    const palabrasProducto = textoCompletoProducto.split(/\s+/);

    return palabrasBusqueda.every(palabraBuscada => {
      if (palabraBuscada.length < 4) {
        return textoCompletoProducto.includes(palabraBuscada);
      }
      const tolerancia = palabraBuscada.length >= 7 ? 2 : 1;
      return palabrasProducto.some(palabraProd =>
        palabraProd.includes(palabraBuscada) ||
        distanciaLevenshtein(palabraBuscada, palabraProd) <= tolerancia
      );
    });
  });

  renderizarProductos(filtrados);
}

function obtenerTextoPrecio(prod) {
  return (prod.categoria === 'desarrollo' || prod.categoria === 'datos')
    ? `Desde $${prod.precio.toFixed(2)}`
    : `$${prod.precio.toFixed(2)}`;
}

function urlPedido(prod, texto) {
  return `https://wa.me/${TELEFONO_WHATSAPP}?text=${encodeURIComponent(texto)}`;
}

function renderizarProductos(lista) {
  gridContainer.innerHTML = '';

  if (lista.length === 0) {
    gridContainer.innerHTML = `<p class="col-span-full text-center text-neutral-500 py-10">No se encontraron resultados para tu búsqueda.</p>`;
    return;
  }

  lista.forEach((prod, index) => {
    const textoPrecio = obtenerTextoPrecio(prod);
    const whatsapp = urlPedido(prod, `Hola JS, me interesa: *${prod.titulo}* (${textoPrecio}).`);

    const card = document.createElement('article');
    card.className = 'card-dinamica';
    card.style.animationDelay = `${Math.min(index, 8) * 0.06}s`;

    card.innerHTML = `
      <div class="cursor-pointer btn-detalle relative z-[1]" data-id="${prod.id}">
        <div class="card-img-wrap">
          <img src="${prod.imagen}" alt="${prod.titulo}"
              onerror="this.src='${PLACEHOLDER}'" loading="lazy" />
          <span class="absolute top-3 right-3 z-[1] text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-md bg-neutral-950/85 text-orange-400 border border-orange-500/30">
            ${prod.etiqueta || prod.categoria}
          </span>
        </div>
        <div class="p-5">
          <h2 class="font-display text-lg font-bold text-white mb-2 leading-snug">${prod.titulo}</h2>
          <p class="text-sm text-neutral-400 line-clamp-2 leading-relaxed">${prod.descripcion}</p>
          <span class="inline-block mt-3 text-xs font-semibold text-orange-400/90">Ver especificaciones →</span>
        </div>
      </div>

      <div class="relative z-[1] px-5 pb-5 pt-3 border-t border-neutral-800/60 flex items-center justify-between gap-3">
        <span class="text-xl font-extrabold text-orange-400">${textoPrecio}</span>
        <a href="${whatsapp}" target="_blank" rel="noopener noreferrer"
          class="cta-flame px-4 py-2 rounded-xl text-neutral-950 font-bold text-sm shrink-0">
          Pedir
        </a>
      </div>
    `;

    gridContainer.appendChild(card);
  });
}

function abrirModal(idProducto) {
  const prod = productosGlobal.find(p => p.id === idProducto);
  if (!prod) return;

  const textoPrecio = obtenerTextoPrecio(prod);
  const whatsapp = urlPedido(prod, `Hola JS, quiero solicitar: *${prod.titulo}* (${textoPrecio}).`);

  const listaDetalles = (prod.detalles || [prod.descripcion])
    .map(item => `<li class="flex items-start gap-2 text-sm text-neutral-300"><span class="text-orange-500 font-bold shrink-0">✓</span><span>${item}</span></li>`)
    .join('');

  modalContenido.innerHTML = `
    <div class="relative">
      <img src="${prod.imagen}" alt="${prod.titulo}"
        onerror="this.src='${PLACEHOLDER}'"
        class="w-full h-52 object-cover" />
      <div class="absolute inset-0 bg-gradient-to-t from-neutral-900 via-transparent to-transparent"></div>
      <button type="button" id="cerrar-modal" aria-label="Cerrar"
        class="absolute top-3 right-3 w-9 h-9 rounded-full bg-neutral-950/85 border border-neutral-700 text-white hover:bg-orange-500 hover:text-black hover:border-orange-500 font-bold transition">✕</button>
    </div>
    <div class="p-6">
      <span class="text-[11px] font-bold uppercase tracking-wider text-orange-400">${prod.etiqueta || prod.categoria}</span>
      <h3 class="font-display text-2xl font-extrabold text-white mt-1 mb-3 leading-tight">${prod.titulo}</h3>
      <p class="text-sm text-neutral-400 mb-5 leading-relaxed">${prod.descripcion}</p>

      <h4 class="text-[11px] font-bold uppercase tracking-wider text-neutral-500 mb-2">¿Qué incluye?</h4>
      <ul class="space-y-2.5 mb-6">${listaDetalles}</ul>

      <div class="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-neutral-800">
        <div>
          <span class="block text-xs text-neutral-500">Inversión</span>
          <span class="text-2xl font-black text-orange-400">${textoPrecio}</span>
        </div>
        <a href="${whatsapp}" target="_blank" rel="noopener noreferrer"
          class="cta-flame px-6 py-3 rounded-xl text-neutral-950 font-bold text-sm">
          Solicitar por WhatsApp
        </a>
      </div>
    </div>
  `;

  modal.showModal();
  document.getElementById('cerrar-modal').addEventListener('click', () => modal.close());
}

filtrosContainer.addEventListener('click', (e) => {
  const boton = e.target.closest('.filtro-btn');
  if (!boton) return;

  document.querySelectorAll('.filtro-btn').forEach(btn => btn.classList.remove('filtro-activo'));
  boton.classList.add('filtro-activo');

  estado.categoria = boton.dataset.categoria;
  aplicarFiltros();
});

buscadorInput.addEventListener('input', (e) => {
  estado.busqueda = e.target.value;
  aplicarFiltros();
});

gridContainer.addEventListener('click', (e) => {
  if (e.target.closest('a[href*="wa.me"]')) return;
  const tarjeta = e.target.closest('.btn-detalle');
  if (tarjeta) abrirModal(tarjeta.dataset.id);
});

modal.addEventListener('click', (e) => {
  if (e.target === modal) modal.close();
});

// === Órbita 3D ===
let anguloActual = 0;
let giroAutomatico = true;
let intervaloOrbita = null;
let orbitaLista = [];
let orbitaControlesListos = false;

function radioOrbita() {
  return window.innerWidth < 640 ? 175 : 265;
}

function pintarOrbita() {
  const carrusel = document.getElementById('orbita-carrusel');
  if (!carrusel || orbitaLista.length === 0) return;

  const total = orbitaLista.length;
  const pasoAngulo = 360 / total;
  const radio = radioOrbita();

  carrusel.innerHTML = '';

  orbitaLista.forEach((prod, index) => {
    const angulo = index * pasoAngulo;
    const item = document.createElement('div');
    item.className = 'orbita-item rounded-2xl bg-neutral-900/95 border border-neutral-700/80 overflow-hidden shadow-2xl cursor-pointer flex flex-col justify-between backdrop-blur-md';
    item.style.transform = `rotateY(${angulo}deg) translateZ(${radio}px)`;

    item.innerHTML = `
      <div class="h-36 sm:h-40 overflow-hidden relative">
        <img src="${prod.imagen}" alt="${prod.titulo}"
            onerror="this.src='https://placehold.co/400x300/171717/f97316?text=JS'"
            class="w-full h-full object-cover" loading="lazy" />
        <span class="absolute top-2 left-2 text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-black/75 text-orange-400">
          ${prod.etiqueta || prod.categoria}
        </span>
      </div>
      <div class="p-3 text-center">
        <h3 class="text-xs sm:text-sm font-bold text-white line-clamp-1">${prod.titulo}</h3>
        <span class="text-sm font-extrabold text-orange-400">${obtenerTextoPrecio(prod)}</span>
      </div>
    `;

    item.addEventListener('click', () => abrirModal(prod.id));
    carrusel.appendChild(item);
  });

  carrusel.style.transform = `rotateY(${anguloActual}deg)`;
}

function rotarOrbita(delta) {
  const carrusel = document.getElementById('orbita-carrusel');
  if (!carrusel) return;
  anguloActual += delta;
  carrusel.style.transform = `rotateY(${anguloActual}deg)`;
}

function inicializarOrbita(productos) {
  const destacados = productos.filter(p => p.destacado);
  orbitaLista = (destacados.length >= 3 ? destacados : productos).slice(0, 6);
  if (orbitaLista.length === 0) return;

  pintarOrbita();

  const paso = () => 360 / orbitaLista.length;

  if (!orbitaControlesListos) {
    orbitaControlesListos = true;

    document.getElementById('orbita-prev')?.addEventListener('click', () => rotarOrbita(paso()));
    document.getElementById('orbita-next')?.addEventListener('click', () => rotarOrbita(-paso()));

    const btnToggle = document.getElementById('orbita-toggle');
    btnToggle?.addEventListener('click', () => {
      giroAutomatico = !giroAutomatico;
      btnToggle.textContent = giroAutomatico ? 'Pausar giro' : 'Reanudar giro';
    });

    const escena = document.querySelector('.orbita-escena');
    let inicioX = 0;
    escena?.addEventListener('touchstart', (e) => { inicioX = e.touches[0].clientX; }, { passive: true });
    escena?.addEventListener('touchend', (e) => {
      const diff = e.changedTouches[0].clientX - inicioX;
      if (Math.abs(diff) > 30) rotarOrbita(diff > 0 ? paso() : -paso());
    });

    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(pintarOrbita, 200);
    });
  }

  clearInterval(intervaloOrbita);
  intervaloOrbita = setInterval(() => {
    if (giroAutomatico) rotarOrbita(-paso());
  }, 3200);
}

gridContainer.addEventListener('mousemove', (e) => {
  const card = e.target.closest('.card-dinamica');
  if (!card) return;
  const rect = card.getBoundingClientRect();
  card.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
  card.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
});

cargarProductos();
