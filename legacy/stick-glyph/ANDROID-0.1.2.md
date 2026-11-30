# Stick para Android y Glyph

Primera integración para **Nothing Phone (4a) Pro**, compilada el 9 de noviembre de 2026. **APK de desarrollo generado, firma verificada y revisión Android sin errores.** La vista previa web y la lógica Java se han ejecutado. La app, el widget y las luces todavía no se han probado en un teléfono ni en un emulador.

Instalador: [Stick-Glyph-0.1.2-debug.apk](app/build/outputs/delivery/Stick-Glyph-0.1.2-debug.apk), 3.400.229 bytes. Informe del artefacto: [apk-verification.json](app/build/reports/apk-verification.json). Las entregas 0.1.0 y 0.1.1 se conservan en la misma carpeta.

### Silueta 0.1.2

Se comparó la pose de reposo con el fotograma original de `scratch_head` de `assets/imported/gif-data.js`, de 12×21 píxeles ocupados. Se condensan sus rasgos en doce filas: cabeza de ocho luces con filas 2/4/2, torso de dos columnas, brazos descendentes, cadera abierta y espinillas verticales con pies. La cabeza se gira al dormir. La pisada incluye despegue, elevación de dos filas y aterrizaje; las piernas permanecen separadas, el apoyo no desliza y la pose coincide en ambos cambios de dirección. El icono del selector Glyph se genera a partir de los mismos bits. No se han cambiado las fuentes de Radica ni el mundo de 48×48.

Las tres acciones y la cuadrícula se revisaron visualmente en el navegador integrado. Los puntos apagados se atenúan en la preview sin alterar el número, tamaño o separación de las luces. Captura de reposo: `../.impeccable/review/glyph-v012-idle.png`; informe: `../.impeccable/review/glyph-v012-review.json`. Pasan las 14 pruebas, la compilación Android, lint y la verificación del APK. La revisión visual no sustituye la prueba de luces en el teléfono.

## Implementado en código

- App con el mundo original de 48×48, empaquetado localmente y sin permiso de Internet. El motor web se pausa al salir de la app.
- Widget de pantalla principal con la última captura y acceso a la app. No reproduce una animación permanente en segundo plano.
- Vista `glyph/index.html`: tres acciones propias —de pie, caminar y dormir—, pausa, cuadrícula y selección según la hora. Disponible en `http://127.0.0.1:8765/glyph/` mientras el servidor local esté abierto.
- 32 fotogramas de 13×13 y máscara circular de 137 luces. El personaje pequeño es una adaptación nueva; los sprites originales no se han modificado. El caminante mantiene un pie apoyado mientras levanta el otro.
- Exportación desde una fuente única (`glyph/stick13.js`) a arrays Java. La preview muestra luces blancas; Android solicita intensidad 180/255. El brillo real depende del dispositivo y de sus ajustes.
- Servicio `StickGlyphService` registrado como AOD Toy, con Glyph Matrix SDK 2.0. Detecta específicamente el Phone (4a) Pro y rechaza otras matrices. No solicita Internet, sensores, notificaciones ni wake locks.
- Ráfagas de 4 segundos a 8 poses/s al conectar el servicio y al recibir `EVENT_AOD`. Ignora disparadores separados menos de 10 segundos, mantiene una pose al terminar y cancela callbacks al desconectarse. Las notificaciones y el sistema pueden interrumpirlo.
- Rutina Glyph independiente: duerme de 22:00 a 06:59; durante el día camina en los minutos divisibles entre tres y permanece de pie el resto. Las órdenes manuales se conservan en preferencias privadas y se aplican al siguiente evento o activación.

La integración Glyph todavía **no comparte energía, ánimo o recuerdos con el motor web**, ni reproduce sus cien actividades. La rutina pequeña no usa un LLM. La declaración de servicio y las APIs están implementadas; esto no demuestra que el firmware permita completar todas las ráfagas con la pantalla bloqueada.

## Preparar y compilar

Requisitos: Node.js, Python 3, JDK 17 o posterior, Android SDK Platform 36 y Build-Tools 36.0.0. La biblioteca Glyph requiere Android 13 (API 33); el Phone (4a) Pro es el único destino Glyph de este prototipo.

Desde esta carpeta:

```sh
python3 prepare_sdk.py
./gradlew --no-daemon assembleDebug lintDebug
python3 verify_apk.py
```

Configura `JAVA_HOME` y `ANDROID_HOME` si no están definidos. El wrapper fija Gradle 8.14.3 con checksum. No instales un segundo proyecto de ejemplo: solo se necesita el AAR oficial de 58.757 bytes. `prepare_sdk.py` comprueba su SHA-256 antes de utilizarlo y conserva la licencia. Los archivos binarios descargados y los generados están excluidos de Git.

El SDK de Nothing tiene su propia [licencia](https://github.com/Nothing-Developer-Programme/GlyphMatrix-Developer-Kit/blob/main/LICENSE.md); su cláusula 2.2 exige permiso escrito para uso comercial. Se conserva una copia en `sdk/LICENSE.md`.

La compilación genera `app/build/outputs/apk/debug/app-debug.apk`, firmado para desarrollo. El verificador comprueba firma, alineación, manifiesto y hashes de los 25 recursos web y copia el mismo APK a `app/build/outputs/delivery/Stick-Glyph-<versión>-debug.apk`, tomando la versión de los metadatos de compilación.

Con la autorización explícita del usuario se aceptó la licencia del SDK de Google y se instalaron Platform 36 y Build-Tools 36.0.0. Gradle añadió Platform-Tools 37.0.1 como componente auxiliar. En esta máquina se compiló con `JAVA_HOME=/opt/homebrew/opt/openjdk@21` y `ANDROID_HOME=~/Library/Android/sdk`. No se instaló un emulador ni se modificó el teléfono.

## Prueba en el Phone (4a) Pro, pendiente

1. Copiar el APK al teléfono, abrirlo e instalarlo. Abrir **Stick → Su día → Ver Stick Glyph**.
2. Elegir **De pie** para la primera comprobación. Abrir los ajustes Glyph desde la app o entrar en **Ajustes → Glyph Interface → Flip to Glyph → Always-on Glyph Toy → Stick Glyph**.
3. Colocar el teléfono en la posición requerida por Flip to Glyph. Comprobar que la cabeza, pies y bordes coincidan con la preview y que no haya inversión de luces.
4. Elegir **Caminar** y reactivar el juguete o esperar al siguiente evento de minuto. Verificar la ráfaga de cuatro segundos y la pose final. Repetir con **Dormir**.
5. Bloquear, desbloquear, cambiar de juguete y volver a Stick. Revisar que no quede ningún bucle activo tras desconectarlo y que las notificaciones conserven prioridad.
6. Medir consumo y observar el comportamiento real durante varios minutos. Este prototipo no promete animación continua en AOD.

El evento por minuto documentado por Nothing no equivale a una frecuencia máxima de un fotograma/minuto. La documentación conserva una mención antigua a arrays de 25×25; esta implementación envía 169 intensidades para `DEVICE_25111p`, conforme a su resolución declarada en SDK 2.0. La aceptación efectiva del tamaño debe comprobarse en hardware.

## Validación realizada

Desde `prototypes/cube-world`:

```sh
node --test tests/glyph.test.cjs android/tests/bundle.test.cjs
node tools/export_glyph.cjs
node tools/bundle_android.cjs
PLAYWRIGHT_MODULE=/ruta/a/playwright node tools/review_glyph.cjs
```

- **14 pruebas pasan:** límites de la máscara, bits de todos los fotogramas, apoyo de pies, horarios, entradas inválidas, paridad completa Java/JavaScript, límite de ráfaga, disparadores duplicados, reconexión y preservación del paquete web.
- La prueba Java compila y ejecuta `GlyphPlayback` y los arrays generados con un JDK real. No sustituye la prueba del servicio Android, del bridge nativo o de Nothing OS.
- **7 comprobaciones de la vista web pasaron en Chrome en 0.1.0:** acciones, movimiento, pausa, cuadrícula, medidas 1280/390/320, controles táctiles, movimiento reducido y ausencia de errores. En 0.1.2 se revisaron las tres acciones, pausa y cuadrícula en el navegador integrado; no se repitió la matriz de tamaños, pues no cambia el layout. Capturas e informes en `../.impeccable/review/glyph-*`.
- `assembleDebug lintDebug`: **correcto, cero errores y tres advertencias**. Dos informan de versiones posteriores de Gradle/WebKit; se mantienen las versiones fijadas. La tercera señala el servicio exportado: Nothing necesita enlazarlo desde su aplicación, como describe su SDK. Ese servicio no devuelve estado personal y acota sus ráfagas. La compatibilidad efectiva con Nothing OS sigue pendiente.
- Se retiró el método antiguo `onBackPressed`: Android 13+ utiliza el callback de plataforma ya registrado. Se añadieron reglas explícitas de exclusión de copias y transferencias del estado local, controles de compatibilidad del bridge y recursos de texto del widget; su etiqueta pequeña pasa a 11sp.
- `python3 verify_apk.py`: firma APK v2 y alineación válidas; paquete `com.stick.pet`, versión `0.1.2`, mínimo API 33, destino API 36. Solo declara el permiso Glyph de Nothing, sin Internet. El manifiesto compilado incluye el servicio AOD y el widget, y todos los recursos web conservan sus hashes.
- SHA-256 del APK entregado: `18778df55d8071130d0d7696ecaf9a97f2d06ce735a607f39690741f84ed388c`.

## Fuentes oficiales

- [Glyph Matrix Developer Kit](https://github.com/Nothing-Developer-Programme/GlyphMatrix-Developer-Kit): compatibilidad, permiso, registro AOD, eventos y ciclo de vida.
- [Ejemplo de animación](https://github.com/Nothing-Developer-Programme/GlyphMatrix-Example-Project/blob/main/app/src/main/java/com/nothinglondon/sdkdemo/demos/animation/AnimationDemoService.kt): ejemplo para Phone (3), no una validación del 4a Pro.
- [Asignación de luces](https://github.com/Nothing-Developer-Programme/GlyphMatrix-Developer-Kit/blob/main/image/23111_25111_LED_allocation.svg): máscara física de la matriz.
