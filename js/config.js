// Datos del proyecto de Firebase para la pagina. Estos NO son secretos: Firebase los hace publicos, y lo que protege las cuentas son las reglas y el servidor.
// Salen de: Firebase > Configuracion del proyecto > Tus apps > App web. La clave privada (la del servidor) NO va aca: va solo en Render.
// Mientras apiKey este vacio, el juego anda igual pero sin cuentas ni ranked.
const FIREBASE = {
  apiKey: 'AIzaSyAeGxFMsv4N-pnnrafB-31lh4M71lY4tQU',
  authDomain: 'pinas-en-trinidad.firebaseapp.com',
  projectId: 'pinas-en-trinidad',
  appId: '1:923838029796:web:bf6c56018a324521e4f1f1',
};
// El boton de entrar con Google. Para prenderlo primero hay que habilitar Google en Firebase > Authentication y elegir un correo de contacto, que lo ven los jugadores.
const CON_GOOGLE = false;
