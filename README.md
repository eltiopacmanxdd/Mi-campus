<p align="center"><img src="app/src/main/res/drawable/icon.png" alt="" width="74"></p>

<h1 align="center">Mi campus</h1>

<p align="center">Tu próxima clase, el aula y las entregas pendientes en una sola pantalla.</p>

<p align="center"><strong><a href="https://github.com/eltiopacmanxdd/Mi-campus/releases/download/v0.2/Mi-campus-0.2.apk">Descargar para Android</a></strong> · <a href="https://github.com/eltiopacmanxdd/Mi-campus/releases/tag/v0.2">Versión 0.2</a> · <a href="CONTRIBUTING.md">Cómo colaborar</a></p>

<p align="center"><img src="docs/mi-campus.png" width="600" alt="Vista de ejemplo de Mi día en tema claro y Tareas en tema oscuro, con una clase de Física y dos entregas pendientes."></p>

**Mi campus** es una agenda estudiantil de código abierto creada en Ecuador. Funciona sin cuenta y guarda tus datos en el teléfono. Es un proyecto independiente de la Universidad Central del Ecuador y de las demás universidades.

## Rama de desarrollo 0.3

La descarga y la imagen anteriores corresponden a la 0.2. Esta rama prueba colores del sistema, icono adaptativo, avisos con la mascota, una pestaña Campus y un informe de importación de Moodle. En **Ajustes → Probar acceso universitario** se abre una simulación sin autenticación externa. Para comprobar la lectura del calendario ejecuta «node --test tests/calendar.test.cjs» con Node.js 20 o posterior.

## Prueba la agenda en dos minutos

1. Descarga la [APK de prueba para Android 8 o posterior](https://github.com/eltiopacmanxdd/Mi-campus/releases/tag/v0.2). Comprueba el nombre del archivo y la suma SHA-256 de la publicación. Respeta los avisos de seguridad del teléfono.
2. Al abrirla por primera vez, toca **Explorar un día de ejemplo**. Comprueba la hora y el aula de la próxima clase. Marca una tarea como terminada.
3. Sal del ejemplo para descartar los cambios de la agenda. Elige **Ir a mi día** para crear tu propio horario. Los datos del perfil son opcionales.

| Sección | Qué puedes hacer |
| --- | --- |
| **Mi día** | Consultar la próxima clase y marcar entregas sin cambiar de pantalla. |
| **Horario** | Añadir clases a mano o revisar las que se detectan en una imagen, CSV o texto. |
| **Tareas** | Importar un calendario de Moodle, elegir las entregas y volver a importar sin perder las que completaste. |
| **Ajustes** | Cambiar el tema, reducir el movimiento y activar avisos de clases o entregas. |

**Antes de confiar en una fecha**, revisa la actividad en tu curso. Moodle puede omitir entregas en la exportación. La actualización es manual y puedes añadir lo que falte. La lectura de imágenes es experimental y Android puede retrasar las notificaciones.

## ¿Te animas a probarla?

Cuéntanos [qué funcionó y qué cambiarías](https://github.com/eltiopacmanxdd/Mi-campus/issues). Indica el modelo del teléfono, la versión de Android y los pasos que seguiste. Usa datos de ejemplo y evita publicar correos, fotos personales o enlaces privados de Moodle.

También puedes colaborar con [pruebas sencillas](CONTRIBUTING.md), revisar la [lista de mejoras](ROADMAP.md) o proponer código. Los archivos de [horario](ejemplos/horario.csv) y [calendario](ejemplos/calendario.ics) contienen datos ficticios.

## Para desarrollar

- **Vista local** · Ejecuta `python3 preview.py` y abre `Mi-campus-0.3.html`. Los avisos y la consulta del enlace de Moodle requieren Android.
- **Android** · Abre el proyecto con JDK 17, SDK 35 y Gradle 8.10.2. Con Gradle instalado, ejecuta `gradle :app:assembleDebug`. Usa otro dispositivo o identificador para probar compilaciones firmadas con tu propia clave.
- [Guía completa de uso, privacidad y estructura del código](GUIA.md)

Código del proyecto bajo [Apache 2.0](LICENSE). Consulta las [licencias y sumas de verificación de los componentes de terceros](THIRD_PARTY.md).
