// Los peleadores. Para sumar uno: copiar un bloque y cambiarle los datos.
// vel, fuerza y vida son multiplicadores. poder queda en null hasta que se invente el de cada uno.
const PERSONAJES = [
  // Tolengo: basado en el dibujo del usuario (herramientas/origen/tolengo.png). El chiflido es solo de él
  { id: 'tolengo', nombre: 'TOLENGO', frase: 'Te chifla y quedás duro', vel: .9, fuerza: .84, vida: 1.22, poder: 'chifle', poderTexto: 'Chiflido: aturde al rival', boton: 'CHIFLA',
    a: { piel: '#c07a4a', pelo: 'corto', peloColor: '#241c22', barba: 'canosa', gorro: 'gorra', gorroColor: '#2f8f5b', ropa: 'reflectante', ropa1: '#f26a1b', ropa2: '#b01c34', pant: 'cargo', pantColor: '#4a4358', calz: 'botas', calzColor: '#4a3c38', cuerpo: 'normal' } },
  // Pulpo: basado en el dibujo del usuario (herramientas/origen/pulpo.png). otra = lo que le cambia al transformarse
  { id: 'pulpo', nombre: 'PULPO', frase: 'Ocho brazos, ninguna paciencia', vel: .8, fuerza: 1.16, vida: 1.06, poder: 'tentaculo', poderTexto: 'Se hace pulpo y te atrae', boton: 'PULPO', otra: { cabeza: 'pulpo' },
    a: { piel: '#dca070', pelo: 'nuca', peloColor: '#a9a6ac', barba: 'barba', gorro: 'alreves', gorroColor: '#38343f', ropa: 'pulpo', ropa1: '#6cc93a', ropa2: '#c41e22', pant: 'largo', pantColor: '#403b48', calz: 'zapatillas', calzColor: '#2f2c38', cuerpo: 'normal' } },
  // Los tres que siguen tambien salen de dibujos del usuario (herramientas/origen/rayito, manuel y chory)
  { id: 'rayito', nombre: 'RAYITO', frase: 'Cae sin avisar', vel: 1.32, fuerza: 1, vida: .94, poder: 'rayo', poderTexto: 'Rapea y te cae un rayo', boton: 'RAYO',
    a: { piel: '#dc9a66', pelo: 'corto', peloColor: '#2a2024', barba: 'nada', lisa: 1, gorro: 'gorra', gorroColor: '#7d8468', camu: 1, sonrie: 1, ropa: 'rayito', ropa1: '#3b3444', ropa2: '#c9343a', pant: 'rapero', pantColor: '#453c50', calz: 'zapatillas', calzColor: '#2b2733', cuerpo: 'flaco' } },
  { id: 'manuel', nombre: 'EL LOCO MANUEL', frase: 'Mejor no le contestes', vel: 1, fuerza: 1.32, vida: .83, poder: 'insulto', poderTexto: 'Te insulta y te saca vida', boton: 'INSULTO',
    a: { piel: '#cc8456', pelo: 'fade', peloColor: '#77747c', barba: 'nada', gorro: 'nada', gorroColor: '#77747c', ropa: 'manuel', ropa1: '#a82536', ropa2: '#7a1a28', pant: 'ancho', pantColor: '#413c4c', calz: 'zapatos', calzColor: '#2b2833', cuerpo: 'flaco', alto: 1.1 } },
  { id: 'chory', nombre: 'EL CHORY', frase: 'La cuelga del ángulo', vel: 1.16, fuerza: 1.12, vida: .98, poder: 'pelotazo', poderTexto: 'Pelotazo: duele y te aleja', boton: 'PELOTA',
    a: { piel: '#cf8a55', pelo: 'faderulos', peloColor: '#332c36', barba: 'corta', gorro: 'nada', gorroColor: '#224aa8', sonrie: 1, medias: 1, ropa: 'futbol', ropa1: '#ece8f0', ropa2: '#224aa8', pant: 'short', pantColor: '#2a2f5c', calz: 'zapatillas', calzColor: '#d9d4cc', cuerpo: 'normal' } },
  // Los tres en blanco: arrancan sin nada para armarlos desde cero. libre = se les puede poner nombre
  ...[['A', 'normal', '#d9a07a'], ['B', 'flaco', '#f3c9a5'], ['C', 'ancho', '#a86c46']].map(([l, cuerpo, piel]) => ({ id: 'libre' + l, nombre: 'NUEVO ' + l, frase: 'Armalo como quieras', vel: 1, fuerza: 1, vida: 1, poder: null, libre: true,
    a: { piel, pelo: 'pelado', peloColor: '#3a2620', barba: 'nada', tipo: 'parejo', gorro: 'nada', gorroColor: '#c9343a', ropa: 'musculosa', ropa1: '#f0e9da', ropa2: '#b9b4c4', pant: 'short', pantColor: '#b9b4c4', calz: 'descalzo', calzColor: '#4c4a5c', cuerpo, alto: 1, lentes: 'nada', lentesColor: '#26222e', aros: 'nada', cadena: 'nada', joyaColor: '#f4c842', abrigo: 'nada' } })),
  // Descriptos por el usuario, sin dibujo. Van al final para no correr a los demas; en la pantalla de elegir salen antes que los pelados
  { id: 'churrero', nombre: 'EL CHURRERO', frase: 'Calentitos, recién hechos', vel: .76, fuerza: 1.08, vida: 1.1, ancho: 15, poder: 'aceite', poderTexto: 'Aceite hirviendo: te quema', boton: 'ACEITE',
    a: { piel: '#96603c', pelo: 'dos', peloColor: '#2a2024', barba: 'nada', gorro: 'nada', gorroColor: '#f0e9da', ropa: 'aceitada', ropa1: '#e4dccb', ropa2: '#c79a3e', pant: 'ancho', pantColor: '#4a4a62', calz: 'zapatos', calzColor: '#2f2a34', cuerpo: 'gordazo', panza: 1.22 } },
  { id: 'cotorrita', nombre: 'COTORRITA', frase: 'Cuando la ves, ya está atrás', vel: 1.2, fuerza: .94, vida: .96, alto: 66, poder: 'cotorra', poderTexto: 'Cotorra: vuela a tu espalda', boton: 'COTORRA',
    a: { piel: '#d9996a', pelo: 'corto', peloColor: '#3a2620', barba: 'nada', lisa: 1, boca: 'pico', gorro: 'alreves', gorroColor: '#c9343a', ropa: 'remera', ropa1: '#4aa83c', ropa2: '#f2c230', pant: 'short', pantColor: '#33557f', calz: 'zapatillas', calzColor: '#e6e0da', cuerpo: 'petiso', alto: .76, panza: .74, patas: .64 } },
  { id: 'grillo', nombre: 'EL GRILLO', frase: 'Chiquito, pero mueve el piso', vel: 1.26, fuerza: 1.08, vida: 1.02, alto: 64, poder: 'grillo', poderTexto: 'Grillo: salta y tiembla el piso', boton: 'GRILLO',
    a: { piel: '#dba27c', pelo: 'fade', peloColor: '#241f28', barba: 'nada', lisa: 1, medias: 1, gorro: 'nada', gorroColor: '#3fc1b9', ropa: 'astillas', ropa1: '#2c2a38', ropa2: '#3fc1b9', pant: 'short', pantColor: '#3fc1b9', calz: 'zapatillas', calzColor: '#f0ece4', cuerpo: 'finito', alto: .76, patas: .78 } },
];
const TELAS = ['#f0e9da', '#b9b4c4', '#4c4a5c', '#26222e', '#c9343a', '#8c2f39', '#e0457f', '#e08a2e', '#f2c230', '#7fb83a', '#2f8f5b', '#3fc1c9', '#5f86c4', '#33557f', '#27305a', '#7d4fb0', '#8a5a3a', '#5a3d33', '#f26a1b',
  '#ffffff', '#ff7a5c', '#ff3fa4', '#f6a8c0', '#b79be0', '#8fd0ee', '#27e0c0', '#8fdcb4', '#d8f23a', '#c9992c', '#d8c098', '#5e6b3a', '#5c1f2e'];
// Lo que se puede cambiar en la pantalla de personalizar: [campo, titulo, valores, nombres]
const TIPOS = {                                           // como pelean los pelados: se elige al personalizarlos
  parejo: { nombre: 'Parejo', vel: 1, fuerza: 1, vida: 1 }, veloz: { nombre: 'Veloz', vel: 1.28, fuerza: 1, vida: .96 },
  fuerte: { nombre: 'Fuerte', vel: .9, fuerza: 1.2, vida: .88 }, duro: { nombre: 'Aguantador', vel: .84, fuerza: .88, vida: 1.2 },
};
const cajaDe = alto => alto === 1 || !alto ? undefined : Math.round(80 + (alto - 1) * 62);   // cuanto mide lo que recibe los golpes segun la altura elegida
const conTipo = (p, a) => { if (!p.libre) return p; const { vel, fuerza, vida } = TIPOS[a.tipo] || TIPOS.parejo; return { ...p, vel, fuerza, vida, alto: cajaDe(a.alto) }; };
const OPCIONES = [
  ['tipo', 'Cómo pelea', Object.keys(TIPOS), Object.values(TIPOS).map(t => t.nombre)],
  ['piel', 'Piel', ['#fbdcc2', '#f3c9a5', '#e8b48c', '#d9a07a', '#c98a5e', '#a86c46', '#7d4c33', '#5a3527', '#432619']],
  ['cuerpo', 'Cuerpo', ['flaco', 'normal', 'ancho'], ['Flaco', 'Normal', 'Grandote']],
  ['alto', 'Altura', [.78, .89, 1, 1.07, 1.14], ['Petiso', 'Bajo', 'Normal', 'Alto', 'Altísimo']],
  ['pelo', 'Pelo', ['pelado', 'corto', 'flequillo', 'largo', 'cola', 'rodete', 'rulos', 'cresta', 'fade', 'faderulos'], ['Pelado', 'Corto', 'Flequillo', 'Largo', 'Cola', 'Rodete', 'Rulos', 'Cresta', 'Fade', 'Fade con rulos']],
  ['peloColor', 'Color de pelo', ['#241c22', '#3a2620', '#6b412a', '#a3402c', '#d9a441', '#efe0b0', '#a9a6b4', '#3f7fd0', '#d2468f', '#4aa65a', '#f4f0ee', '#8a4fd0', '#3fc1b9', '#e8752a']],
  ['barba', 'Barba', ['nada', 'bigote', 'barba', 'chiva', 'canosa'], ['Sin barba', 'Bigote', 'Barba', 'Chiva', 'De tres días']],
  ['ropa', 'Ropa', ['remera', 'musculosa', 'camisa', 'rayas', 'buzo', 'campera', 'chaleco', 'reflectante', 'poncho', 'delantal', 'uniforme', 'hawaiana', 'marinera', 'pecho', 'canguro', 'inflable', 'tejido', 'sobretodo'], ['Remera', 'Musculosa', 'Camisa', 'Cuadro', 'Buzo', 'Campera', 'Chaleco', 'De obra', 'Poncho', 'Delantal', 'Uniforme', 'Hawaiana', 'Marinera', 'Sin remera', 'Canguro', 'Inflable', 'De lana', 'Sobretodo']],
  ['ropa1', 'Color ropa', TELAS],
  ['ropa2', 'Segundo color', TELAS],
  ['pant', 'Pantalón', ['largo', 'ancho', 'rapero', 'cargo', 'bombacha', 'short', 'pollera', 'malla', 'calza', 'jean', 'jogging', 'nieve'], ['Largo', 'Ancho', 'De rapero', 'Cargo', 'Bombacha', 'Short', 'Pollera', 'Malla de playa', 'Calza', 'Jean', 'Jogging', 'De nieve']],
  ['pantColor', 'Color pantalón', TELAS],
  ['calz', 'Calzado', ['descalzo', 'zapatillas', 'botas', 'alpargatas', 'ojotas', 'sandalias', 'botitas', 'nieve'], ['Descalzo', 'Championes', 'Botas', 'Alpargatas', 'Ojotas', 'Sandalias', 'Botitas', 'De nieve']],
  ['calzColor', 'Color calzado', TELAS],
  ['gorro', 'Sombrero', ['nada', 'boina', 'sombrero', 'visera', 'gorra', 'lana', 'vincha', 'cofia', 'policia', 'piluso', 'capelina', 'orejeras'], ['Nada', 'Boina', 'Gaucho', 'Visera', 'Gorra', 'De lana', 'Vincha', 'Cofia', 'De milico', 'Piluso', 'Capelina', 'Con orejeras']],
  ['gorroColor', 'Color sombrero', TELAS],
  ['lentes', 'Lentes', ['nada', 'comunes', 'redondos', 'sol', 'aviador', 'deporte'], ['Sin lentes', 'Comunes', 'Redondos', 'De sol', 'Aviador', 'Deportivos']],
  ['lentesColor', 'Color lentes', TELAS],
  ['aros', 'Aros', ['nada', 'punto', 'argolla', 'largo'], ['Sin aros', 'Chiquitos', 'Argollas', 'Colgantes']],
  ['cadena', 'Cadena', ['nada', 'fina', 'gruesa', 'dije', 'perlas'], ['Sin cadena', 'Finita', 'Gruesa', 'Con medalla', 'Perlas']],
  ['joyaColor', 'Color aros y cadena', ['#f4c842', '#dfe2ec', '#e58f6a', '#26222e', '#c9343a', '#3fc1c9', '#7fb83a', '#ff3fa4', '#7d4fb0']],
  ['abrigo', 'Abrigo', ['nada', 'bufanda', 'guantes', 'ambos'], ['Nada', 'Bufanda', 'Guantes', 'Bufanda y guantes']],
];
// El servidor acepta hasta 24 datos por peleador: son estos 22 mas el clima y las reglas. Para sumar otro hay que subir ese tope alla
const PAGINAS = [['CUERPO', 'tipo', 'barba'], ['ROPA', 'ropa', 'calzColor'], ['ACCESORIOS', 'gorro', 'abrigo']].map(([s, a, b]) => [s, OPCIONES.findIndex(o => o[0] === a) + 1, OPCIONES.findIndex(o => o[0] === b) + 1]);   // desde y hasta que fila
const CONJUNTOS = {                                       // de donde sale cada conjunto al azar
  verano: { ropa: ['hawaiana', 'musculosa', 'pecho', 'remera', 'marinera'], pant: ['malla', 'short', 'pollera'], calz: ['ojotas', 'sandalias', 'descalzo', 'zapatillas'], gorro: ['piluso', 'capelina', 'visera', 'vincha', 'nada'], lentes: ['sol', 'aviador', 'deporte', 'nada'], abrigo: ['nada'] },
  invierno: { ropa: ['canguro', 'inflable', 'tejido', 'sobretodo', 'campera', 'poncho'], pant: ['jogging', 'jean', 'nieve', 'cargo'], calz: ['nieve', 'botas', 'botitas'], gorro: ['lana', 'orejeras', 'boina'], lentes: ['nada', 'nada', 'comunes'], abrigo: ['bufanda', 'guantes', 'ambos'] },
};
const GUARDADO = 'trinidad-peleas';
const memoria = { aspectos: {}, sonido: 2, dificultad: 1 };
try { Object.assign(memoria, JSON.parse(localStorage.getItem(GUARDADO) || '{}')); } catch (e) { }
memoria.apodos ||= {}; for (const p of PERSONAJES) { p.deFabrica = p.nombre; if (p.libre && memoria.apodos[p.id]) p.nombre = memoria.apodos[p.id]; }
const guarda = () => { try { localStorage.setItem(GUARDADO, JSON.stringify(memoria)); } catch (e) { } };
const aspectoDe = p => ({ ...p.a, ...(p.libre && memoria.aspectos[p.id] || {}) });   // solo los en blanco (libre) se personalizan
// Si los dos eligen el mismo, el segundo sale con otros colores
function aspectoAlterno(a) { const rota = (c, n) => TELAS[(Math.max(0, TELAS.indexOf(c)) + n) % TELAS.length]; return { ...a, ropa1: rota(a.ropa1, 7), pantColor: rota(a.pantColor, 5), gorroColor: rota(a.gorroColor, 9) }; }
const hojas = new Map();
function hojaDe(a) { const k = JSON.stringify(a); if (!hojas.has(k)) { if (hojas.size > 24) hojas.delete(hojas.keys().next().value); hojas.set(k, new Hoja(a)); } return hojas.get(k); }
