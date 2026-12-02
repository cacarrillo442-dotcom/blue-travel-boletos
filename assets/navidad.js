// Tema de temporada: Navidad y año nuevo.
//
// Se prende solo del 1 de diciembre al 6 de enero (Reyes) y se apaga por su
// cuenta: no hay que acordarse de quitarlo. Quien lo quiera apagar antes
// tiene un interruptor al pie del menu; la eleccion vale para ese navegador.
//
// Es decoracion de la pantalla y nada mas: no toca los PDF, las imagenes ni
// los mensajes que salen al cliente. Con "reducir movimiento" la nieve queda
// quieta y las luces no titilan (eso lo resuelve el CSS).

(function () {
  const LLAVE = 'blue-navidad-apagada';
  const COPOS_HERO = 26;

  // Santa en su trineo con un reno, mirando a la derecha como el avion y
  // dibujado alrededor del mismo origen (0,0): asi usa la misma ruta y la
  // misma animacion que ya vuelan en Inicio y en la entrada. Todo es relleno
  // (las riendas, patas y cuernos son tiras finas) porque el avion se pinta
  // solo con fill.
  const TRINEO = [
    // patin con punta curva y soportes
    'M-39 10.2 L-6 10.2 Q-2 10.2 -2 7 Q-2 4.8 -4 4.8 L-4 6 Q-3.2 6 -3.2 7 Q-3.2 9 -6 9 L-39 9 Z',
    'M-33 6.5 h1.3 v3 h-1.3 Z M-12 6.5 h1.3 v3 h-1.3 Z',
    // trineo de respaldo alto y saco de regalos
    'M-38 7 L-38 -6 Q-38 -9 -35 -9 Q-33 -9 -33 -6 L-33 -2 L-14 -2 Q-8 -2 -6 2 L-5 4 Q-4.5 7 -8 7 Z',
    'M-37.5 -8.5 Q-39 -15 -34 -16 Q-29.5 -15 -31 -8.5 Z',
    // Santa: cuerpo, cabeza y gorro con pompon
    'M-30 -2 Q-30 -10 -24 -10 Q-18 -10 -18 -2 Z',
    'M-26.8 -12.5 a2.8 2.8 0 1 0 5.6 0 a2.8 2.8 0 1 0 -5.6 0 Z',
    'M-27.2 -13.2 Q-24 -19.5 -18 -16.2 L-17.4 -14.8 Q-20.5 -15.8 -21.6 -13.2 Z',
    'M-18.4 -14.6 a1.2 1.2 0 1 0 2.4 0 a1.2 1.2 0 1 0 -2.4 0 Z',
    // riendas
    'M-19 -5.6 L22 -2.2 L22 -1.2 L-19 -4.6 Z',
    // reno saltando: cuerpo, cuello, cabeza, oreja, cuernos, patas y cola
    'M13.5 -1 a7.5 3.2 0 1 0 15 0 a7.5 3.2 0 1 0 -15 0 Z',
    'M25.5 -3 L28.5 -8.5 L30.5 -7.5 L28 -1.5 Z',
    'M28 -9.5 Q30 -11 33 -9.5 L35 -8 Q35 -6.8 33.5 -7 L30.5 -7 Z',
    'M29 -10 L27.4 -11.8 L30 -10.7 Z',
    'M29.2 -10.2 L27.6 -16 L28.6 -16.2 L30.2 -10.4 Z',
    'M28.3 -13.2 L31 -15.6 L31.6 -14.9 L28.8 -12.4 Z M28 -14.6 L25.4 -16.4 L25.8 -17.1 L28.4 -15.4 Z',
    'M26 0.5 L31 3 L30.5 4 L25.4 1.8 Z M25 1 L29.5 5 L28.8 5.8 L24.2 2 Z',
    'M16 0.5 L10 3.5 L10.6 4.4 L16.6 1.8 Z M17 1.2 L12 5.6 L12.8 6.3 L17.8 2.3 Z',
    'M13.6 -2 L11.6 -3.6 L12.4 -4.3 L14.2 -2.8 Z',
  ].join(' ');
  const COPOS_ENTRADA = 40;

  function enTemporada(hoy) {
    const m = hoy.getMonth();
    const d = hoy.getDate();
    return m === 11 || (m === 0 && d <= 6);
  }

  function apagadaPorUsuario() {
    try { return localStorage.getItem(LLAVE) === '1'; } catch (e) { return false; }
  }

  // "Faltan 24 dias para Navidad": en una agencia es tambien el reloj de la
  // temporada alta.
  function mensaje(hoy) {
    const m = hoy.getMonth();
    const d = hoy.getDate();
    if (m === 0) return `¡Feliz ${hoy.getFullYear()}! Que sea un año de muchos viajes`;
    if (d === 24) return '¡Feliz Nochebuena!';
    if (d === 25) return '¡Feliz Navidad!';
    if (d >= 31) return '¡Feliz año nuevo!';
    if (d > 25) {
      const faltan = 32 - d;   // dias hasta el 1 de enero
      return faltan === 1 ? 'Mañana es año nuevo' : `Faltan ${faltan} días para el año nuevo`;
    }
    const faltan = 25 - d;
    return faltan === 1 ? 'Mañana es Navidad · temporada alta' : `Faltan ${faltan} días para Navidad · temporada alta`;
  }

  // ---------- Decoracion ----------

  function nieve(contenedor, cuantos) {
    if (!contenedor || contenedor.querySelector('.nieve')) return;
    const capa = document.createElement('div');
    capa.className = 'nieve';
    capa.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < cuantos; i += 1) {
      const c = document.createElement('span');
      // Al azar pero repartidos: cada copo cae a su ritmo, con su tamano y su
      // vaiven, para que no parezca una cortina.
      const tam = 2 + Math.random() * 4;
      c.style.left = `${(i + Math.random()) * (100 / cuantos)}%`;
      c.style.width = `${tam}px`;
      c.style.height = `${tam}px`;
      c.style.opacity = String(0.35 + Math.random() * 0.5);
      c.style.animationDuration = `${9 + Math.random() * 10}s, ${3 + Math.random() * 3}s`;
      c.style.animationDelay = `-${Math.random() * 18}s, -${Math.random() * 4}s`;
      // Sin movimiento, los copos quedan repartidos a lo alto y no apilados.
      c.style.setProperty('--y-quieto', `${Math.random() * 100}%`);
      capa.appendChild(c);
    }
    contenedor.insertBefore(capa, contenedor.firstChild);
  }

  // Una guirnalda de bombillos sobre un cable que cuelga un poco. Se arma con
  // circulos de colores sobre una curva; el titilar es CSS.
  function guirnalda(contenedor, clase, bombillos) {
    if (!contenedor || contenedor.querySelector(`.${clase}`)) return;
    const colores = ['#e94b4b', '#ffc300', '#3fbf7f', '#5ab4ff', '#ff8a3d'];
    const ancho = 1000;
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('class', `guirnalda ${clase}`);
    svg.setAttribute('viewBox', `0 0 ${ancho} 40`);
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('aria-hidden', 'true');
    const cable = document.createElementNS(svgNS, 'path');
    let d = 'M0 6';
    const tramo = ancho / bombillos;
    for (let i = 0; i < bombillos; i += 1) {
      d += ` Q ${tramo * i + tramo / 2} 22 ${tramo * (i + 1)} 6`;
    }
    cable.setAttribute('d', d);
    cable.setAttribute('class', 'guirnalda-cable');
    svg.appendChild(cable);
    for (let i = 0; i < bombillos; i += 1) {
      const b = document.createElementNS(svgNS, 'ellipse');
      b.setAttribute('cx', String(tramo * i + tramo / 2));
      b.setAttribute('cy', '20');
      b.setAttribute('rx', '5');
      b.setAttribute('ry', '7');
      b.setAttribute('fill', colores[i % colores.length]);
      b.setAttribute('class', 'bombillo');
      b.style.animationDelay = `${(i % 5) * 0.4}s`;
      svg.appendChild(b);
    }
    contenedor.insertBefore(svg, contenedor.firstChild);
  }

  function lineaDeTemporada() {
    const texto = document.querySelector('.hero-texto');
    if (!texto) return;
    let linea = texto.querySelector('.hero-navidad');
    if (!linea) {
      linea = document.createElement('p');
      linea.className = 'hero-navidad';
      const saludo = texto.querySelector('.hero-saludo');
      texto.insertBefore(linea, saludo ? saludo.nextSibling : null);
    }
    // " · temporada alta" va aparte: en el celular se esconde para que la
    // etiqueta quepa en una linea.
    const [principal, extra] = mensaje(new Date()).split(' · ');
    linea.textContent = principal;
    if (extra) {
      const span = document.createElement('span');
      span.className = 'hero-navidad-extra';
      span.textContent = ` · ${extra}`;
      linea.appendChild(span);
    }
  }

  // Los aviones de Inicio y de la entrada se vuelven trineos; se guarda su
  // dibujo para devolverlo al apagar.
  function trineos(prendido) {
    document.querySelectorAll('.hero-cielo .avion, .gate-cielo .avion').forEach((a) => {
      if (prendido) {
        if (!a.dataset.dOriginal) a.dataset.dOriginal = a.getAttribute('d');
        a.setAttribute('d', TRINEO);
        a.classList.add('trineo');
      } else if (a.dataset.dOriginal) {
        a.setAttribute('d', a.dataset.dOriginal);
        a.classList.remove('trineo');
      }
    });
  }

  function prender() {
    document.documentElement.classList.add('navidad');
    trineos(true);
    nieve(document.querySelector('.hero'), COPOS_HERO);
    nieve(document.getElementById('appGate'), COPOS_ENTRADA);
    guirnalda(document.querySelector('.hero'), 'guirnalda-hero', 18);
    guirnalda(document.querySelector('.sidebar'), 'guirnalda-menu', 7);
    lineaDeTemporada();
  }

  function apagar() {
    document.documentElement.classList.remove('navidad');
    trineos(false);
    document.querySelectorAll('.nieve, .guirnalda, .hero-navidad').forEach((n) => n.remove());
  }

  // ---------- Interruptor ----------

  function interruptor() {
    const pie = document.querySelector('.sidebar-pie');
    if (!pie || document.getElementById('navidadBtn')) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.id = 'navidadBtn';
    b.className = 'navidad-btn';
    const pintar = () => {
      const apagada = apagadaPorUsuario();
      b.textContent = apagada ? 'Prender adornos de Navidad' : 'Apagar adornos de Navidad';
      b.setAttribute('aria-pressed', String(!apagada));
    };
    b.addEventListener('click', () => {
      const apagada = !apagadaPorUsuario();
      try { localStorage.setItem(LLAVE, apagada ? '1' : '0'); } catch (e) { /* sin memoria: vale hasta recargar */ }
      if (apagada) apagar(); else prender();
      pintar();
    });
    pintar();
    pie.insertBefore(b, pie.firstChild);
  }

  function arrancar() {
    if (!enTemporada(new Date())) return;   // fuera de temporada no queda rastro
    interruptor();
    if (!apagadaPorUsuario()) prender();
    // Inicio repinta su saludo con los datos: la linea de temporada se
    // vuelve a poner por si el saludo la movio.
    const original = window.pintarInicio;
    if (typeof original === 'function') {
      window.pintarInicio = function () {
        original.apply(this, arguments);
        if (document.documentElement.classList.contains('navidad')) lineaDeTemporada();
      };
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar);
  else arrancar();

  window.Navidad = { mensaje, enTemporada };
})();
