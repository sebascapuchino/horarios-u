# HorariosU

Aplicación web para armar y revisar horarios universitarios: docentes, materias, aulas y sedes en un solo lugar, con **detección automática de conflictos** y **propuestas de reubicación**. No tiene dependencias ni paso de compilación: son archivos estáticos (HTML, CSS y JavaScript).

## Qué hace

- **Calendario** semanal en cuatro vistas: semana, día por aula, por espacio y por docente.
- **Detección de conflictos:** docente en dos clases a la vez, aula doble reservada, clases fuera de la disponibilidad declarada del docente.
- **Clases combinadas:** dos materias con el mismo docente, aula y horario se tratan como una sola clase, no como choque.
- **Recomendaciones:** para cada choque propone mover la clase con más alternativas (la del docente más flexible) a otro aula o bloque sin crear nuevos choques.
- **Asignación automática de aulas** para las clases presenciales que no tienen espacio.
- **Perfiles de docente** (materias, carga semanal, disponibilidad por turnos) y **fichas de espacio** con sus horarios libres.
- **Simulador de inscripción:** máximo 7 asignaturas sin solapes.
- Importación y actualización por **Markdown** o JSON, exportación a JSON y CSV, tema claro y oscuro, impresión a PDF.

## Usarlo

Con GitHub Pages (gratis para repositorios públicos):

1. En el repositorio: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. Haz un push a `main` (o ejecuta el workflow *Pruebas y publicación* a mano). El sitio queda en `https://<tu-usuario>.github.io/<repositorio>/`.

En local (hace falta un servidor estático, no basta abrir el archivo):

```bash
python3 -m http.server 8080   # o: npx serve .
```

Luego abre `http://localhost:8080`. Pulsa **Ver datos de ejemplo** para explorarlo.

## Dónde se guardan los datos

| Modo | Cuándo | Dónde |
|---|---|---|
| Navegador | `firebase: null` en `js/config.js` (por defecto) | `localStorage` de cada navegador |
| Nube | Configuración de Firebase en `js/config.js` | Firestore, compartido en tiempo real |

En modo navegador los datos no se comparten entre equipos: usa **Datos y copias → Exportar** para respaldar o pasar información.

### Compartir datos con Firebase (plan gratuito Spark)

1. Crea un proyecto en [Firebase](https://console.firebase.google.com) y registra una app web.
2. Activa **Authentication → Email/Contraseña** y crea los usuarios administradores.
3. Activa **Firestore** y pega el contenido de `firestore.rules` en *Reglas* (cambia el correo del administrador).
4. Pega la configuración de la app web en `js/config.js`.
5. Publica de nuevo. Cualquiera puede ver los datos; solo los administradores con sesión iniciada pueden guardar.

> Este modo usa los SDK de Firebase desde `gstatic.com`, por lo que necesita internet. No lo he podido probar contra un proyecto real: revisa el inicio de sesión y el guardado antes de depender de él.

## Formato de los datos

El importador lee tablas Markdown. Descarga `data/ejemplo.md` (o usa **Descargar plantilla** en la app) y reemplaza las filas. Reconoce tres tipos de tabla:

- **Pensum:** columnas `Código`, `Asignatura`, `Semestre`, `UC`, `Tipo`, `Prelación (Código)`, `Prelación (Nombre)`, `Departamento`.
- **Oferta:** `Código`, `Asignatura`, `Dpto.`, `Sem.`, `Sección`, `Tipo`, `UC`, `Prelación`, `Profesor`, `Día`, `Horario`, `Modalidad`, `Aula`, `PCI`.
- **Espacios:** `Código de Aula / Sigla`, `Nombre Completo de la Ubicación`. Un rango como `201 a 209` crea varias aulas.

Convenciones al leer horarios: las horas menores a 7 se interpretan como tarde (`1:00` = 13:00); si falta la hora de fin se estima 1 h 35 min y se marca con asterisco; `A convenir` deja la sección sin horario.

Tipos de espacio: **Aula** (se asigna automáticamente), **Departamento / sede** (admite clases simultáneas) y **Externo**.

## Estructura

```
index.html          Página única
css/styles.css      Estilos (tema claro/oscuro)
js/config.js        Configuración opcional de Firebase
js/core.js          Datos, importación, conflictos y sugerencias (sin DOM)
js/store.js         Almacenamiento: navegador o Firebase
js/ui.js            Interfaz
data/ejemplo.md     Datos de ejemplo y plantilla
tests/              Pruebas con Node (sin dependencias)
firestore.rules     Reglas de seguridad sugeridas
```

## Pruebas

```bash
npm test
```

Ejecuta pruebas del núcleo (lectura de horas, conflictos, sugerencias, asignación de aulas) y una prueba de humo que renderiza todas las vistas y modales. Corren automáticamente antes de cada publicación.

## Licencia

MIT
