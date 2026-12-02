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

  function prender() {
    document.documentElement.classList.add('navidad');
    nieve(document.querySelector('.hero'), COPOS_HERO);
    nieve(document.getElementById('appGate'), COPOS_ENTRADA);
    guirnalda(document.querySelector('.hero'), 'guirnalda-hero', 18);
    guirnalda(document.querySelector('.sidebar'), 'guirnalda-menu', 7);
    lineaDeTemporada();
  }

  function apagar() {
    document.documentElement.classList.remove('navidad');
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
