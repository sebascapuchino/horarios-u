# HorariosU

Aplicación web para armar y revisar horarios universitarios: docentes, materias, aulas y sedes en un solo lugar, con **detección de conflictos**, **propuestas de reubicación** y un **portal para que cada docente confirme su disponibilidad**. Son archivos estáticos (HTML, CSS y JavaScript): no hay compilación ni dependencias.

## Cómo está pensado

Un sistema central, con muy pocos usuarios (administradores), y un portal para docentes:

1. Los administradores cargan la oferta y el sistema crea un **perfil por cada docente** (sin activar), con su departamento deducido de las materias que dicta.
2. La disponibilidad de cada docente se **pre-llena con el horario que ya dicta** (como "preferido"). El docente la revisa, agrega más bloques y la **confirma**.
3. Solo la disponibilidad confirmada se trata como restricción: una clase en un bloque no marcado se señala como conflicto.
4. Las fechas del proceso se calculan **hacia atrás desde la fecha de inscripción** para publicar la oferta con semanas de anticipación.

## Funciones

**Administración:** calendario en cuatro vistas, conflictos con recomendaciones, asignación automática de aulas, perfiles de docentes (correo, estado, disponibilidad), avance de confirmaciones con mensaje de recordatorio, períodos y fases, capacidad de aulas (25 por defecto), simulador de inscripción, importación por Markdown o JSON, exportación a JSON y CSV, tema claro y oscuro.

**Portal del docente:** mi perfil, mi horario (con aula y cupo), mi disponibilidad (tablero de 5 bloques por 5 días: no disponible, disponible, preferido) y mis estudiantes (se habilita después de la inscripción).

## Bloques horarios

Lunes a viernes, 5 bloques de 2 h 25 min: 7:00, 9:30, 12:00, 14:30 y 17:00. Las clases que no encajan (talleres de 3 h 15 min, etc.) se conservan con su hora exacta y se asocian a los bloques que tocan.

## Usarlo

Con GitHub Pages (gratis para repositorios públicos): **Settings → Pages → Source: GitHub Actions**, y luego ejecuta el flujo *Pruebas y publicación*. En local hace falta un servidor estático:

```bash
python3 -m http.server 8080   # o: npx serve .
```

Sin configuración, los datos se guardan en el navegador. Pulsa **Ver datos de ejemplo** y usa **Ver como docente…** (abajo a la izquierda) para probar el portal.

## Modo nube (Firebase, plan gratuito Spark)

1. Crea un proyecto en [Firebase](https://console.firebase.google.com) y registra una app web.
2. Activa **Authentication → Método de acceso → Correo electrónico (vínculo por correo / sin contraseña)** y agrega tu dominio de GitHub Pages en *Dominios autorizados*.
3. Activa **Firestore** y pega `firestore.rules` en *Reglas*, cambiando `admin@tu-dominio.com` por los correos de los administradores.
4. Pega la configuración de la app y los mismos correos en `js/config.js` (`firebase` y `admins`) y vuelve a publicar.

Cómo entra cada quien:

- **Administradores:** su correo está en la lista `admins`.
- **Docentes con correo registrado:** al abrir el enlace que reciben por correo, el sistema los verifica solo si el correo coincide con el de su perfil (lo comprueban las reglas, no el navegador).
- **Docentes sin correo registrado:** eligen su nombre y envían una solicitud que un administrador aprueba en *Docentes*.

Colecciones: `oferta/actual` (pública solo cuando la fase es "publicada"), `docentes/{id}`, `disp/{período__docente}`, `verificados/{uid}` y `reclamos/{uid}`. Un docente solo lee su perfil y edita su disponibilidad, y únicamente mientras la fase "Disponibilidad de docentes" está abierta.

> El modo nube y las reglas de seguridad no se han probado contra un proyecto real de Firebase (las pruebas automáticas cubren la lógica local). Pruébalos con una cuenta de administrador y una de docente antes de usarlos con datos reales. No subas datos reales de docentes o estudiantes a un repositorio público.

## Formato de los datos

El importador lee tablas Markdown (ver `data/ejemplo.md`): pensum, oferta y espacios. Para cargar correos usa **Docentes → Plantilla de correos**, rellena la columna `correo` y vuelve a importarla (columnas `nombre,correo` o `id,correo`).

Al leer horarios: las horas menores a 7 se interpretan como tarde (`1:00` = 13:00); si falta la hora de fin se estima 1 h 35 min; `A convenir` deja la sección sin horario.

## Estructura

```
index.html            Página única
css/                  Estilos (styles.css) y portal (portal.css)
js/config.js          Firebase y administradores (opcional)
js/core.js            Importación, conflictos y sugerencias (sin DOM)
js/model.js           Períodos, docentes, bloques y disponibilidad (sin DOM)
js/store.js           Almacenamiento: navegador o Firebase
js/ui.js              Interfaz de administración
js/portal.js          Portal del docente, períodos y disponibilidad
data/ejemplo.md       Datos de ejemplo y plantilla
tests/                Pruebas con Node (sin dependencias)
firestore.rules       Reglas de seguridad
```

## Pendiente

Varios períodos con historial y "copiar período", generador automático de horarios, estudiantes e inscripciones (lista de solicitudes de cupo), actualización en tiempo real entre sesiones y eliminación de documentos en la nube.

## Pruebas

```bash
npm test
```

Cubre el núcleo (lectura de horas, conflictos, sugerencias), el modelo (bloques, pre-llenado, disponibilidad, fases, correos) y una prueba de humo que renderiza todas las vistas y modales de administración y del portal. Se ejecutan antes de cada publicación.

## Licencia

MIT
