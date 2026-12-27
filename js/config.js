// Configuración opcional.
// Con firebase = null la app guarda los datos en el navegador (localStorage) y se puede probar el portal del docente
// con "Ver como docente". Para trabajar en la nube con cuentas reales, pega la configuración de tu proyecto Firebase
// (Consola de Firebase > Configuración del proyecto > Tus apps > Web) y escribe los correos de los administradores.
window.HORARIOSU_CONFIG = {
  firebase: null,
  admins: [] // ej.: ["coordinacion@tu-dominio.com"]. Deben coincidir con los de firestore.rules
  /* ejemplo de firebase:
  firebase: {
    apiKey: "...", authDomain: "tu-proyecto.firebaseapp.com", projectId: "tu-proyecto",
    storageBucket: "tu-proyecto.appspot.com", messagingSenderId: "...", appId: "..."
  }
  */
};
