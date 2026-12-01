// ---------- Select population ----------

function populateAirportSelect(select) {
  select.innerHTML = '';
  const blank = document.createElement('option');
  blank.value = '';
  blank.textContent = '-- Selecciona --';
  select.appendChild(blank);
  AIRPORTS.forEach(a => {
    const opt = document.createElement('option');
    opt.value = a.code;
    opt.textContent = airportLabel(a);
    select.appendChild(opt);
  });
}

function populateAirlineSelect(select) {
  // Las aerolineas de una escala son un caso aparte: vacio no es "falta
  // elegir" sino "sigue con la misma del tramo", que es lo normal. Y no llevan
  // "Otra (especificar)" porque no tienen campo de texto al lado: si la
  // aerolinea no esta, se agrega arriba en el catalogo y aparece aqui sola
  // -refreshAllSelects vuelve a llenar todos los `.airline-select`-.
  const deEscala = select.classList.contains('aerolinea-escala');

  select.innerHTML = '';
  const blank = document.createElement('option');
  blank.value = '';
  blank.textContent = deEscala ? '-- La misma --' : '-- Selecciona --';
  select.appendChild(blank);
  AIRLINES.forEach(name => {
    const opt = document.createElement('option');
    opt.value = name;
    opt.textContent = name;
    select.appendChild(opt);
  });
  if (deEscala) return;
  const other = document.createElement('option');
  other.value = 'OTRA';
  other.textContent = 'Otra (especificar)';
  select.appendChild(other);
}

// ---------- Custom catalog (persisted in this browser) ----------

const LS_AIRLINES = 'bt_custom_airlines';
const LS_AIRPORTS = 'bt_custom_airports';

function loadCustomCatalog() {
  try {
    JSON.parse(localStorage.getItem(LS_AIRLINES) || '[]').forEach(name => {
      if (!AIRLINES.includes(name)) AIRLINES.push(name);
    });
  } catch (e) { /* ignore corrupted storage */ }
  try {
    JSON.parse(localStorage.getItem(LS_AIRPORTS) || '[]').forEach(a => {
      if (!AIRPORTS.some(x => x.code === a.code)) AIRPORTS.push(a);
    });
  } catch (e) { /* ignore corrupted storage */ }
}

function saveCustomAirline(name) {
  const list = JSON.parse(localStorage.getItem(LS_AIRLINES) || '[]');
  list.push(name);
  localStorage.setItem(LS_AIRLINES, JSON.stringify(list));
}

function saveCustomAirport(airport) {
  const list = JSON.parse(localStorage.getItem(LS_AIRPORTS) || '[]');
  list.push(airport);
  localStorage.setItem(LS_AIRPORTS, JSON.stringify(list));
}

function refreshAllSelects() {
  document.querySelectorAll('.airline-select').forEach(sel => {
    const prev = sel.value;
    populateAirlineSelect(sel);
    if ([...sel.options].some(o => o.value === prev)) sel.value = prev;
  });
  document.querySelectorAll('.airport-select').forEach(sel => {
    const prev = sel.value;
    populateAirportSelect(sel);
    if ([...sel.options].some(o => o.value === prev)) sel.value = prev;
  });
}

loadCustomCatalog();

window.AIRLINES = AIRLINES;
window.AIRPORTS = AIRPORTS;
window.refreshAllSelects = refreshAllSelects;

document.getElementById('addAirlineBtn').addEventListener('click', () => {
  const input = document.getElementById('newAirlineName');
  const name = input.value.trim().toUpperCase();
  if (!name || AIRLINES.includes(name)) { input.value = ''; return; }
  AIRLINES.push(name);
  saveCustomAirline(name);
  refreshAllSelects();
  if (window.saveAirlineToCloud) window.saveAirlineToCloud(name);
  input.value = '';
});

document.getElementById('addAirportBtn').addEventListener('click', () => {
  const codeInput = document.getElementById('newAirportCode');
  const cityInput = document.getElementById('newAirportCity');
  const countryInput = document.getElementById('newAirportCountry');
  const nameInput = document.getElementById('newAirportName');
  const code = codeInput.value.trim().toUpperCase();
  const city = cityInput.value.trim();
  const country = countryInput.value.trim();
  const name = nameInput.value.trim();

  if (!code || !city || !country || !name) {
    alert('Completa código IATA, ciudad, país y nombre del aeropuerto.');
    return;
  }
  if (AIRPORTS.some(a => a.code === code)) {
    alert('Ese código IATA ya existe en el catálogo.');
    return;
  }

  const airport = { code, city, country, name };
  AIRPORTS.push(airport);
  saveCustomAirport(airport);
  refreshAllSelects();
  if (window.saveAirportToCloud) window.saveAirportToCloud(airport);
  codeInput.value = '';
  cityInput.value = '';
  countryInput.value = '';
  nameInput.value = '';
});

// ---------- Passengers ----------

const passengersContainer = document.getElementById('passengersContainer');
const passengerTemplate = document.getElementById('passengerTemplate');

function addPassengerRow() {
  const node = passengerTemplate.content.cloneNode(true);
  const row = node.querySelector('.passenger-row');
  row.querySelector('.btn-remove').addEventListener('click', () => {
    if (passengersContainer.querySelectorAll('.passenger-row').length > 1) row.remove();
  });
  passengersContainer.appendChild(node);
}

document.getElementById('addPassenger').addEventListener('click', addPassengerRow);
addPassengerRow();

// ---------- Flight blocks (ida / regreso) ----------

const flightFieldsTemplate = document.getElementById('flightFieldsTemplate');

function buildFlightBlock(container) {
  const node = flightFieldsTemplate.content.cloneNode(true);
  container.appendChild(node);

  const airlineSelect = container.querySelector('.fl-airline');
  const airlineOtherWrap = container.querySelector('.fl-airline-other-wrap');
  populateAirlineSelect(airlineSelect);
  airlineSelect.addEventListener('change', () => {
    airlineOtherWrap.classList.toggle('hidden', airlineSelect.value !== 'OTRA');
  });

  container.querySelectorAll('.airport-select').forEach(populateAirportSelect);
  container.querySelectorAll('.aerolinea-escala').forEach(populateAirlineSelect);

  const escalaFields = container.querySelector('.fl-escala-fields');
  container.querySelectorAll('.fl-tipo').forEach(radio => {
    // Ida y regreso vienen de la misma plantilla: sin un nombre propio por
    // bloque quedarian en el mismo grupo y marcar uno desmarcaria el otro.
    radio.name = `tipoVuelo-${container.id}`;
    radio.addEventListener('change', () => {
      escalaFields.classList.toggle('hidden', radio.value !== 'ESCALA' || !radio.checked);
    });
  });

  // La segunda escala se revela con su casilla. Al desmarcarla se limpian sus
  // campos: si no, un lugar que quedo escrito antes seguiria saliendo en el
  // documento aunque el bloque este oculto.
  const escala2On = container.querySelector('.fl-escala2-on');
  const escala2Fields = container.querySelector('.fl-escala2-fields');
  escala2On.addEventListener('change', () => {
    escala2Fields.classList.toggle('hidden', !escala2On.checked);
    if (!escala2On.checked) {
      container.querySelector('.fl-escala2-tiempo').value = '';
      container.querySelector('.fl-escala2-lugar').value = '';
      container.querySelector('.fl-escala2-aerolinea').value = '';
    }
  });

  // Los dos campos de duracion se formatean igual mientras se escribe.
  container.querySelectorAll('.fl-escala-tiempo, .fl-escala2-tiempo').forEach((campo) => {
    campo.addEventListener('input', () => {
      const digits = campo.value.replace(/\D/g, '').slice(0, 4);
      campo.value = digits.length > 2 ? `${digits.slice(0, 2)}:${digits.slice(2)}` : digits;
    });
  });
}

const idaContainer = document.getElementById('idaContainer');
const regresoContainer = document.getElementById('regresoContainer');
buildFlightBlock(idaContainer);
buildFlightBlock(regresoContainer);

document.getElementById('hasReturn').addEventListener('change', (e) => {
  regresoContainer.classList.toggle('hidden', !e.target.checked);
});

populateAirportSelect(document.getElementById('qOrigin'));
populateAirportSelect(document.getElementById('qDest'));
populateAirportSelect(document.getElementById('qEscalaLugar'));
populateAirportSelect(document.getElementById('qReturnEscalaLugar'));
populateAirportSelect(document.getElementById('qEscala2Lugar'));
populateAirportSelect(document.getElementById('qReturnEscala2Lugar'));
populateAirportSelect(document.getElementById('qReturnOrigin'));
populateAirportSelect(document.getElementById('qReturnDest'));
populateCountryCodeSelect(document.getElementById('qClientCountryCode'), '+57');
populateCountryCodeSelect(document.getElementById('ticketContactCountryCode'), '+57');

function buildFullTicketContactPhone() {
  const dial = document.getElementById('ticketContactCountryCode').value;
  const number = document.getElementById('ticketContactPhone').value.trim();
  return number ? `${dial} ${number}` : '';
}

function buildFullClientPhone() {
  const dial = document.getElementById('qClientCountryCode').value;
  const number = document.getElementById('qClientPhone').value.trim();
  return number ? `${dial} ${number}` : '';
}
window.buildFullClientPhone = buildFullClientPhone;

const qAirlineSelect = document.getElementById('qAirline');
const qAirlineOtherWrap = document.querySelector('.q-airline-other-wrap');
populateAirlineSelect(qAirlineSelect);
qAirlineSelect.addEventListener('change', () => {
  qAirlineOtherWrap.classList.toggle('hidden', qAirlineSelect.value !== 'OTRA');
});

const qReturnMultidestino = document.getElementById('qReturnMultidestino');
const qReturnMultiFields = document.querySelector('.q-return-multi-fields');
const qReturnAirlineSelect = document.getElementById('qReturnAirline');
const qReturnAirlineOtherWrap = document.querySelector('.q-return-airline-other-wrap');
populateAirlineSelect(qReturnAirlineSelect);
document.querySelectorAll('.aerolinea-escala').forEach(populateAirlineSelect);
qReturnMultidestino.addEventListener('change', () => {
  qReturnMultiFields.classList.toggle('hidden', !qReturnMultidestino.checked);
});
qReturnAirlineSelect.addEventListener('change', () => {
  qReturnAirlineOtherWrap.classList.toggle('hidden', qReturnAirlineSelect.value !== 'OTRA');
});

const qEscalaFields = document.querySelector('.q-escala-fields');
document.querySelectorAll('.q-tipo').forEach(radio => {
  radio.addEventListener('change', () => {
    qEscalaFields.classList.toggle('hidden', radio.value !== 'ESCALA' || !radio.checked);
  });
});

// El regreso tiene su propia escala: puede hacer conexion en otro lugar que la
// ida, o ser directo cuando la ida no lo es.
const qReturnEscalaFields = document.querySelector('.q-return-escala-fields');
document.querySelectorAll('.q-return-tipo').forEach(radio => {
  radio.addEventListener('change', () => {
    qReturnEscalaFields.classList.toggle('hidden', radio.value !== 'ESCALA' || !radio.checked);
  });
});

// Los cuatro campos de duracion de la cotizacion -dos por tramo- se formatean
// igual mientras se escribe.
['qEscalaTiempo', 'qEscala2Tiempo', 'qReturnEscalaTiempo', 'qReturnEscala2Tiempo'].forEach((id) => {
  const campo = document.getElementById(id);
  if (!campo) return;
  campo.addEventListener('input', () => {
    const digits = campo.value.replace(/\D/g, '').slice(0, 4);
    campo.value = digits.length > 2 ? `${digits.slice(0, 2)}:${digits.slice(2)}` : digits;
  });
});

// Cada tramo revela su segunda escala con una casilla. Al desmarcarla se limpia,
// para que un lugar escrito antes no siga saliendo en el documento.
[['qEscala2On', 'q-escala2-fields', 'qEscala2Tiempo', 'qEscala2Lugar'],
 ['qReturnEscala2On', 'q-return-escala2-fields', 'qReturnEscala2Tiempo', 'qReturnEscala2Lugar']
].forEach(([casillaId, clase, tiempoId, lugarId]) => {
  const casilla = document.getElementById(casillaId);
  const campos = document.querySelector(`.${clase}`);
  if (!casilla || !campos) return;
  casilla.addEventListener('change', () => {
    campos.classList.toggle('hidden', !casilla.checked);
    if (!casilla.checked) {
      document.getElementById(tiempoId).value = '';
      document.getElementById(lugarId).value = '';
      const aero = document.getElementById(lugarId.replace('Lugar', 'Aerolinea'));
      if (aero) aero.value = '';
    }
  });
});



// Prefill terms
document.getElementById('terms').value = DEFAULT_TERMS;

// ---------- Helpers ----------

function formatDate(value) {
  if (!value) return '';
  const [year, month, day] = value.split('-');
  return `${day}/${month}/${year}`;
}

function formatTime(value) {
  if (!value) return '';
  const [h, m] = value.split(':');
  const hour = parseInt(h, 10);
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const hour12 = ((hour + 11) % 12) + 1;
  return `${String(hour12).padStart(2, '0')}:${m} ${suffix}`;
}

// Lee el vuelo en crudo: los valores tal cual estan en el formulario. Asi se
// pueden guardar en el historial y volver a cargarlos despues sin perder nada.
// Las escalas escritas en un bloque de vuelo, en orden. Vacio si es directo.
//
// Se guarda ADEMAS `escalaLugar`/`escalaTiempo` con la primera: son los campos
// que tienen los boletos ya emitidos, y dejarlos escritos hace que un navegador
// con el JavaScript viejo en cache siga mostrando algo razonable en vez de nada.
function leerEscalasDeBloque(container) {
  const escalas = [
    {
      lugar: container.querySelector('.fl-escala-lugar').value,
      tiempo: container.querySelector('.fl-escala-tiempo').value.trim(),
      aerolinea: container.querySelector('.fl-escala-aerolinea').value,
    },
    {
      lugar: container.querySelector('.fl-escala2-lugar').value,
      tiempo: container.querySelector('.fl-escala2-tiempo').value.trim(),
      aerolinea: container.querySelector('.fl-escala2-aerolinea').value,
    },
  ].filter((e) => e.lugar || e.tiempo);

  return {
    escalas,
    escalaLugar: escalas[0] ? escalas[0].lugar : '',
    escalaTiempo: escalas[0] ? escalas[0].tiempo : '',
  };
}

function readFlightRaw(container) {
  const tipoRadio = container.querySelector('.fl-tipo:checked');
  return {
    airlineSelect: container.querySelector('.fl-airline').value,
    airlineOther: container.querySelector('.fl-airline-other').value.trim(),
    origin: container.querySelector('.fl-origin').value,
    dest: container.querySelector('.fl-dest').value,
    tipo: tipoRadio ? tipoRadio.value : 'DIRECTO',
    ...leerEscalasDeBloque(container),
    fechaSalida: container.querySelector('.fl-fecha-salida').value,
    horaSalida: container.querySelector('.fl-hora-salida').value,
    fechaLlegada: container.querySelector('.fl-fecha-llegada').value,
    horaLlegada: container.querySelector('.fl-hora-llegada').value,
  };
}

// Convierte el crudo al formato con fechas y horas legibles que usa el PDF.
function flightFromRaw(f) {
  return {
    airline: f.airlineSelect === 'OTRA' ? f.airlineOther : f.airlineSelect,
    origin: f.origin,
    dest: f.dest,
    tipo: f.tipo,
    // La lista entera, no solo la primera: este conversor copia campo por campo
    // y sin esta linea el PDF se quedaba con una sola escala aunque hubiera dos.
    escalas: f.escalas,
    escalaTiempo: f.escalaTiempo,
    escalaLugar: f.escalaLugar,
    fechaSalida: formatDate(f.fechaSalida),
    horaSalida: formatTime(f.horaSalida),
    fechaLlegada: formatDate(f.fechaLlegada),
    horaLlegada: formatTime(f.horaLlegada),
  };
}

function readFlightBlock(container) {
  const airlineSelect = container.querySelector('.fl-airline');
  const airline = airlineSelect.value === 'OTRA'
    ? container.querySelector('.fl-airline-other').value.trim()
    : airlineSelect.value;

  const tipoRadio = container.querySelector('.fl-tipo:checked');
  const tipo = tipoRadio ? tipoRadio.value : 'DIRECTO';

  return {
    airline,
    origin: container.querySelector('.fl-origin').value,
    dest: container.querySelector('.fl-dest').value,
    tipo,
    ...leerEscalasDeBloque(container),
    fechaSalida: formatDate(container.querySelector('.fl-fecha-salida').value),
    horaSalida: formatTime(container.querySelector('.fl-hora-salida').value),
    fechaLlegada: formatDate(container.querySelector('.fl-fecha-llegada').value),
    horaLlegada: formatTime(container.querySelector('.fl-hora-llegada').value),
  };
}

// ---------- PDF generation ----------

const PRIMARY = [3, 60, 105];
const PRIMARY_2 = [18, 111, 153];
const TEXT = [74, 74, 74];
const NEUTRAL = [224, 224, 224];
const WHITE = [255, 255, 255];
const GREEN = [39, 132, 74];
const GRAY = [150, 150, 150];

const PAGE_W = 210;
const PAGE_H = 297;
const MARGIN = 14;
const HEADER_H = 24;
const LOGO_ASPECT = 987 / 420; // width / height of assets/logo-blue.png

function drawHeader(doc, data) {
  // El codigo de reserva es lo que pide el mostrador, y estaba en gris
  // diminuto pesando menos que el rotulo "VUELO DE IDA". Ahora va con su
  // etiqueta pequena arriba y el codigo grande debajo.
  const lineas = [];
  if (data.bookingRef) {
    lineas.push({ texto: 'CÓDIGO DE RESERVA', y: 15.5, tam: 6.5 });
    lineas.push({ texto: data.bookingRef, y: 20.5, tam: 13, color: PRIMARY, negrita: true });
  }

  const inicio = cabeceraMarcaPDF(doc, { titulo: 'BOLETO DE VIAJE', lineas });

  return inicio;
}

function drawFooter(doc, pageNum) {
  doc.setDrawColor(...NEUTRAL);
  doc.setLineWidth(0.3);
  doc.line(MARGIN, PAGE_H - 14, PAGE_W - MARGIN, PAGE_H - 14);
  doc.setFontSize(8);
  doc.setTextColor(...GRAY);
  doc.text('Blue Travel · Agencia de Viajes', MARGIN, PAGE_H - 9);
  doc.text(`Página ${pageNum}`, PAGE_W - MARGIN, PAGE_H - 9, { align: 'right' });
  doc.setFontSize(7.5);
  doc.text(`WhatsApp ${AGENCY_WHATSAPP}  ·  ${AGENCY_EMAIL}`, MARGIN, PAGE_H - 5.5);
}

function drawContactFooter(doc, pageNum) {
  doc.setDrawColor(...NEUTRAL);
  doc.setLineWidth(0.3);
  doc.line(MARGIN, PAGE_H - 14, PAGE_W - MARGIN, PAGE_H - 14);
  doc.setFontSize(8);
  doc.setTextColor(...GRAY);
  doc.text('Blue Travel · Agencia de Viajes', MARGIN, PAGE_H - 9);
  if (pageNum) doc.text(`Página ${pageNum}`, PAGE_W - MARGIN, PAGE_H - 9, { align: 'right' });
  doc.setFontSize(7.5);
  doc.text(`WhatsApp ${AGENCY_WHATSAPP}  ·  ${AGENCY_EMAIL}`, MARGIN, PAGE_H - 5.5);
}

// El rotulo es una etiqueta, no un titular. Bajarlo de 11 a 8,5 y pasarlo a
// mayusculas espaciadas le devuelve el peso a los datos, que es lo que la
// persona vino a leer.
function sectionTitle(doc, y, label) {
  doc.setFillColor(...PRIMARY_2);
  doc.rect(MARGIN, y, 2.2, 4, 'F');
  doc.setTextColor(...PRIMARY_2);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(label, MARGIN + 5, y + 3.4, { charSpace: 0.3 });
  return y + 9;
}

function flightSummaryLines(f) {
  const originAirport = findAirport(f.origin);
  const destAirport = findAirport(f.dest);
  const tipoLine = f.tipo === 'ESCALA' ? textoEscalasLargo(f) : 'Vuelo directo';
  return { originAirport, destAirport, tipoLine };
}

// La escala, dicha corto. En el boleto no cabe "BOG - Bogotá, Colombia ·
// 01:30 hrs" entre las dos horas: basta la ciudad y la duracion en lenguaje
// normal.
function escalaCortaPDF(f) {
  return textoEscalasCorto(f);
}

// Cuantos dias despues aterriza. Un vuelo que sale de noche y llega al dia
// siguiente es justo lo que un pasajero necesita ver antes de viajar.
function diasDespues(salidaDDMMAAAA, llegadaDDMMAAAA) {
  const parse = (t) => {
    const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(t || '');
    return m ? new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1])) : null;
  };
  const a = parse(salidaDDMMAAAA);
  const b = parse(llegadaDDMMAAAA);
  if (!a || !b) return 0;
  return Math.round((b - a) / 86400000);
}

// El vuelo dibujado como un pasabordo: los dos codigos grandes con su hora
// debajo, y en el medio la linea del vuelo con la escala escrita encima. Antes
// eran dos columnas de "ORIGEN / DESTINO" con la ciudad y la fecha en texto
// corrido; se leia como un formulario y no como un viaje.
function drawFlightCard(doc, y, title, f, ensureSpace) {
  ensureSpace(52);
  y = sectionTitle(doc, y, title);

  const { originAirport, destAirport } = flightSummaryLines(f);
  const boxH = 40;
  const x0 = MARGIN;
  const x1 = PAGE_W - MARGIN;
  const izq = x0 + 8;
  const der = x1 - 8;
  const centro = (x0 + x1) / 2;

  doc.setDrawColor(...NEUTRAL);
  doc.setFillColor(248, 250, 251);
  doc.roundedRect(x0, y, x1 - x0, boxH, 2, 2, 'FD');

  // Aerolinea a la izquierda, fecha con su dia de la semana a la derecha: es
  // lo primero que uno contrasta con su calendario.
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...PRIMARY_2);
  // Cuando la aerolinea cambia en una escala van las dos, unidas: mostrar solo
  // la primera seria decir que todo el trayecto es de ella.
  //
  // La fecha va al otro extremo del mismo renglon, asi que el texto se recorta
  // contra el sitio que de verdad queda libre. Sin esto, "AVIANCA + COPA
  // AIRLINES" se metia debajo de "viernes 18 de diciembre".
  const fecha = fechaEnPalabras(f.fechaSalida) || f.fechaSalida || '';
  let lineaAerolineas = aerolineasDe(f).join(' + ') || 'Aerolínea';
  if (fecha) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    const anchoFecha = doc.getTextWidth(fecha);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    const libre = (der - anchoFecha - 3) - izq;
    while (lineaAerolineas.length > 3 && doc.getTextWidth(lineaAerolineas) > libre) {
      lineaAerolineas = lineaAerolineas.slice(0, -1);
    }
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text(lineaAerolineas, izq, y + 8);
  if (fecha) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...GRAY);
    doc.text(fecha, der, y + 8, { align: 'right' });
  }

  // Los codigos de aeropuerto, que es el dato que se busca primero.
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(...PRIMARY);
  doc.text(f.origin || '---', izq, y + 22);
  doc.text(f.dest || '---', der, y + 22, { align: 'right' });

  // La linea del vuelo, punteada, con el avion encima.
  doc.setDrawColor(157, 192, 212);
  doc.setLineWidth(0.4);
  doc.setLineDashPattern([1, 1.2], 0);
  // La linea se corta en el medio y el avion va en el hueco. De un solo trazo,
  // el avion quedaba montado encima y se veia como un borron.
  doc.line(centro - 26, y + 19, centro - 5, y + 19);
  doc.line(centro + 5, y + 19, centro + 26, y + 19);
  doc.setLineDashPattern([], 0);
  doc.setFillColor(...PRIMARY_2);
  doc.triangle(centro - 2.1, y + 17.4, centro + 2.6, y + 19, centro - 2.1, y + 20.6, 'F');

  // De un vuelo directo tambien se dice que es directo: la ausencia de escala
  // es justo lo que el pasajero quiere confirmar.
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...(f.tipo === 'ESCALA' ? [138, 90, 8] : GRAY));
  doc.text(escalaCortaPDF(f), centro, y + 25.5, { align: 'center' });

  // Las horas, cada una bajo su aeropuerto.
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(...TEXT);
  doc.text(f.horaSalida || '-', izq, y + 30);
  const dias = diasDespues(f.fechaSalida, f.fechaLlegada);
  const llegada = (f.horaLlegada || '-') + (dias > 0 ? `  +${dias} día${dias === 1 ? '' : 's'}` : '');
  doc.text(llegada, der, y + 30, { align: 'right' });

  // Y las ciudades, en pequeño: el codigo manda, el nombre acompaña.
  doc.setFontSize(7.5);
  doc.setTextColor(...GRAY);
  if (originAirport) doc.text(originAirport.city, izq, y + 35);
  if (destAirport) doc.text(destAirport.city, der, y + 35, { align: 'right' });

  return y + boxH + 6;
}

function drawLuggageBadge(doc, x, y, label, active) {
  const color = active ? GREEN : GRAY;
  doc.setFillColor(...color);
  doc.circle(x + 1.5, y - 1.2, 1.5, 'F');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...TEXT);
  doc.text(`${label}: ${active ? 'Sí' : 'No'}`, x + 5, y);
}

function generatePDF(data) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });

  let page = 1;
  let y = drawHeader(doc, data);

  function ensureSpace(needed) {
    if (y + needed > PAGE_H - 20) {
      drawFooter(doc, page);
      doc.addPage();
      page += 1;
      y = drawHeader(doc, data);
    }
  }

  // Un saludo antes de los datos. El boleto era correcto pero frio: abria
  // directo con "Pasajero(s):". Con el nombre propio deja de parecer un
  // formulario y se parece a lo que es, el viaje de alguien.
  //
  // Con varios pasajeros el saludo va sin nombre: decir solo el del primero
  // dejaria a los demas por fuera de su propio boleto.
  {
    const primero = (data.passengers[0] || '').trim().split(/\s+/)[0];
    const saludo = (data.passengers.length === 1 && primero)
      ? `¡Buen viaje, ${primero}!`
      : '¡Buen viaje!';
    ensureSpace(14);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(...PRIMARY);
    doc.text(saludo, MARGIN, y);
    y += 6;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...GRAY);
    doc.text('Estos son los datos de tu vuelo.', MARGIN, y);
    y += 10;
  }

  // Pasajeros
  //
  // Antes iban todos en un solo renglon con doc.text, y jsPDF no parte el
  // texto: desde unos 5 nombres el renglon se salia por el borde derecho y los
  // ultimos quedaban cortados. Ahora se acomodan en varias lineas, metiendo
  // nombres ENTEROS en cada una: un nombre partido entre dos lineas en un
  // boleto se puede leer como dos personas.
  ensureSpace(12);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...TEXT);
  doc.text(data.passengers.length > 1 ? 'Pasajeros:' : 'Pasajero:', MARGIN, y);
  doc.setFont('helvetica', 'normal');

  const xNombres = MARGIN + 27;
  const anchoNombres = PAGE_W - MARGIN - xNombres;
  const lineasNombres = [];
  let actual = '';
  (data.passengers.length ? data.passengers : ['-']).forEach((nombre, i, todos) => {
    const pieza = nombre + (i < todos.length - 1 ? ',' : '');
    const prueba = actual ? `${actual} ${pieza}` : pieza;
    if (actual && doc.getTextWidth(prueba) > anchoNombres) {
      lineasNombres.push(actual);
      actual = pieza;
    } else {
      actual = prueba;
    }
  });
  if (actual) lineasNombres.push(actual);

  lineasNombres.forEach((linea, i) => {
    if (i > 0) { y += 5; ensureSpace(5); }
    doc.text(linea, xNombres, y);
  });
  y += 5;

  // El numero de ticket vive aqui y no en la cabecera. Arriba solo caben tres
  // datos apretados y terminaba montado sobre la franja de color; ademas le
  // quitaba peso al codigo de reserva, que es el que de verdad se muestra.
  if (data.ticketNumber) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...GRAY);
    doc.text(`No. de ticket ${data.ticketNumber}`, xNombres, y);
  }
  y += 8;

  // Luggage
  ensureSpace(8);
  drawLuggageBadge(doc, MARGIN, y, 'Artículo personal', data.luggage.personal);
  drawLuggageBadge(doc, MARGIN + 60, y, `Equipaje de mano (${pesoMano(data.luggage)} kg)`, data.luggage.mano);
  drawLuggageBadge(doc, MARGIN + 130, y, `Equipaje de bodega (${pesoBodega(data.luggage)} kg)`, data.luggage.bodega);
  y += 12;

  // Flights
  y = drawFlightCard(doc, y, 'VUELO DE IDA', data.ida, ensureSpace);
  if (data.hasReturn) {
    y = drawFlightCard(doc, y, 'VUELO DE REGRESO', data.regreso, ensureSpace);
  }

  // Terms
  if (data.terms) {
    ensureSpace(16);
    y = sectionTitle(doc, y, 'TÉRMINOS Y CONDICIONES');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(...GRAY);
    const lines = doc.splitTextToSize(data.terms, PAGE_W - MARGIN * 2 - 10);
    lines.forEach(line => {
      ensureSpace(5);
      doc.text(line, MARGIN + 5, y);
      y += 4.2;
    });
  }

  drawFooter(doc, page);

  doc.save(nombreArchivo('boleto',
    [data.bookingRef, data.passengers[0]], 'pdf'));
}

// ---------- Factura (opcional) ----------

const AGENCY_WHATSAPP = '+57 322 769 2145';
const AGENCY_EMAIL = 'colbluetravel@gmail.com';
const DEFAULT_INVOICE_NOTES = 'Gracias por su compra con Blue Travel.';

document.getElementById('invNotes').value = DEFAULT_INVOICE_NOTES;
document.getElementById('invDate').valueAsDate = new Date();

const invPaymentMethod = document.getElementById('invPaymentMethod');
const payCardWraps = document.querySelectorAll('.pay-card-wrap');
const payOtherWrap = document.querySelector('.pay-other-wrap');

invPaymentMethod.addEventListener('change', () => {
  payCardWraps.forEach(el => el.classList.toggle('hidden', invPaymentMethod.value !== 'TARJETA'));
  payOtherWrap.classList.toggle('hidden', invPaymentMethod.value !== 'OTRO');
});

document.getElementById('invCardLast4').addEventListener('input', (e) => {
  e.target.value = e.target.value.replace(/\D/g, '').slice(0, 4);
});

const PAYMENT_METHOD_LABELS = {
  EFECTIVO: 'Efectivo',
  TRANSFERENCIA: 'Transferencia bancaria',
  ZELLE: 'Zelle',
  PAYPAL: 'PayPal',
};

function buildPaymentText() {
  const method = invPaymentMethod.value;
  if (method === 'TARJETA') {
    const brand = document.getElementById('invCardBrand').value;
    const last4 = document.getElementById('invCardLast4').value.trim();
    const brandLabel = brand === 'OTRA' ? 'Tarjeta' : (brand || 'Tarjeta');
    return last4 ? `${brandLabel} terminada en ${last4}` : brandLabel;
  }
  if (method === 'OTRO') {
    return document.getElementById('invPaymentOther').value.trim();
  }
  return PAYMENT_METHOD_LABELS[method] || '';
}

// El peso cambia segun la aerolinea: Avianca da 10 kg de mano y 23 kg de
// bodega, Volaris y otras de bajo costo dan otros. Los boletos guardados
// antes de poder elegirlo no traen el peso y quedan con 10 y 23, que era lo
// que decia el boleto entonces.
function pesoMano(luggage) { return Number(luggage && luggage.manoKg) || 10; }
function pesoBodega(luggage) { return Number(luggage && luggage.bodegaKg) || 23; }

function leerEquipaje(prefijo) {
  const el = (id) => document.getElementById(prefijo + id);
  return {
    personal: el('Personal').checked,
    mano: el('Mano').checked,
    bodega: el('Bodega').checked,
    manoKg: Number(el('ManoKg').value) || 10,
    bodegaKg: Number(el('BodegaKg').value) || 23,
  };
}

// Elegir un peso es querer esa maleta: se marca sola.
['eq', 'qEq'].forEach((prefijo) => {
  ['Mano', 'Bodega'].forEach((tipo) => {
    const peso = document.getElementById(`${prefijo}${tipo}Kg`);
    const casilla = document.getElementById(`${prefijo}${tipo}`);
    if (peso && casilla) {
      peso.addEventListener('change', () => {
        if (!casilla.checked) {
          casilla.checked = true;
          casilla.dispatchEvent(new Event('change', { bubbles: true }));
        }
      });
    }
  });
});

function luggageSummary(luggage) {
  const items = [];
  if (luggage.personal) items.push('artículo personal');
  if (luggage.mano) items.push(`equipaje de mano (${pesoMano(luggage)} kg)`);
  if (luggage.bodega) items.push(`equipaje de bodega (${pesoBodega(luggage)} kg)`);
  return items.length ? items.join(' + ') : 'no incluido';
}

function buildInvoiceDescription(data) {
  const lines = [];
  lines.push(`Tiquetes aéreos ${data.hasReturn ? 'ida y regreso' : 'solo ida'}`);

  const airlines = Array.from(new Set([data.ida.airline, data.hasReturn ? data.regreso.airline : null].filter(Boolean)));
  lines.push(`Aerolínea: ${airlines.join(' / ') || '-'}`);

  const originAirport = findAirport(data.ida.origin);
  const destAirport = findAirport(data.ida.dest);
  const originLabel = originAirport ? `${originAirport.city} (${originAirport.code})` : (data.ida.origin || '-');
  const destLabel = destAirport ? `${destAirport.city} (${destAirport.code})` : (data.ida.dest || '-');
  let ruta = `${originLabel} – ${destLabel}`;
  if (data.hasReturn) ruta += ` – ${originLabel}`;
  lines.push(`Ruta: ${ruta}`);

  let fechas = data.ida.fechaSalida || '-';
  if (data.hasReturn && data.regreso.fechaSalida) fechas += ` – ${data.regreso.fechaSalida}`;
  lines.push(`Fechas: ${fechas}`);

  lines.push(`Pasajeros: ${data.passengers.length || 0}${data.passengers.length ? ' (' + data.passengers.join(', ') + ')' : ''}`);
  if (data.bookingRef) lines.push(`Código reserva: ${data.bookingRef}`);
  lines.push(`Equipaje: ${luggageSummary(data.luggage)}`);

  return lines.join('\n');
}

const invItemsContainer = document.getElementById('invItemsContainer');
const invItemTemplate = document.getElementById('invItemTemplate');

function addInvItemRow() {
  const node = invItemTemplate.content.cloneNode(true);
  const row = node.querySelector('.inv-item-row');
  row.querySelector('.btn-remove').addEventListener('click', () => {
    if (invItemsContainer.querySelectorAll('.inv-item-row').length > 1) row.remove();
  });
  invItemsContainer.appendChild(node);
  return invItemsContainer.lastElementChild;
}

document.getElementById('addInvItemBtn').addEventListener('click', () => addInvItemRow());
addInvItemRow();

document.getElementById('regenDescBtn').addEventListener('click', () => {
  const firstRow = invItemsContainer.querySelector('.inv-item-row') || addInvItemRow();
  firstRow.querySelector('.inv-item-desc').value = buildInvoiceDescription(collectTicketData());
});

function parseMoney(str) {
  const n = Number((str || '').replace(/[^0-9.-]/g, ''));
  return isNaN(n) ? 0 : n;
}

const CURRENCY_PREFIX = { USD: '$', COP: 'COP $' };

function formatMoney(n, currency) {
  const sign = n < 0 ? '-' : '';
  const [intPart, decPart] = Math.abs(n).toFixed(2).split('.');
  const withThousands = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const prefix = CURRENCY_PREFIX[currency] || '$';
  return `${sign}${prefix}${withThousands},${decPart}`;
}

function collectInvoiceFields() {
  return {
    date: formatDate(document.getElementById('invDate').value),
    buyerName: document.getElementById('invBuyerName').value.trim(),
    address: document.getElementById('invAddress').value.trim(),
    city: document.getElementById('invCity').value.trim(),
    state: document.getElementById('invState').value.trim(),
    country: document.getElementById('invCountry').value.trim(),
    zip: document.getElementById('invZip').value.trim(),
    payment: buildPaymentText(),
    currency: document.getElementById('invCurrency').value,
    items: Array.from(invItemsContainer.querySelectorAll('.inv-item-row')).map(row => ({
      description: row.querySelector('.inv-item-desc').value.trim(),
      qty: parseFloat(row.querySelector('.inv-item-qty').value) || 1,
      unitPrice: parseMoney(row.querySelector('.inv-item-price').value),
    })).filter(item => item.description || item.unitPrice),
    taxLabel: document.getElementById('invTaxLabel').value.trim() || 'Impuesto',
    taxAmount: parseMoney(document.getElementById('invTaxAmount').value),
    notes: document.getElementById('invNotes').value.trim(),
  };
}

function drawInvoiceHeader(doc, inv) {
  let inicio = cabeceraMarcaPDF(doc, {
    titulo: 'FACTURA',
    lineas: [
      inv.numero && { texto: `No. ${inv.numero}`, y: 16, tam: 10, color: PRIMARY_2, negrita: true },
      { texto: `Fecha: ${inv.date || '-'}`, y: inv.numero ? 21 : 17 },
    ],
  });

  // Una factura anulada tiene que verse anulada. Si al volver a descargarla
  // saliera igual a una valida, anularla no serviria de nada: el PDF circula
  // por fuera de la app y nadie sabria que quedo sin efecto.
  //
  // Va en su propia franja debajo del encabezado y no dentro de el: arriba solo
  // quedan 24mm y el aviso caia justo sobre la banda azul, cortado.
  if (inv.anulada) {
    const alto = 9;
    doc.setFillColor(252, 235, 235);
    doc.rect(MARGIN, inicio - 5, PAGE_W - MARGIN * 2, alto, 'F');
    doc.setFillColor(178, 34, 34);
    doc.rect(MARGIN, inicio - 5, 1.4, alto, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(140, 47, 47);
    const cuando = inv.anuladaEn ? ` el ${inv.anuladaEn}` : '';
    doc.text(`FACTURA ANULADA${cuando} · sin validez`, MARGIN + 4, inicio + 0.8);
    inicio += alto + 4;
  }

  return inicio;
}

// El sello atravesado. Se dibuja al final, sobre el contenido ya escrito, y va
// traslucido: tiene que dominar la hoja sin impedir leer lo que dice.
function drawVoidStamp(doc, inv) {
  if (!inv.anulada) return;
  const conGState = typeof doc.GState === 'function' || typeof doc.setGState === 'function';
  if (conGState && doc.GState) doc.setGState(new doc.GState({ opacity: 0.16 }));
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(80);
  doc.setTextColor(178, 34, 34);
  doc.text('ANULADA', PAGE_W / 2, PAGE_H / 2, { align: 'center', angle: 32 });
  if (conGState && doc.GState) doc.setGState(new doc.GState({ opacity: 1 }));

  if (inv.motivoAnulacion) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(178, 34, 34);
    const lineas = doc.splitTextToSize(`Motivo de la anulación: ${inv.motivoAnulacion}`, PAGE_W - MARGIN * 2);
    doc.text(lineas, MARGIN, PAGE_H - 26);
  }
}

function generateInvoicePDF(ticketData, inv) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });

  let page = 1;
  let y = drawInvoiceHeader(doc, inv);

  function ensureSpace(needed) {
    if (y + needed > PAGE_H - 20) {
      drawContactFooter(doc, page);
      doc.addPage();
      page += 1;
      y = drawInvoiceHeader(doc, inv);
    }
  }

  const buyerName = inv.buyerName || ticketData.passengers[0] || '-';
  const col2X = MARGIN + 100;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...TEXT);
  doc.text('Comprador', MARGIN, y);
  doc.text('Pagado con', col2X, y);
  y += 6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  const cityLine = [inv.city, inv.state, inv.country].filter(Boolean).join(', ');
  const buyerLines = [buyerName, inv.address, cityLine, inv.zip ? `Código postal ${inv.zip}` : ''].filter(Boolean);
  let by = y;
  buyerLines.forEach(line => { doc.text(line, MARGIN, by); by += 5; });
  doc.text(inv.payment || '-', col2X, y);

  y = Math.max(by, y + 5) + 8;

  doc.setDrawColor(...NEUTRAL);
  doc.line(MARGIN, y, PAGE_W - MARGIN, y);
  y += 6;

  const colQty = PAGE_W - MARGIN - 60;
  const colUnit = PAGE_W - MARGIN - 32;
  const colTotal = PAGE_W - MARGIN;
  const descWidth = colQty - MARGIN - 10;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...PRIMARY_2);
  doc.text('DESCRIPCIÓN', MARGIN, y);
  doc.text('CANT.', colQty, y, { align: 'right' });
  doc.text('P. UNITARIO', colUnit, y, { align: 'right' });
  doc.text('P. TOTAL', colTotal, y, { align: 'right' });
  y += 4;
  doc.line(MARGIN, y, PAGE_W - MARGIN, y);
  y += 7;

  const items = inv.items && inv.items.length ? inv.items : [{ description: '-', qty: 1, unitPrice: 0 }];
  let subtotal = 0;

  items.forEach((item, idx) => {
    doc.setFontSize(8.5);
    const descLines = doc.splitTextToSize(item.description || '-', descWidth);
    const rowHeight = Math.max(descLines.length * 4.3, 6) + 4;
    ensureSpace(rowHeight);

    const lineTotal = item.qty * item.unitPrice;
    subtotal += lineTotal;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...TEXT);
    doc.text(String(item.qty), colQty, y, { align: 'right' });
    doc.text(formatMoney(item.unitPrice, inv.currency), colUnit, y, { align: 'right' });
    doc.text(formatMoney(lineTotal, inv.currency), colTotal, y, { align: 'right' });

    doc.setFontSize(8.5);
    const descTop = y;
    descLines.forEach(line => { doc.text(line, MARGIN, y); y += 4.3; });
    y = Math.max(y, descTop + 5);

    if (idx < items.length - 1) {
      y += 3;
      doc.setDrawColor(...NEUTRAL);
      doc.line(MARGIN, y, PAGE_W - MARGIN, y);
      y += 5;
    }
  });

  y += 8;
  ensureSpace(6);
  doc.setDrawColor(...NEUTRAL);
  doc.line(MARGIN, y, PAGE_W - MARGIN, y);
  y += 10;

  const total = subtotal + inv.taxAmount;

  ensureSpace(35);

  if (inv.notes) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...GRAY);
    const notesLines = doc.splitTextToSize(inv.notes, 95);
    let ny = y;
    notesLines.forEach(line => { doc.text(line, MARGIN, ny); ny += 4; });
  }

  const totalsX = PAGE_W - MARGIN;
  const totalsLabelX = PAGE_W - MARGIN - 55;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...TEXT);
  doc.text('Subtotal', totalsLabelX, y);
  doc.text(formatMoney(subtotal, inv.currency), totalsX, y, { align: 'right' });
  y += 6;
  doc.text(inv.taxLabel, totalsLabelX, y);
  doc.text(formatMoney(inv.taxAmount, inv.currency), totalsX, y, { align: 'right' });
  y += 9;
  doc.setDrawColor(...NEUTRAL);
  doc.line(totalsLabelX, y - 5, totalsX, y - 5);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...PRIMARY_2);
  doc.text('Total', totalsLabelX, y);
  doc.setFontSize(13);
  doc.setTextColor(...PRIMARY);
  doc.text(formatMoney(total, inv.currency), totalsX, y + 7, { align: 'right' });

  drawContactFooter(doc, page);

  // El sello va en todas las paginas, no solo en la ultima: si la factura es
  // larga, cualquier hoja suelta tiene que delatar que esta anulada.
  if (inv.anulada) {
    for (let p = 1; p <= page; p += 1) {
      doc.setPage(p);
      drawVoidStamp(doc, inv);
    }
  }

  doc.save(nombreArchivo(inv.anulada ? 'factura-anulada' : 'factura',
    [inv.numero, buyerName], 'pdf'));
}

// ---------- Form submit ----------

function collectTicketData() {
  const passengers = Array.from(passengersContainer.querySelectorAll('.p-name'))
    .map(input => input.value.trim())
    .filter(Boolean);

  return {
    bookingRef: document.getElementById('bookingRef').value.trim(),
    ticketNumber: document.getElementById('ticketNumber').value.trim(),
    passengers,
    luggage: leerEquipaje('eq'),
    ida: readFlightBlock(idaContainer),
    hasReturn: document.getElementById('hasReturn').checked,
    regreso: readFlightBlock(regresoContainer),
    terms: document.getElementById('terms').value.trim(),
  };
}

// ---------- Historial de boletos ----------

// Todo lo necesario para reconstruir el boleto tal como se lleno.
function collectTicketRaw() {
  return {
    bookingRef: document.getElementById('bookingRef').value.trim(),
    ticketNumber: document.getElementById('ticketNumber').value.trim(),
    contactCountryCode: document.getElementById('ticketContactCountryCode').value,
    contactPhone: document.getElementById('ticketContactPhone').value.trim(),
    passengers: Array.from(passengersContainer.querySelectorAll('.p-name'))
      .map(i => i.value.trim()).filter(Boolean),
    luggage: leerEquipaje('eq'),
    ida: readFlightRaw(idaContainer),
    hasReturn: document.getElementById('hasReturn').checked,
    regreso: readFlightRaw(regresoContainer),
    terms: document.getElementById('terms').value.trim(),
  };
}

function ticketDataFromRaw(raw) {
  return {
    bookingRef: raw.bookingRef || '',
    ticketNumber: raw.ticketNumber || '',
    passengers: raw.passengers || [],
    luggage: raw.luggage || {},
    ida: flightFromRaw(raw.ida || {}),
    hasReturn: !!raw.hasReturn,
    regreso: flightFromRaw(raw.regreso || {}),
    terms: raw.terms || '',
  };
}
window.ticketDataFromRaw = ticketDataFromRaw;
window.generateTicketPDF = (data) => generatePDF(data);

function fillFlightBlock(container, f) {
  if (!f) return;
  const airlineSel = container.querySelector('.fl-airline');
  airlineSel.value = f.airlineSelect || '';
  airlineSel.dispatchEvent(new Event('change'));
  container.querySelector('.fl-airline-other').value = f.airlineOther || '';
  container.querySelector('.fl-origin').value = f.origin || '';
  container.querySelector('.fl-dest').value = f.dest || '';
  const tipo = f.tipo || 'DIRECTO';
  const radio = container.querySelector(`.fl-tipo[value="${tipo}"]`);
  if (radio) { radio.checked = true; radio.dispatchEvent(new Event('change')); }
  // `escalasDe` entiende tanto los boletos nuevos -con su lista- como los ya
  // emitidos, que traen los dos campos sueltos. Por eso no hay que migrar nada.
  const escalas = escalasDe(f);
  container.querySelector('.fl-escala-tiempo').value = escalas[0] ? escalas[0].tiempo : '';
  container.querySelector('.fl-escala-lugar').value = escalas[0] ? escalas[0].lugar : '';
  container.querySelector('.fl-escala-aerolinea').value = escalas[0] ? escalas[0].aerolinea : '';

  const hayDos = escalas.length > 1;
  const escala2On = container.querySelector('.fl-escala2-on');
  escala2On.checked = hayDos;
  container.querySelector('.fl-escala2-fields').classList.toggle('hidden', !hayDos);
  container.querySelector('.fl-escala2-tiempo').value = hayDos ? escalas[1].tiempo : '';
  container.querySelector('.fl-escala2-lugar').value = hayDos ? escalas[1].lugar : '';
  container.querySelector('.fl-escala2-aerolinea').value = hayDos ? escalas[1].aerolinea : '';
  container.querySelector('.fl-fecha-salida').value = f.fechaSalida || '';
  container.querySelector('.fl-hora-salida').value = f.horaSalida || '';
  container.querySelector('.fl-fecha-llegada').value = f.fechaLlegada || '';
  container.querySelector('.fl-hora-llegada').value = f.horaLlegada || '';
}

// Vuelve a cargar un boleto guardado en el formulario, para reusarlo o corregirlo.
window.fillTicketForm = function fillTicketForm(raw) {
  document.getElementById('bookingRef').value = raw.bookingRef || '';
  document.getElementById('ticketNumber').value = raw.ticketNumber || '';
  if (raw.contactCountryCode) {
    // Con elegirIndicativo y no fijando el valor: el +1 lo comparten Estados
    // Unidos y Canada, y a secas el select se quedaba en Canada.
    elegirIndicativo(document.getElementById('ticketContactCountryCode'), raw.contactCountryCode);
  }
  document.getElementById('ticketContactPhone').value = raw.contactPhone || '';

  passengersContainer.innerHTML = '';
  const nombres = (raw.passengers && raw.passengers.length) ? raw.passengers : [''];
  nombres.forEach((nombre) => {
    addPassengerRow();
    passengersContainer.querySelector('.passenger-row:last-child .p-name').value = nombre;
  });

  const eq = raw.luggage || {};
  document.getElementById('eqPersonal').checked = !!eq.personal;
  document.getElementById('eqMano').checked = !!eq.mano;
  document.getElementById('eqBodega').checked = !!eq.bodega;
  document.getElementById('eqManoKg').value = String(pesoMano(eq));
  document.getElementById('eqBodegaKg').value = String(pesoBodega(eq));

  fillFlightBlock(idaContainer, raw.ida);
  const hasReturn = !!raw.hasReturn;
  const hasReturnBox = document.getElementById('hasReturn');
  hasReturnBox.checked = hasReturn;
  hasReturnBox.dispatchEvent(new Event('change'));
  if (hasReturn) fillFlightBlock(regresoContainer, raw.regreso);

  document.getElementById('terms').value = raw.terms || DEFAULT_TERMS;
};

document.getElementById('ticketForm').addEventListener('submit', (e) => {
  e.preventDefault();

  const raw = collectTicketRaw();
  const data = ticketDataFromRaw(raw);

  // Un boleto sin aeropuerto sale con "?" en el PDF y en Proximos viajes (paso
  // con uno de Volaris a SAL). No se bloquea -puede ser un aeropuerto que no
  // esta en el catalogo-, pero se pregunta antes.
  const faltan = [];
  if (!data.ida.origin) faltan.push('el origen de la ida');
  if (!data.ida.dest) faltan.push('el destino de la ida');
  if (data.hasReturn && data.regreso && !data.regreso.origin) faltan.push('el origen del regreso');
  if (data.hasReturn && data.regreso && !data.regreso.dest) faltan.push('el destino del regreso');
  if (faltan.length && !window.confirm(`Falta ${faltan.join(' y ')}. ¿Generar el boleto así de todas formas?`)) return;

  generatePDF(data);

  const telefono = buildFullTicketContactPhone();
  const ruta = `${data.ida.origin || '?'} → ${data.ida.dest || '?'}`;

  // Un solo registro: sirve de historial y alimenta Proximos viajes.
  // Se guarda tambien la TRM del dia: sin ella, mirando hacia atras no hay
  // como saber si un mes flojo fue por vender menos o porque el dolar cayo.
  if (window.saveBoletoToCloud) {
    const trm = window.TRM ? window.TRM.estado() : null;
    window.saveBoletoToCloud({
      ...raw,
      telefono,
      resumen: ruta,
      trm: trm && trm.valor ? trm.valor : null,
      trmFecha: trm && trm.fecha ? trm.fecha : '',
      // Los datos del pasajero los digitamos nosotros a partir de lo que
      // manda el cliente, asi que el error entra ahi. Nace sin confirmar.
      confirmado: false,
      confirmadoEn: '',
    });
  }

  // El comprador tambien entra a la base de clientes.
  const aviso = document.getElementById('ticketClienteStatus');
  if (aviso) aviso.textContent = '';
  if (window.registrarClienteDesdeBoleto && telefono && raw.passengers[0]) {
    window.registrarClienteDesdeBoleto({
      nombre: raw.passengers[0],
      telefono,
      ruta,
    }).then((r) => {
      if (!aviso) return;
      if (r.estado === 'creado') aviso.textContent = `👥 ${r.nombre} quedó guardado en tu base de clientes.`;
      else if (r.estado === 'completado') aviso.textContent = `👥 Se completaron datos de ${r.nombre} en tu base de clientes.`;
      else if (r.estado === 'ya-estaba') aviso.textContent = `👥 ${r.nombre} ya estaba en tu base de clientes.`;
      else if (r.estado === 'sin-verificar') aviso.textContent = '⚠️ No se pudo revisar la base de clientes, así que no se guardó para no duplicar. Agrégalo desde Clientes si hace falta.';
      else if (r.estado === 'error') aviso.textContent = '⚠️ No se pudo guardar en la base de clientes.';
    });
  }
});

// ---------- Factura de venta (pestaña aparte) ----------

// Trae al formulario de factura lo que ya este escrito en el de boleto.
document.getElementById('invPullTicketBtn').addEventListener('click', () => {
  const data = collectTicketData();
  const status = document.getElementById('invPullStatus');
  const traidos = [];

  const primerPasajero = data.passengers[0];
  if (primerPasajero) {
    document.getElementById('invBuyerName').value = primerPasajero;
    traidos.push('comprador');
  }

  if (data.ida.origin || data.ida.dest || data.bookingRef) {
    const firstRow = invItemsContainer.querySelector('.inv-item-row') || addInvItemRow();
    firstRow.querySelector('.inv-item-desc').value = buildInvoiceDescription(data);
    traidos.push('concepto a cobrar');
  }

  status.textContent = traidos.length
    ? `Listo: se trajo ${traidos.join(' y ')} desde el boleto. Revisa y ajusta lo que necesites.`
    : 'El formulario de boleto está vacío. Llénalo primero en la pestaña Boletos.';
});

document.getElementById('invoiceForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = e.target.querySelector('button[type="submit"]');
  const inv = collectInvoiceFields();
  const ticketData = collectTicketData();

  // El consecutivo se pide antes de dibujar el PDF, para que quede impreso.
  if (window.tomarNumeroFactura) {
    if (btn) { btn.disabled = true; btn.textContent = 'Generando…'; }
    try {
      inv.numero = await window.tomarNumeroFactura();
    } catch (err) {
      alert('No se pudo asignar el número consecutivo. Revisa tu conexión e intenta de nuevo.');
      if (btn) { btn.disabled = false; btn.textContent = 'Generar factura (PDF)'; }
      return;
    }
    if (btn) { btn.disabled = false; btn.textContent = 'Generar factura (PDF)'; }
    if (window.refrescarNumeracion) window.refrescarNumeracion();
  }

  generateInvoicePDF(ticketData, inv);

  if (window.saveFacturaToCloud) {
    window.saveFacturaToCloud({
      ...collectInvoiceRaw(),
      numero: inv.numero || '',
      comprador: inv.buyerName || ticketData.passengers[0] || '',
      total: invoiceTotal(inv),
      moneda: inv.currency,
    });
  }
});

// Valores crudos de la factura, para poder recargarla desde el historial.
function collectInvoiceRaw() {
  return {
    date: document.getElementById('invDate').value,
    buyerName: document.getElementById('invBuyerName').value.trim(),
    address: document.getElementById('invAddress').value.trim(),
    city: document.getElementById('invCity').value.trim(),
    state: document.getElementById('invState').value.trim(),
    country: document.getElementById('invCountry').value.trim(),
    zip: document.getElementById('invZip').value.trim(),
    paymentMethod: document.getElementById('invPaymentMethod').value,
    cardBrand: document.getElementById('invCardBrand').value,
    cardLast4: document.getElementById('invCardLast4').value.trim(),
    paymentOther: document.getElementById('invPaymentOther').value.trim(),
    currency: document.getElementById('invCurrency').value,
    items: Array.from(invItemsContainer.querySelectorAll('.inv-item-row')).map(row => ({
      description: row.querySelector('.inv-item-desc').value.trim(),
      qty: row.querySelector('.inv-item-qty').value,
      unitPrice: row.querySelector('.inv-item-price').value.trim(),
    })),
    taxLabel: document.getElementById('invTaxLabel').value.trim(),
    taxAmount: document.getElementById('invTaxAmount').value.trim(),
    notes: document.getElementById('invNotes').value.trim(),
  };
}

function invoiceTotal(inv) {
  const sub = (inv.items || []).reduce((acc, it) => acc + it.qty * it.unitPrice, 0);
  return sub + (inv.taxAmount || 0);
}

function paymentTextFromRaw(raw) {
  if (raw.paymentMethod === 'TARJETA') {
    const brandLabel = raw.cardBrand === 'OTRA' ? 'Tarjeta' : (raw.cardBrand || 'Tarjeta');
    return raw.cardLast4 ? `${brandLabel} terminada en ${raw.cardLast4}` : brandLabel;
  }
  if (raw.paymentMethod === 'OTRO') return raw.paymentOther || '';
  return PAYMENT_METHOD_LABELS[raw.paymentMethod] || '';
}

// Arma la factura desde lo guardado, sin tocar el formulario: asi volver a
// descargar una factura vieja no borra la que estes escribiendo.
function invoiceFieldsFromRaw(raw) {
  return {
    // Al reimprimir se conserva el numero original: no se toma uno nuevo.
    numero: raw.numero || '',
    date: formatDate(raw.date),
    buyerName: raw.buyerName || '',
    address: raw.address || '',
    city: raw.city || '',
    state: raw.state || '',
    country: raw.country || '',
    zip: raw.zip || '',
    payment: paymentTextFromRaw(raw),
    currency: raw.currency || 'USD',
    items: (raw.items || []).map((it) => ({
      description: it.description || '',
      qty: parseFloat(it.qty) || 1,
      unitPrice: parseMoney(it.unitPrice),
    })).filter((it) => it.description || it.unitPrice),
    taxLabel: raw.taxLabel || 'Impuesto',
    taxAmount: parseMoney(raw.taxAmount),
    notes: raw.notes || '',
    // Anular no borra: la factura se sigue pudiendo descargar, pero sale
    // sellada. Por eso el estado viaja hasta el PDF.
    anulada: !!raw.anulada,
    anuladaEn: raw.anuladaEn ? formatDate(String(raw.anuladaEn).slice(0, 10)) : '',
    motivoAnulacion: raw.motivoAnulacion || '',
  };
}

window.collectInvoiceFields = collectInvoiceFields;
window.generateInvoiceFromRaw = function (raw) {
  const comprador = raw.comprador || raw.buyerName || '';
  generateInvoicePDF({ passengers: comprador ? [comprador] : [] }, invoiceFieldsFromRaw(raw));
};

window.fillInvoiceForm = function fillInvoiceForm(raw) {
  document.getElementById('invDate').value = raw.date || '';
  document.getElementById('invBuyerName').value = raw.buyerName || '';
  document.getElementById('invAddress').value = raw.address || '';
  document.getElementById('invCity').value = raw.city || '';
  document.getElementById('invState').value = raw.state || '';
  document.getElementById('invCountry').value = raw.country || '';
  document.getElementById('invZip').value = raw.zip || '';
  invPaymentMethod.value = raw.paymentMethod || '';
  invPaymentMethod.dispatchEvent(new Event('change'));
  document.getElementById('invCardBrand').value = raw.cardBrand || '';
  document.getElementById('invCardLast4').value = raw.cardLast4 || '';
  document.getElementById('invPaymentOther').value = raw.paymentOther || '';
  document.getElementById('invCurrency').value = raw.currency || 'USD';

  invItemsContainer.innerHTML = '';
  const items = (raw.items && raw.items.length) ? raw.items : [{}];
  items.forEach((it) => {
    const row = addInvItemRow();
    row.querySelector('.inv-item-desc').value = it.description || '';
    row.querySelector('.inv-item-qty').value = it.qty || 1;
    row.querySelector('.inv-item-price').value = it.unitPrice || '';
  });

  document.getElementById('invTaxLabel').value = raw.taxLabel || '';
  document.getElementById('invTaxAmount').value = raw.taxAmount || '';
  document.getElementById('invNotes').value = raw.notes || '';
};

// ---------- Cotización (texto para WhatsApp) ----------

// Las escalas de un tramo de la cotizacion. `prefijo` es "q" o "qReturn".
function leerEscalasPorId(prefijo) {
  const val = (id) => {
    const e = document.getElementById(id);
    return e ? String(e.value).trim() : '';
  };
  const escalas = [
    { lugar: val(`${prefijo}EscalaLugar`), tiempo: val(`${prefijo}EscalaTiempo`),
      aerolinea: val(`${prefijo}EscalaAerolinea`) },
    { lugar: val(`${prefijo}Escala2Lugar`), tiempo: val(`${prefijo}Escala2Tiempo`),
      aerolinea: val(`${prefijo}Escala2Aerolinea`) },
  ].filter((e) => e.lugar || e.tiempo);
  return escalas;
}

function collectQuoteFields() {
  return {
    clientName: document.getElementById('qClientName').value.trim(),
    tarifas: leerTarifas(),
    clientPhone: buildFullClientPhone(),
    clientEmail: document.getElementById('qClientEmail').value.trim(),
    airline: qAirlineSelect.value === 'OTRA'
      ? document.getElementById('qAirlineOther').value.trim()
      : qAirlineSelect.value,
    origin: document.getElementById('qOrigin').value,
    dest: document.getElementById('qDest').value,
    departDate: formatDate(document.getElementById('qDepartDate').value),
    departTime: formatTime(document.getElementById('qDepartTime').value),
    arriveTime: formatTime(document.getElementById('qArriveTime').value),
    returnDate: formatDate(document.getElementById('qReturnDate').value),
    returnDepartTime: formatTime(document.getElementById('qReturnDepartTime').value),
    returnArriveTime: formatTime(document.getElementById('qReturnArriveTime').value),
    returnMultidestino: qReturnMultidestino.checked,
    returnAirline: qReturnMultidestino.checked
      ? (qReturnAirlineSelect.value === 'OTRA'
        ? document.getElementById('qReturnAirlineOther').value.trim()
        : qReturnAirlineSelect.value)
      : '',
    returnOrigin: qReturnMultidestino.checked ? document.getElementById('qReturnOrigin').value : '',
    returnDest: qReturnMultidestino.checked ? document.getElementById('qReturnDest').value : '',
    tipoVuelo: (document.querySelector('.q-tipo:checked') || {}).value || 'DIRECTO',
    escalas: leerEscalasPorId('q'),
    escalaTiempo: document.getElementById('qEscalaTiempo').value.trim(),
    escalaLugar: document.getElementById('qEscalaLugar').value,
    returnTipoVuelo: (document.querySelector('.q-return-tipo:checked') || {}).value || 'DIRECTO',
    returnEscalas: leerEscalasPorId('qReturn'),
    returnEscalaTiempo: document.getElementById('qReturnEscalaTiempo').value.trim(),
    returnEscalaLugar: document.getElementById('qReturnEscalaLugar').value,
    luggage: leerEquipaje('qEq'),
    itineraryNotes: document.getElementById('qItineraryNotes').value.trim(),
    price: String(leerTarifas().total),
    currency: document.getElementById('qCurrency').value,
    validUntil: formatDate(document.getElementById('qValidUntil').value),
    conditions: document.getElementById('qConditions').value.trim(),
  };
}

// Descripcion de la escala de un tramo. Estaba repetida en tres sitios con la
// misma formula; ahora vive en un solo lugar.
// ---------- Tarifas por tipo de pasajero ----------
//
// Las aerolineas cobran distinto segun la edad, y antes solo habia un contador
// y un precio unico: no habia forma de decir "dos adultos y un nino a otro
// precio". El total se calcula aqui y no se escribe a mano, para que las
// partes y el total no puedan contradecirse.
const CATEGORIAS = [
  { clave: 'adultos', cantidad: 'qAdultos', precio: 'qPrecioAdulto', sub: 'qSubAdulto',
    uno: 'adulto', varios: 'adultos' },
  { clave: 'ninos', cantidad: 'qNinos', precio: 'qPrecioNino', sub: 'qSubNino',
    uno: 'niño', varios: 'niños' },
  { clave: 'infantes', cantidad: 'qInfantes', precio: 'qPrecioInfante', sub: 'qSubInfante',
    uno: 'infante', varios: 'infantes' },
];

function leerTarifas() {
  const moneda = document.getElementById('qCurrency').value;
  const filas = CATEGORIAS.map((c) => {
    const cantidad = Math.max(0, parseInt(document.getElementById(c.cantidad).value, 10) || 0);
    const precio = parseFloat(String(document.getElementById(c.precio).value).replace(',', '.')) || 0;
    return { ...c, cantidad, precio, subtotal: cantidad * precio };
  });
  return {
    moneda,
    filas,
    pasajeros: filas.reduce((a, f) => a + f.cantidad, 0),
    total: filas.reduce((a, f) => a + f.subtotal, 0),
  };
}

// "2 adultos y 1 nino", con singular y plural donde toca.
function resumenPasajeros(filas) {
  const partes = filas.filter((f) => f.cantidad > 0)
    .map((f) => `${f.cantidad} ${f.cantidad === 1 ? f.uno : f.varios}`);
  if (!partes.length) return 'Sin pasajeros';
  if (partes.length === 1) return partes[0];
  return `${partes.slice(0, -1).join(', ')} y ${partes[partes.length - 1]}`;
}

function pintarTarifas() {
  const t = leerTarifas();
  t.filas.forEach((f) => {
    document.getElementById(f.sub).textContent =
      f.cantidad && f.precio ? formatMoney(String(f.subtotal), t.moneda) : '—';
  });
  document.getElementById('qResumenPax').textContent = resumenPasajeros(t.filas);
  document.getElementById('qTotal').textContent =
    t.total ? formatMoney(String(t.total), t.moneda) : '—';
}

CATEGORIAS.forEach((c) => {
  [c.cantidad, c.precio].forEach((id) => {
    const campo = document.getElementById(id);
    if (campo) campo.addEventListener('input', pintarTarifas);
  });
});
document.getElementById('qCurrency').addEventListener('change', pintarTarifas);
pintarTarifas();

// Recibe el tramo entero -no los campos sueltos- porque con dos escalas ya no
// son dos datos sino una lista. `tramosDeVuelo` arma esa forma a partir del
// formulario.
function textoTipoVuelo(tramo) {
  return textoEscalasLargo(tramo);
}

function buildQuoteText(q) {
  const originAirport = findAirport(q.origin);
  const destAirport = findAirport(q.dest);
  const originLabel = originAirport ? `${originAirport.city} (${originAirport.code})` : q.origin;
  const destLabel = destAirport ? `${destAirport.city} (${destAirport.code})` : q.dest;

  const lines = [];
  const greeting = q.clientName
    ? `¡Buen día ${q.clientName}, nuestro próximo viajero Blue! 🙋‍♀️👋`
    : '¡Buen día, futuro viajero Blue! 🙋‍♀️👋';
  lines.push(greeting);
  lines.push('');
  lines.push('De acuerdo a lo conversado te envío la *COTIZACIÓN* de tu viaje:');
  lines.push('');
  if (originLabel || destLabel) lines.push(`✈️ Ruta: ${originLabel || '-'} → ${destLabel || '-'}`);
  if (q.airline) lines.push(`🛫 Aerolínea: ${q.airline}`);
  // Los tramos salen de `tramosDeVuelo`, que es quien sabe traducir los campos
  // del formulario -y su lista de escalas- a la forma del vuelo.
  const tramosQ = tramosDeVuelo(q);
  lines.push(`🔁 Tipo de vuelo: ${textoTipoVuelo(tramosQ[0])}`);
  lines.push(`📅 Fecha de ida: ${q.departDate || '-'}`);
  if (q.departTime || q.arriveTime) {
    lines.push(`🕐 Salida: ${q.departTime || '-'}   Llegada: ${q.arriveTime || '-'}`);
  }
  if (q.returnDate) {
    if (q.returnMultidestino && (q.returnOrigin || q.returnDest || q.returnAirline)) {
      const retOriginAirport = findAirport(q.returnOrigin);
      const retDestAirport = findAirport(q.returnDest);
      const retOriginLabel = retOriginAirport ? `${retOriginAirport.city} (${retOriginAirport.code})` : q.returnOrigin;
      const retDestLabel = retDestAirport ? `${retDestAirport.city} (${retDestAirport.code})` : q.returnDest;
      lines.push(`↩️ Ruta de regreso: ${retOriginLabel || '-'} → ${retDestLabel || '-'}`);
      if (q.returnAirline) lines.push(`🛫 Aerolínea de regreso: ${q.returnAirline}`);
    }
    lines.push(`📅 Fecha de regreso: ${q.returnDate}`);
    if (q.returnDepartTime || q.returnArriveTime) {
      lines.push(`🕐 Salida: ${q.returnDepartTime || '-'}   Llegada: ${q.returnArriveTime || '-'}`);
    }
    if (tramosQ[1]) lines.push(`🔁 Tipo de vuelo (regreso): ${textoTipoVuelo(tramosQ[1])}`);
  }
  const conPasajeros = q.tarifas.filas.filter((f) => f.cantidad > 0);
  if (conPasajeros.length === 1 && conPasajeros[0].clave === 'adultos') {
    // Todos adultos: no hace falta desglosar nada.
    const f = conPasajeros[0];
    lines.push(`👤 Pasajeros: ${f.cantidad} ${f.cantidad === 1 ? f.uno : f.varios}`
      + (f.precio ? ` × ${formatMoney(String(f.precio), q.currency)}` : ''));
  } else if (conPasajeros.length) {
    lines.push('👤 Pasajeros:');
    conPasajeros.forEach((f) => {
      lines.push(`   • ${f.cantidad} ${f.cantidad === 1 ? f.uno : f.varios}`
        + (f.precio
          ? ` × ${formatMoney(String(f.precio), q.currency)} = ${formatMoney(String(f.subtotal), q.currency)}`
          : ''));
    });
  }
  lines.push(`🎒 Equipaje: ${luggageSummary(q.luggage)}`);
  if (q.itineraryNotes) lines.push(`📝 ${q.itineraryNotes}`);
  lines.push('');
  lines.push(`💰 *Precio total: ${formatMoney(q.price, q.currency)}*`);
  if (q.validUntil) lines.push(`⏳ Cotización válida hasta: ${q.validUntil}`);
  if (q.conditions) {
    lines.push('');
    lines.push(q.conditions);
  }
  lines.push('');
  lines.push(
    'Si deseas realizar algún cambio de fecha con todo gusto quedo atenta ✍️, recuerda que las '
    + 'tarifas están sujetas a disponibilidad al momento de reservar. Cualquier inquietud con gusto, '
    + '¡muchas gracias! 🙂'
  );
  lines.push('');
  lines.push('*Blue Travel* · Agencia de Viajes');
  lines.push(`📱 ${AGENCY_WHATSAPP}   ✉️ ${AGENCY_EMAIL}`);

  return lines.join('\n');
}

const qOutputCard = document.getElementById('qOutputCard');
const qOutputText = document.getElementById('qOutputText');

document.getElementById('quoteForm').addEventListener('submit', (e) => {
  e.preventDefault();
  qOutputText.value = buildQuoteText(collectQuoteFields());
  qOutputCard.classList.remove('hidden');
  qOutputCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
});

// El cliente acepto: se pasa a la tarjeta de cobro de Inicio con su nombre,
// su telefono y el viaje. El monto lo escribe quien cobra.
document.getElementById('qCobrarBtn').addEventListener('click', () => {
  const q = collectQuoteFields();
  const ruta = [q.origin, q.dest].filter(Boolean).join('-');
  const concepto = ['Boleto', ruta, q.departDate].filter(Boolean).join(' ');
  if (window.prepararCobro) {
    window.prepararCobro({ clienteNombre: q.clientName, telefono: q.clientPhone, concepto });
  }
});

document.getElementById('qCopyBtn').addEventListener('click', () => {
  const btn = document.getElementById('qCopyBtn');
  const done = () => {
    const original = '📋 Copiar';
    btn.textContent = '✅ Copiado';
    setTimeout(() => { btn.textContent = original; }, 1500);
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(qOutputText.value).then(done).catch(() => {
      qOutputText.select();
      document.execCommand('copy');
      done();
    });
  } else {
    qOutputText.select();
    document.execCommand('copy');
    done();
  }
});

// ---------- Cotización (imagen para WhatsApp) ----------

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

const MESES_LARGOS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS_LARGOS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

// "15/10/2026" -> "miércoles 15 de octubre". El dia de la semana importa: es lo
// primero que el viajero contrasta con su calendario.
//
// Se arma con `new Date(a, m, d)` -en hora local- y no con la cadena completa,
// porque `new Date('2026-10-15')` se interpreta en UTC y en Colombia devuelve
// el dia anterior.
function fechaEnPalabras(texto) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(texto || '');
  if (!m) return texto || '';
  const dia = Number(m[1]);
  const mes = Number(m[2]);
  const anio = Number(m[3]);
  const f = new Date(anio, mes - 1, dia);
  return `${DIAS_LARGOS[f.getDay()]} ${dia} de ${MESES_LARGOS[mes - 1]}`;
}

// ---------- Escalas ----------
//
// Un vuelo puede tener ninguna, una o dos escalas. Antes solo cabia una, en dos
// campos sueltos -`escalaLugar` y `escalaTiempo`- repetidos por tramo. Un
// IAD→SAL via Panama y San Jose no se podia cotizar completo.
//
// La forma buena es una lista, y `escalasDe` es el unico sitio que la arma.
// Entiende las dos: los boletos ya guardados traen los campos sueltos y no hay
// que migrarlos, porque aqui se convierten al vuelo.
//
// `tipo` sigue siendo DIRECTO/ESCALA a proposito: cuantas escalas hay lo dice
// la lista, no el tipo. Asi las comprobaciones de `tipo === 'ESCALA'` que ya
// estaban repartidas por el codigo siguen siendo ciertas con una o con dos.
function escalasDe(f) {
  if (!f) return [];
  if (f.tipo !== 'ESCALA') return [];

  const lista = Array.isArray(f.escalas) ? f.escalas : [
    { lugar: f.escalaLugar, tiempo: f.escalaTiempo },
  ];

  return lista
    .map((e) => ({
      lugar: (e && e.lugar) || '',
      tiempo: (e && e.tiempo) || '',
      // Con que aerolinea SIGUE el viaje desde esta escala. Un vuelo con dos
      // escalas son tres tramos, y la aerolinea puede cambiar en cualquiera:
      // vacio significa que continua con la misma del tramo.
      aerolinea: (e && e.aerolinea) || '',
    }))
    .filter((e) => e.lugar || e.tiempo);
}

// Las aerolineas que intervienen en un tramo, en orden y sin repetir seguidas.
// Con "AVIANCA" de base y un cambio a "COPA" en la segunda escala devuelve
// ['AVIANCA', 'COPA']: es lo que hay que mostrar donde antes cabia una sola.
function aerolineasDe(f) {
  const cadena = [];
  const añadir = (nombre) => {
    const limpio = String(nombre || '').trim();
    if (limpio && limpio !== cadena[cadena.length - 1]) cadena.push(limpio);
  };
  añadir(f && f.airline);
  escalasDe(f).forEach((e) => añadir(e.aerolinea));
  return cadena;
}

// "1h 30m" a partir de "01:30". Vacio si no hay hora que leer.
function duracionEscala(tiempo) {
  const m = /^(\d{1,2}):?(\d{2})$/.exec(tiempo || '');
  if (!m) return '';
  const h = Number(m[1]);
  const min = Number(m[2]);
  return (h ? `${h}h` : '') + (min ? `${h ? ' ' : ''}${min}m` : '');
}

function ciudadDeEscala(lugar) {
  const a = findAirport(lugar);
  return a ? a.city : (lugar || '');
}

// La escala, dicha corto. En el mensaje escrito cabe "BOG - Bogotá, Colombia ·
// 01:30 hrs", pero en la imagen ese texto va apretado entre las dos horas y las
// toca. Aqui basta la ciudad y la duracion en lenguaje normal.
//
// Con dos escalas se nombran las dos: cual es la segunda ciudad es justo lo que
// el pasajero necesita saber para no perderse en el aeropuerto.
function textoEscalaCorta(lugar, tiempo) {
  const donde = ciudadDeEscala(lugar);
  const cuanto = duracionEscala(tiempo);
  if (!donde) return cuanto ? `Escala de ${cuanto}` : 'Con escala';
  return `Escala en ${donde}${cuanto ? ` · ${cuanto}` : ''}`;
}

// El texto corto de un tramo completo, ya con una o dos escalas.
function textoEscalasCorto(f) {
  const escalas = escalasDe(f);
  if (!escalas.length) return 'Vuelo directo';
  if (escalas.length === 1) return textoEscalaCorta(escalas[0].lugar, escalas[0].tiempo);

  // Dos: "Escalas en Panamá y San José". Las duraciones se dejan fuera porque
  // el renglon va entre las dos horas del pasabordo y no caben; van completas
  // en el mensaje escrito y en el detalle del documento.
  const ciudades = escalas.map((e) => ciudadDeEscala(e.lugar)).filter(Boolean);
  if (ciudades.length < 2) return `${escalas.length} escalas`;
  return `Escalas en ${ciudades.join(' y ')}`;
}

// El texto largo, para donde si hay sitio: mensaje de WhatsApp y detalle.
//
// Con UNA escala dice exactamente lo mismo de siempre, palabra por palabra. Es
// el texto que ya se le manda a los clientes y no habia razon para moverlo: lo
// que faltaba era el caso de dos, no una redaccion nueva.
function textoEscalasLargo(f) {
  const escalas = escalasDe(f);
  if (!escalas.length) return 'Directo';

  const describir = (e) => {
    const aeropuerto = e.lugar
      ? airportLabel(findAirport(e.lugar) || { code: e.lugar, city: '', country: '' })
      : '-';
    // El cambio de aerolinea se dice aqui, pegado a la escala donde ocurre: es
    // el dato que el pasajero necesita para saber en que mostrador presentarse.
    const sigue = e.aerolinea ? `, y desde ahí con ${e.aerolinea}` : '';
    return `${aeropuerto}${e.tiempo ? ' · ' + e.tiempo + ' hrs' : ''}${sigue}`;
  };

  if (escalas.length === 1) return `Con escala en ${describir(escalas[0])}`;
  return `Con ${escalas.length} escalas: ${escalas.map(describir).join(' y luego ')}`;
}

// Un tramo del viaje dibujado como un pasabordo: los dos codigos grandes con su
// hora debajo, y en el medio la linea del vuelo con la escala escrita encima.
// Asi se lee de un vistazo, que es como se mira una imagen en WhatsApp.
function dibujarTramo(ctx, W, y, datos) {
  const alto = 210;
  const x = 60;
  const ancho = W - 120;
  const pad = 38;
  const izq = x + pad;
  const der = x + ancho - pad;
  const centro = x + ancho / 2;

  ctx.fillStyle = '#f1f7fb';
  roundRectPath(ctx, x, y, ancho, alto, 20);
  ctx.fill();
  ctx.fillStyle = '#126f99';
  roundRectPath(ctx, x, y, 8, alto, 4);
  ctx.fill();

  // Encabezado del tramo: IDA · AVIANCA  ...  miércoles 15 de octubre
  //
  // La fecha va al otro extremo del mismo renglon. Con una sola aerolinea
  // sobraba sitio, pero "IDA · AVIANCA + COPA AIRLINES" se le montaba encima,
  // asi que se mide contra lo que la fecha deja libre y se recorta si hace falta.
  ctx.textAlign = 'right';
  ctx.font = '25px Arial, sans-serif';
  ctx.fillStyle = '#5b6b78';
  ctx.fillText(datos.fecha, der, y + 48);
  const anchoFecha = ctx.measureText(datos.fecha || '').width;

  ctx.textAlign = 'left';
  ctx.font = 'bold 25px Arial, sans-serif';
  ctx.fillStyle = '#126f99';
  let encabezado = datos.titulo + (datos.aerolinea ? ` · ${datos.aerolinea}` : '');
  const libre = (der - anchoFecha - 24) - izq;

  // Primero se baja un punto la letra y solo despues se corta, que es lo mismo
  // que hace la linea de escalas. De las 756 parejas posibles del catalogo, 18
  // no caben a 25px y TODAS caben a 21: bajando el tamaño no se pierde el
  // nombre de la segunda aerolinea, que es justo el dato nuevo.
  if (ctx.measureText(encabezado).width > libre) {
    ctx.font = 'bold 21px Arial, sans-serif';
    while (encabezado.length > 4 && ctx.measureText(`${encabezado}…`).width > libre) {
      encabezado = encabezado.slice(0, -1);
    }
    if (encabezado !== datos.titulo + (datos.aerolinea ? ` · ${datos.aerolinea}` : '')) {
      encabezado += '…';
    }
  }
  ctx.fillText(encabezado, izq, y + 48);

  // Los codigos de aeropuerto, que es el dato que el viajero busca primero.
  ctx.font = 'bold 52px Arial, sans-serif';
  ctx.fillStyle = '#033c69';
  ctx.textAlign = 'left';
  ctx.fillText(datos.origen, izq, y + 126);
  ctx.textAlign = 'right';
  ctx.fillText(datos.destino, der, y + 126);

  // La linea del vuelo. Punteada porque sugiere trayecto sin competir con el
  // texto; el avion va encima, tapando el tramo del medio.
  ctx.save();
  ctx.strokeStyle = '#9dc0d4';
  ctx.lineWidth = 3;
  ctx.setLineDash([6, 9]);
  ctx.beginPath();
  ctx.moveTo(centro - 150, y + 110);
  ctx.lineTo(centro + 150, y + 110);
  ctx.stroke();
  ctx.restore();
  ctx.textAlign = 'center';
  ctx.font = '38px Arial, sans-serif';
  ctx.fillText('✈️', centro, y + 124);

  // Las horas, cada una bajo su aeropuerto.
  ctx.font = '29px Arial, sans-serif';
  ctx.fillStyle = '#4a4a4a';
  const hSalida = datos.salida || '-';
  const hLlegada = datos.llegada || '-';
  ctx.textAlign = 'left';
  ctx.fillText(hSalida, izq, y + 172);
  const anchoSalida = ctx.measureText(hSalida).width;
  ctx.textAlign = 'right';
  ctx.fillText(hLlegada, der, y + 172);
  const anchoLlegada = ctx.measureText(hLlegada).width;

  // La escala en el medio: si es directo tambien se dice, porque la ausencia de
  // escala es justo lo que el cliente quiere confirmar.
  //
  // El hueco se mide contra las horas ya dibujadas. Si el nombre de la ciudad no
  // cabe se baja un punto la letra, y si aun asi no cabe se corta: preferible a
  // que el texto se monte sobre la hora, que es lo que pasaba.
  const texto = datos.escala || 'Vuelo directo';
  const hueco = (der - anchoLlegada) - (izq + anchoSalida) - 48;
  ctx.textAlign = 'center';
  ctx.fillStyle = datos.escala ? '#8a5a00' : '#5b6b78';
  ctx.font = '24px Arial, sans-serif';
  let visible = texto;
  if (ctx.measureText(visible).width > hueco) {
    ctx.font = '21px Arial, sans-serif';
    while (visible.length > 4 && ctx.measureText(visible + '…').width > hueco) {
      visible = visible.slice(0, -1);
    }
    if (visible !== texto) visible += '…';
  }
  ctx.fillText(visible, centro, y + 170);

  return alto;
}

function drawQuoteImageCard(q) {
  return new Promise((resolve) => {
    const W = 1080;
    // Se dibuja sobre un lienzo holgado y al final se recorta a lo que se uso:
    // una cotizacion solo de ida no tiene por que dejar un vacio abajo.
    const MAX = 2400;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = MAX;
    const ctx = canvas.getContext('2d');

    const build = (logoImg) => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, W, MAX);

      const finCabecera = cabeceraMarcaCanvas(ctx, {
        ancho: W, titulo: 'COTIZACIÓN', subtitulo: 'DE VIAJE', logo: logoImg,
      });

      let y = finCabecera + 75;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#033c69';
      ctx.font = 'bold 42px Arial, sans-serif';
      ctx.fillText(q.clientName ? `¡Hola ${q.clientName}! 👋` : '¡Hola! 👋', 60, y);
      y += 80;

      const originAirport = findAirport(q.origin);
      const destAirport = findAirport(q.dest);
      const originCode = q.origin || '---';
      const destCode = q.dest || '---';
      ctx.fillStyle = '#126f99';
      ctx.font = 'bold 62px Arial, sans-serif';
      ctx.fillText(`${originCode}  ✈️  ${destCode}`, 60, y);
      y += 48;
      ctx.font = '27px Arial, sans-serif';
      ctx.fillStyle = '#4a4a4a';
      const routeSub = `${originAirport ? originAirport.city + ', ' + originAirport.country : ''} → ${destAirport ? destAirport.city + ', ' + destAirport.country : ''}`;
      ctx.fillText(routeSub, 60, y);
      y += 45;

      ctx.strokeStyle = '#e0e0e0';
      ctx.beginPath();
      ctx.moveTo(60, y);
      ctx.lineTo(W - 60, y);
      ctx.stroke();
      y += 55;

      // El itinerario, un bloque por tramo. Antes eran seis renglones sueltos
      // -fecha, horario y tipo de vuelo de cada trayecto, intercalados- y no se
      // entendia cual dato era de la ida y cual del regreso.
      //
      // Los tramos los arma `tramosDeVuelo`, el mismo que usa la reserva: antes
      // esta traduccion estaba escrita aqui tambien -con su propia copia de la
      // regla de multidestino- y las dos imagenes podian separarse.
      tramosDeVuelo(q).forEach((t) => {
        y += dibujarTramo(ctx, W, y, {
          titulo: t.titulo,
          aerolinea: aerolineasDe(t).join(' + ') || t.airline,
          fecha: fechaEnPalabras(t.fechaSalida),
          origen: t.origin,
          destino: t.dest,
          salida: t.horaSalida,
          llegada: t.horaLlegada,
          escala: t.tipo === 'ESCALA' ? textoEscalasCorto(t) : '',
        }) + 26;
      });
      y += 24;

      // La columna del valor se calcula midiendo las etiquetas que de verdad se
      // van a escribir. Antes estaba fija en x=340 y "Tipo de vuelo (regreso)"
      // medía 320px sobre 280 disponibles: se montaba encima del valor.
      const filas = [];
      const conPax = q.tarifas.filas.filter((f) => f.cantidad > 0);
      if (conPax.length === 1 && conPax[0].clave === 'adultos') {
        const f = conPax[0];
        filas.push(['Pasajeros', `${f.cantidad} ${f.cantidad === 1 ? f.uno : f.varios}`
          + (f.precio ? `  ×  ${formatMoney(String(f.precio), q.currency)}` : '')]);
      } else {
        conPax.forEach((f, i) => {
          filas.push([i === 0 ? 'Pasajeros' : '',
            `${f.cantidad} ${f.cantidad === 1 ? f.uno : f.varios}`
            + (f.precio
              ? `  ×  ${formatMoney(String(f.precio), q.currency)}  =  ${formatMoney(String(f.subtotal), q.currency)}`
              : '')]);
        });
      }
      filas.push(['Equipaje', luggageSummary(q.luggage)]);

      ctx.font = 'bold 29px Arial, sans-serif';
      const anchoEtiqueta = filas.reduce((max, [label]) =>
        Math.max(max, ctx.measureText(label).width), 0);
      const valorX = 60 + Math.ceil(anchoEtiqueta) + 40;

      filas.forEach(([label, value]) => {
        ctx.textAlign = 'left';
        ctx.font = 'bold 29px Arial, sans-serif';
        ctx.fillStyle = '#126f99';
        ctx.fillText(label, 60, y);
        ctx.font = '29px Arial, sans-serif';
        ctx.fillStyle = '#4a4a4a';
        const lines = wrapCanvasText(ctx, value, W - 60 - valorX);
        lines.forEach((line, i) => ctx.fillText(line, valorX, y + i * 36));
        y += Math.max(36, lines.length * 36) + 18;
      });
      y += 15;

      const boxH = 160;
      ctx.fillStyle = '#033c69';
      roundRectPath(ctx, 60, y, W - 120, boxH, 20);
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#cfe3ee';
      ctx.font = '28px Arial, sans-serif';
      ctx.fillText('PRECIO TOTAL', W / 2, y + 50);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 60px Arial, sans-serif';
      ctx.fillText(formatMoney(q.price, q.currency), W / 2, y + 122);
      y += boxH + 40;

      ctx.textAlign = 'left';
      if (q.validUntil) {
        ctx.font = '27px Arial, sans-serif';
        ctx.fillStyle = '#4a4a4a';
        ctx.fillText(`⏳ Cotización válida hasta: ${q.validUntil}`, 60, y);
        y += 20;
      }

      // Recorte final: el alto sale del contenido, no de un numero fijo.
      const footerH = 110;
      const H = Math.min(MAX, y + 50 + footerH);
      const final = document.createElement('canvas');
      final.width = W;
      final.height = H;
      const fx = final.getContext('2d');
      fx.fillStyle = '#ffffff';
      fx.fillRect(0, 0, W, H);
      fx.drawImage(canvas, 0, 0, W, H - footerH, 0, 0, W, H - footerH);

      pieMarcaCanvas(fx, { ancho: W, alto: H });

      resolve(final);
    };

    const img = new Image();
    img.onload = () => build(img);
    img.onerror = () => build(null);
    img.src = typeof LOGO_WHITE_BASE64 !== 'undefined' ? LOGO_WHITE_BASE64 : LOGO_BLUE_BASE64;
  });
}

function wrapCanvasText(ctx, text, maxWidth) {
  const words = String(text).split(' ');
  const lines = [];
  let current = '';
  words.forEach(word => {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  });
  if (current) lines.push(current);
  return lines.length ? lines : [''];
}

const qImageCard = document.getElementById('qImageCard');
const qImagePreview = document.getElementById('qImagePreview');
let qLastCanvas = null;

document.getElementById('qGenerateImageBtn').addEventListener('click', async () => {
  const canvas = await drawQuoteImageCard(collectQuoteFields());
  qLastCanvas = canvas;
  qImagePreview.src = canvas.toDataURL('image/png');
  qImageCard.classList.remove('hidden');
  qImageCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
});

document.getElementById('qDownloadImageBtn').addEventListener('click', () => {
  if (!qLastCanvas) return;
  const clientName = document.getElementById('qClientName').value.trim() || 'blue-travel';
  const safeName = clientName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  const a = document.createElement('a');
  a.href = qLastCanvas.toDataURL('image/png');
  a.download = nombreArchivo('cotizacion-vuelo', [safeName], 'png');
  document.body.appendChild(a);
  a.click();
  a.remove();
});

document.getElementById('qCopyImageBtn').addEventListener('click', async () => {
  const btn = document.getElementById('qCopyImageBtn');
  if (!qLastCanvas) return;
  // Guardar el contenido real: si se restaura un texto fijo, el icono del
  // boton desaparece para siempre.
  const original = btn.innerHTML;
  try {
    const blob = await new Promise(resolve => qLastCanvas.toBlob(resolve, 'image/png'));
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    btn.innerHTML = window.icono('check', 'ic-izq') + 'Copiada';
  } catch (e) {
    btn.innerHTML = window.icono('alerta', 'ic-izq') + 'Usa Descargar';
  }
  setTimeout(() => { btn.innerHTML = original; }, 2000);
});

// ---------- Reserva confirmada ----------
//
// Entre cotizar y emitir el boleto no habia nada. El cliente decia que si y se
// quedaba sin un papel que dijera que su viaje estaba tomado: la cotizacion ya
// no servia -es una oferta con vigencia- y el boleto todavia no existia.
//
// Va sin codigo de reserva y sin fecha limite de pago a proposito: el codigo
// llega despues, con el boleto, y el plazo se habla, no se imprime.
//
// Se arma con los datos de la cotizacion que ya estan en pantalla mas, si se
// quieren, los nombres de quienes viajan.

function leerPasajerosReserva() {
  return document.getElementById('qReservaPasajeros').value
    .split('\n')
    .map((n) => n.trim())
    .filter(Boolean);
}

// Quienes viajan, en palabras. Con los nombres escritos se listan; sin ellos
// se dice cuantos son, que es lo unico que la cotizacion sabe.
function quienesViajan(q, nombres) {
  if (nombres.length) return nombres;
  const conPax = q.tarifas.filas.filter((f) => f.cantidad > 0);
  if (!conPax.length) return [];
  const partes = conPax.map((f) => `${f.cantidad} ${f.cantidad === 1 ? f.uno : f.varios}`);
  // "2 adultos, 1 niño y 1 infante" se lee mejor que con comas hasta el final.
  const texto = partes.length > 1
    ? `${partes.slice(0, -1).join(', ')} y ${partes[partes.length - 1]}`
    : partes[0];
  return [texto];
}

function collectReservaFields() {
  const q = collectQuoteFields();
  return { ...q, pasajeros: leerPasajerosReserva() };
}

// El tramo de ida y el de regreso con la forma que esperan `dibujarTramo`,
// `drawFlightCard` y los textos de escalas. El formulario los guarda con otros
// nombres -`tipoVuelo`, `returnEscalaLugar`- asi que la traduccion vive aqui y
// no repartida por cada dibujo.
//
// Lo usan la reserva, el texto de la cotizacion y el de paquetes: es el unico
// sitio donde se sabe que "returnEscalaLugar" es la escala del regreso.
function tramosDeVuelo(q) {
  const tramos = [{
    titulo: 'IDA',
    airline: q.airline,
    fechaSalida: q.departDate,
    origin: q.origin || '---',
    dest: q.dest || '---',
    horaSalida: q.departTime,
    horaLlegada: q.arriveTime,
    tipo: q.tipoVuelo,
    escalas: q.escalas,
    escalaLugar: q.escalaLugar,
    escalaTiempo: q.escalaTiempo,
  }];

  if (q.returnDate) {
    // En multidestino el regreso sale de otra ciudad, no necesariamente de
    // donde aterrizo la ida.
    const multi = q.returnMultidestino && (q.returnOrigin || q.returnDest);
    tramos.push({
      titulo: 'REGRESO',
      airline: q.returnAirline || q.airline,
      fechaSalida: q.returnDate,
      origin: (multi ? q.returnOrigin : q.dest) || '---',
      dest: (multi ? q.returnDest : q.origin) || '---',
      horaSalida: q.returnDepartTime,
      horaLlegada: q.returnArriveTime,
      tipo: q.returnTipoVuelo,
      escalas: q.returnEscalas,
      escalaLugar: q.returnEscalaLugar,
      escalaTiempo: q.returnEscalaTiempo,
    });
  }
  return tramos;
}

// El aviso que de verdad importa en este momento del proceso. La ventana para
// corregir un nombre es de 24 horas desde la emision, y los nombres los
// digitamos nosotros: que el cliente los revise AHORA, antes de emitir, es mas
// barato que corregirlos despues.
const AVISO_NOMBRES = 'Revisa que los nombres estén escritos igual que en el '
  + 'pasaporte. Si algo no coincide, avísanos antes de que emitamos los boletos.';

function drawReservaImageCard(r) {
  return new Promise((resolve) => {
    const W = 1080;
    const MAX = 2600;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = MAX;
    const ctx = canvas.getContext('2d');

    const build = (logoImg) => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, W, MAX);

      const finCabecera = cabeceraMarcaCanvas(ctx, {
        ancho: W, titulo: 'RESERVA', subtitulo: 'CONFIRMADA', logo: logoImg,
      });

      let y = finCabecera + 75;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#033c69';
      ctx.font = 'bold 42px Arial, sans-serif';
      ctx.fillText(r.clientName ? `¡Listo, ${r.clientName}! 🎉` : '¡Listo! 🎉', 60, y);
      y += 52;
      ctx.font = '29px Arial, sans-serif';
      ctx.fillStyle = '#4a4a4a';
      ctx.fillText('Tu viaje quedó reservado. Estos son los datos:', 60, y);
      y += 70;

      const originAirport = findAirport(r.origin);
      const destAirport = findAirport(r.dest);
      ctx.fillStyle = '#126f99';
      ctx.font = 'bold 62px Arial, sans-serif';
      ctx.fillText(`${r.origin || '---'}  ✈️  ${r.dest || '---'}`, 60, y);
      y += 48;
      ctx.font = '27px Arial, sans-serif';
      ctx.fillStyle = '#4a4a4a';
      ctx.fillText(
        `${originAirport ? originAirport.city + ', ' + originAirport.country : ''} → `
        + `${destAirport ? destAirport.city + ', ' + destAirport.country : ''}`, 60, y);
      y += 45;

      ctx.strokeStyle = '#e0e0e0';
      ctx.beginPath();
      ctx.moveTo(60, y);
      ctx.lineTo(W - 60, y);
      ctx.stroke();
      y += 55;

      tramosDeVuelo(r).forEach((t) => {
        y += dibujarTramo(ctx, W, y, {
          titulo: t.titulo,
          aerolinea: aerolineasDe(t).join(' + ') || t.airline,
          fecha: fechaEnPalabras(t.fechaSalida),
          origen: t.origin,
          destino: t.dest,
          salida: t.horaSalida,
          llegada: t.horaLlegada,
          escala: t.tipo === 'ESCALA' ? textoEscalasCorto(t) : '',
        }) + 26;
      });
      y += 24;

      // Quienes viajan y que equipaje llevan, con la misma retícula de la
      // cotizacion: la columna del valor sale de medir las etiquetas.
      const viajan = quienesViajan(r, r.pasajeros);
      const filas = [];
      viajan.forEach((quien, i) => filas.push([i === 0 ? 'Viajan' : '', quien]));
      filas.push(['Equipaje', luggageSummary(r.luggage)]);
      if (r.itineraryNotes) filas.push(['Incluye', r.itineraryNotes]);

      ctx.font = 'bold 29px Arial, sans-serif';
      const anchoEtiqueta = filas.reduce((max, [label]) =>
        Math.max(max, ctx.measureText(label).width), 0);
      const valorX = 60 + Math.ceil(anchoEtiqueta) + 40;

      filas.forEach(([label, value]) => {
        ctx.textAlign = 'left';
        ctx.font = 'bold 29px Arial, sans-serif';
        ctx.fillStyle = '#126f99';
        ctx.fillText(label, 60, y);
        ctx.font = '29px Arial, sans-serif';
        ctx.fillStyle = '#4a4a4a';
        const lines = wrapCanvasText(ctx, value, W - 60 - valorX);
        lines.forEach((line, i) => ctx.fillText(line, valorX, y + i * 36));
        y += Math.max(36, lines.length * 36) + 18;
      });
      y += 15;

      const boxH = 160;
      ctx.fillStyle = '#033c69';
      roundRectPath(ctx, 60, y, W - 120, boxH, 20);
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#cfe3ee';
      ctx.font = '28px Arial, sans-serif';
      ctx.fillText('VALOR TOTAL', W / 2, y + 50);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 60px Arial, sans-serif';
      ctx.fillText(formatMoney(r.price, r.currency), W / 2, y + 122);
      y += boxH + 45;

      // El aviso de los nombres solo tiene sentido si hay nombres escritos.
      ctx.textAlign = 'left';
      if (r.pasajeros.length) {
        ctx.font = '26px Arial, sans-serif';
        ctx.fillStyle = '#8a5a08';
        const lineas = wrapCanvasText(ctx, `⚠️ ${AVISO_NOMBRES}`, W - 120);
        lineas.forEach((linea, i) => ctx.fillText(linea, 60, y + i * 34));
        y += lineas.length * 34;
      }

      const footerH = 110;
      const H = Math.min(MAX, y + 50 + footerH);
      const final = document.createElement('canvas');
      final.width = W;
      final.height = H;
      const fx = final.getContext('2d');
      fx.fillStyle = '#ffffff';
      fx.fillRect(0, 0, W, H);
      fx.drawImage(canvas, 0, 0, W, H - footerH, 0, 0, W, H - footerH);
      pieMarcaCanvas(fx, { ancho: W, alto: H });
      resolve(final);
    };

    const img = new Image();
    img.onload = () => build(img);
    img.onerror = () => build(null);
    img.src = typeof LOGO_WHITE_BASE64 !== 'undefined' ? LOGO_WHITE_BASE64 : LOGO_BLUE_BASE64;
  });
}

// El PDF usa el mismo pasabordo del boleto, no un diseño propio: quien recibe
// primero la reserva y despues el boleto tiene que reconocer la misma casa.
function generateReservaPDF(r) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });

  let y = cabeceraMarcaPDF(doc, {
    titulo: 'RESERVA',
    lineas: [
      { texto: 'Confirmación de reserva', y: 17, tam: 9 },
      { texto: fechaEnPalabras(hoyDDMMAAAA()) || '', y: 22, tam: 8 },
    ],
  });

  function ensureSpace(needed) {
    if (y + needed > PAGE_H - 20) { doc.addPage(); y = 20; }
  }

  ensureSpace(14);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(...PRIMARY);
  doc.text(r.clientName ? `¡Listo, ${r.clientName}!` : '¡Listo!', MARGIN, y);
  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(...GRAY);
  doc.text('Tu viaje quedó reservado. Estos son los datos.', MARGIN, y);
  y += 10;

  tramosDeVuelo(r).forEach((t) => {
    y = drawFlightCard(doc, y, t.titulo, t, ensureSpace);
  });

  y += 2;
  y = sectionTitle(doc, y, 'VIAJAN');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(...TEXT);
  quienesViajan(r, r.pasajeros).forEach((quien) => {
    ensureSpace(7);
    doc.text(quien, MARGIN, y);
    y += 5.5;
  });
  y += 5;

  ensureSpace(14);
  y = sectionTitle(doc, y, 'EQUIPAJE');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(...TEXT);
  doc.text(luggageSummary(r.luggage), MARGIN, y);
  y += 10;

  if (r.itineraryNotes) {
    ensureSpace(14);
    y = sectionTitle(doc, y, 'INCLUYE');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(...TEXT);
    doc.splitTextToSize(r.itineraryNotes, PAGE_W - MARGIN * 2).forEach((linea) => {
      ensureSpace(6);
      doc.text(linea, MARGIN, y);
      y += 5;
    });
    y += 5;
  }

  // El total, en la misma caja azul que cierra los otros documentos.
  ensureSpace(24);
  doc.setFillColor(...PRIMARY);
  doc.roundedRect(MARGIN, y, PAGE_W - MARGIN * 2, 18, 2, 2, 'F');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(207, 227, 238);
  doc.text('VALOR TOTAL', MARGIN + 6, y + 7, { charSpace: 0.3 });
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(255, 255, 255);
  doc.text(formatMoney(r.price, r.currency), PAGE_W - MARGIN - 6, y + 12, { align: 'right' });
  y += 26;

  if (r.pasajeros.length) {
    ensureSpace(14);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(138, 90, 8);
    doc.splitTextToSize(AVISO_NOMBRES, PAGE_W - MARGIN * 2).forEach((linea) => {
      doc.text(linea, MARGIN, y);
      y += 4.5;
    });
  }

  doc.save(nombreArchivo('reserva', [r.clientName, `${r.origin}-${r.dest}`], 'pdf'));
}

function hoyDDMMAAAA() {
  const d = new Date();
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
}

let reservaUltimoCanvas = null;

document.getElementById('qReservaImagenBtn').addEventListener('click', async () => {
  const salida = document.getElementById('qReservaSalida');
  reservaUltimoCanvas = await drawReservaImageCard(collectReservaFields());
  document.getElementById('qReservaPreview').src = reservaUltimoCanvas.toDataURL('image/png');
  salida.classList.remove('hidden');
  salida.scrollIntoView({ behavior: 'smooth', block: 'start' });
});

document.getElementById('qReservaPdfBtn').addEventListener('click', () => {
  generateReservaPDF(collectReservaFields());
});

document.getElementById('qReservaDescargarBtn').addEventListener('click', () => {
  if (!reservaUltimoCanvas) return;
  const a = document.createElement('a');
  a.href = reservaUltimoCanvas.toDataURL('image/png');
  a.download = nombreArchivo('reserva',
    [document.getElementById('qClientName').value.trim()], 'png');
  document.body.appendChild(a);
  a.click();
  a.remove();
});

document.getElementById('qReservaCopiarBtn').addEventListener('click', async () => {
  const btn = document.getElementById('qReservaCopiarBtn');
  if (!reservaUltimoCanvas) return;
  const original = btn.innerHTML;
  try {
    const blob = await new Promise((res) => reservaUltimoCanvas.toBlob(res, 'image/png'));
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    btn.innerHTML = window.icono('check', 'ic-izq') + 'Copiada';
  } catch (e) {
    btn.innerHTML = window.icono('alerta', 'ic-izq') + 'Usa Descargar';
  }
  setTimeout(() => { btn.innerHTML = original; }, 2000);
});

// ---------- Navegación ----------

(function () {
  const sidebar = document.getElementById('sidebar');
  const velo = document.getElementById('sidebarVelo');
  const menuBtn = document.getElementById('menuBtn');
  const titulo = document.getElementById('seccionTitulo');
  const desc = document.getElementById('seccionDesc');
  const plegarBtn = document.getElementById('plegarBtn');

  function nombreDeModulo(btn) {
    // Las subsecciones del menu llevan un nombre corto ("Vendidos") que solo
    // se entiende debajo de su padre; arriba va el completo.
    if (btn.dataset.titulo) return btn.dataset.titulo;
    const etiqueta = btn.querySelector('span:not(.nav-conteo)');
    return (etiqueta ? etiqueta.textContent : btn.textContent).trim();
  }

  // ---------- Plegar la barra ----------
  //
  // En pantalla ancha la barra ocupa 244px fijos. Plegada baja a 68 y devuelve
  // 176px al contenido, que es donde de verdad se trabaja: las tablas de
  // ventas y el historial se ven mucho mejor.
  //
  // No se esconde del todo a proposito. Esconderla devolveria los 244 pero
  // obligaria a abrirla para cada cambio de modulo; el riel de iconos mantiene
  // la navegacion en un clic.

  const RECUERDO = 'blue.barraPlegada';

  function leerRecuerdo() {
    // En ventana privada de Safari leer localStorage lanza excepcion.
    try { return localStorage.getItem(RECUERDO) === '1'; } catch (e) { return false; }
  }

  function guardarRecuerdo(plegada) {
    try { localStorage.setItem(RECUERDO, plegada ? '1' : '0'); } catch (e) { /* sin memoria */ }
  }

  function aplicarPlegado(plegada) {
    document.body.classList.toggle('barra-plegada', plegada);
    if (plegarBtn) {
      plegarBtn.setAttribute('aria-expanded', String(!plegada));
      plegarBtn.title = (plegada ? 'Desplegar' : 'Plegar') + ' el panel (Ctrl+B)';
      plegarBtn.setAttribute('aria-label', (plegada ? 'Desplegar' : 'Plegar') + ' el panel lateral');
    }
    // Plegada solo se ve el icono, asi que el nombre pasa al tooltip. Estando
    // desplegada el nombre ya esta escrito y el tooltip solo estorbaria.
    document.querySelectorAll('.sidebar-nav .tab-btn').forEach((b) => {
      if (plegada) b.title = nombreDeModulo(b);
      else b.removeAttribute('title');
    });
  }

  aplicarPlegado(leerRecuerdo());

  if (plegarBtn) {
    plegarBtn.addEventListener('click', () => {
      const plegada = !document.body.classList.contains('barra-plegada');
      aplicarPlegado(plegada);
      guardarRecuerdo(plegada);
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'b' && e.key !== 'B') return;
    if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return;
    // Escribiendo en un campo, Ctrl+B mueve el cursor en Mac: no se secuestra.
    const foco = document.activeElement;
    if (foco && /^(INPUT|TEXTAREA|SELECT)$/.test(foco.tagName)) return;
    e.preventDefault();
    const plegada = !document.body.classList.contains('barra-plegada');
    aplicarPlegado(plegada);
    guardarRecuerdo(plegada);
  });

  // En movil la barra es un cajon que tapa el contenido: se cierra sola al
  // elegir modulo, al tocar fuera y con Escape.
  function cerrarMenu() {
    if (!sidebar || !sidebar.classList.contains('abierto')) return;
    sidebar.classList.remove('abierto');
    velo.hidden = true;
    menuBtn.setAttribute('aria-expanded', 'false');
  }

  if (menuBtn) {
    menuBtn.addEventListener('click', () => {
      const abierto = sidebar.classList.toggle('abierto');
      velo.hidden = !abierto;
      menuBtn.setAttribute('aria-expanded', String(abierto));
    });
  }
  if (velo) velo.addEventListener('click', cerrarMenu);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') cerrarMenu(); });

  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => {
        b.classList.remove('active');
        b.removeAttribute('aria-current');
      });
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.add('hidden'));
      btn.classList.add('active');
      btn.setAttribute('aria-current', 'page');
      document.getElementById(btn.dataset.tab).classList.remove('hidden');

      // El encabezado repite en que modulo estas: en la barra lateral el
      // nombre queda arriba a la izquierda, lejos de donde se trabaja.
      //
      // Se lee del span del nombre y no de btn.textContent, que arrastra el
      // numerito del contador: "Proximos viajes" salia como "Proximos viajes3"
      // cuando habia viajes pendientes.
      if (titulo) titulo.textContent = nombreDeModulo(btn);
      if (desc) desc.textContent = btn.dataset.desc || '';

      cerrarMenu();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });
})();

// ---------- Aviso de conexión perdida ----------

// Los listeners de Firestore mueren en silencio si se cae la red o el equipo
// se duerme: la pantalla se queda con datos viejos sin avisar. Cada modulo
// reporta aqui su fallo para que al menos se vea.
(function () {
  const aviso = document.getElementById('conexionAviso');
  const texto = document.getElementById('conexionTexto');
  const caidos = new Set();

  let sinPermiso = false;

  function pintar() {
    if (!caidos.size) { aviso.classList.add('hidden'); return; }
    texto.textContent = sinPermiso
      ? 'Tu sesión ya no tiene permiso para ver estos datos. Vuelve a iniciar sesión.'
      : `Se perdió la conexión con la base de datos (${[...caidos].join(', ')}). Los datos en pantalla pueden estar desactualizados.`;
    aviso.classList.remove('hidden');
  }

  window.reportarFalloConexion = function (donde, error) {
    caidos.add(donde);
    if (error && error.code === 'permission-denied') sinPermiso = true;
    pintar();
  };

  window.limpiarFalloConexion = function (donde) {
    if (!caidos.delete(donde)) return;
    if (!caidos.size) sinPermiso = false;
    pintar();
  };

  document.getElementById('conexionRecargar').addEventListener('click', () => {
    window.location.reload();
  });
})();
