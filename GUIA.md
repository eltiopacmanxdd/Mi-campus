# Mi campus · 0.3

Agenda universitaria para Android con horario semanal, seguimiento de tareas e importación de imágenes y calendarios de Moodle. Es un proyecto estudiantil independiente. La Universidad Central del Ecuador y las otras universidades mencionadas no administran esta aplicación.

## Primeros pasos

- **Sin Android Studio**. Ejecuta `python3 preview.py` desde esta carpeta, abre `Mi-campus-0.3.html` en un navegador actualizado y elige «Explorar un día de ejemplo». No requiere una cuenta.
- **En Android**. Abre la carpeta raíz en Android Studio con JDK 17, SDK 35 y Gradle 8.10.3. Si Gradle está disponible en el sistema, ejecuta `gradle :app:assembleDebug`. No se incluye el ejecutable de Gradle. La primera compilación puede requerir conexión para descargar dependencias.
- **Para colaborar**. Sigue las [pruebas con datos ficticios](CONTRIBUTING.md). También puedes contribuir con observaciones de diseño y accesibilidad.

La compilación local utiliza tu propia firma. Para evitar conflictos con una instalación anterior, usa un dispositivo de prueba o configura un identificador de aplicación distinto para desarrollo. No desinstales tu agenda personal para hacer pruebas.

## Funciones y límites

Mi día se abre si ya creaste el perfil. La bienvenida y su ejemplo solo están disponibles antes de guardar el primer perfil. En el ejemplo las clases y tareas son ficticias y los cambios académicos se descartan al salir. El tema y el movimiento son preferencias del dispositivo. En perfiles nuevos la fecha de nacimiento es opcional y solo puede indicarse en el alta. Los perfiles de la versión anterior quedan sin fecha. Esto es un bloqueo de interfaz local, sin verificación de identidad en servidor.

Abre Horario para crear clases semanales o importar una foto nítida de frente, una captura o texto/CSV. Formato recomendado por línea
    Lunes, 08:30, Álgebra, Aula 12
    Miércoles, 13:30, Física
El reconocimiento de español funciona sin red y es experimental. En tablas necesita los días en la parte superior y las horas a la izquierda. Comprueba y corrige las filas antes de guardar. También puedes editar cada clase. No incluye PDF ni Excel. La aplicación no conserva la foto del horario al salir de la importación.

En Tareas > Calendario de Moodle elige un .ics, o en Android pega la URL de exportación HTTPS de Moodle. La consulta es puntual y solo acepta las rutas de exportación calendar/export_execute.php o calendar/export.php sin redirecciones. La URL es privada, evita compartirla. No se guarda. La aplicación no obtiene contraseñas ni verifica qué entregas ya hiciste. Confirma qué eventos son tareas. Reimporta para actualizar. Se compara el UID, se conservan los completados y no se borran automáticamente las entregas ausentes. No interpreta series RRULE ni cancelaciones. Muestra en hora del dispositivo el inicio del evento o el vencimiento DUE, con las 23:59 para eventos de día completo. Verifica siempre los plazos en el curso.

En Ajustes puedes editar el perfil, elegir una imagen con el selector de archivos o tomar una foto de perfil en Android mediante la cámara del sistema (usa la miniatura devuelta por esa app), elegir el tema y reducir el movimiento. Los avisos locales usan alarmas aproximadas. No se programan para una hora que ya pasó. Activa el permiso del sistema y usa Probar aviso. HyperOS puede aplazar la entrega, en particular con ahorro de batería. El HTML de escritorio no programa avisos ni consulta enlaces privados. No se sincronizan datos entre dispositivos.

## Datos y desarrollo
Perfil, avatar reducido y agenda se guardan en localStorage. El sistema mantiene la programación de avisos habilitados en preferencias privadas. No hay cuentas remotas ni analítica. Al borrar el almacenamiento de la aplicación también se borran los datos personales. La consulta de Moodle usa el enlace que pegas. Al pulsar un recurso de Campus se abre el sitio oficial en tu navegador.

## Dónde está el código

- Interfaz, datos y calendario en `app/src/main/assets/index.html`, `campus.css` y `campus.js`.
- Lector de imágenes en `app/src/main/assets/worker.bin`, código JavaScript en texto plano.
- Integración con Android en `app/src/main/java/ec/micampus/inicio/MainActivity.java` y `Reminders.java`.

## Licencias

El código propio se distribuye bajo [Apache 2.0](LICENSE). Los componentes de terceros mantienen sus licencias. Consulta [origen de los recursos](THIRD_PARTY.md).

## Qué probar en la 0.3

La paleta se recibe del sistema desde Android 12. Algunos fabricantes aplican colores distintos a los del fondo. En equipos anteriores se usa el tema verde. Prueba el icono adaptativo, los iconos temáticos si el lanzador los admite y el aviso de prueba.

Campus enlaza la [biblioteca de la UCE](https://www.uce.edu.ec/web/sib/home) para perfiles UCE o sin universidad, [Office 365 Educación](https://www.microsoft.com/es-es/education/products/office) y [GitHub Education](https://education.github.com/pack). Cada proveedor establece los requisitos.

Ajustes permite entrar en una simulación con datos ficticios y salir para recuperar el perfil original. No crea cuentas externas ni comprueba la matrícula. La importación de Moodle distingue registros que cambiaron, duplicados, actividades canceladas, series y datos inválidos. Contrasta siempre los resultados con el aula.
