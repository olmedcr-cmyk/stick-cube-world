# Stick para Android · app y widget

El 9 de noviembre de 2026 el usuario descartó llevar Stick a Glyph. La entrega **0.2.0** conserva el personaje normal de 48×48 y el widget. Se retiran el servicio AOD, su permiso, la biblioteca Nothing, los controles del bridge y el enlace a Stick Glyph. No cambia el estado guardado de la mascota. Las fuentes del experimento se conservan, pero quedan excluidas del APK.

Instalador: [Stick-0.2.0-debug.apk](app/build/outputs/delivery/Stick-0.2.0-debug.apk). La misma aplicación y firma de desarrollo permiten actualizar las versiones previas. Firma y contenido se comprueban en [apk-verification.json](app/build/reports/apk-verification.json). No se ha instalado en un teléfono durante esta tarea.

La nueva sonda conversacional es una **prueba web independiente** en `/glyph/`. No forma parte de este APK y todavía no controla las luces. El modelo Ollama corre en este ordenador, no en el Nothing. Contrato: [GLYPH_GUIDE_SURFACE.md](../docs/contratos/GLYPH_GUIDE_SURFACE.md).

## Implementado

- App local de Stick: personaje original, rutinas, interacción y guardados existentes.
- Widget con la última captura y acceso a la app; no anima continuamente en segundo plano.
- 21 recursos web empaquetados y verificados por hash.
- Sin permisos declarados de Internet, micrófono ni Glyph; sin biblioteca Nothing en la entrega actual.
- Fuentes anteriores y APK 0.1.0–0.1.2 conservados para referencia. Esos APK antiguos sí incluyen Stick Glyph y ya no son la entrega recomendada. Documento histórico: `../legacy/stick-glyph/ANDROID-0.1.2.md`.

## Validación

Desde esta carpeta, con JDK 21 y Android SDK 36 ya instalados:

```sh
env JAVA_HOME=/opt/homebrew/opt/openjdk@21 ANDROID_HOME="$HOME/Library/Android/sdk" ./gradlew --no-daemon assembleDebug lintDebug
env JAVA_HOME=/opt/homebrew/opt/openjdk@21 ANDROID_HOME="$HOME/Library/Android/sdk" python3 verify_apk.py
```

Desde `prototypes/cube-world`:

```sh
node --test tests/glyph-guide.test.cjs tests/glyph-guide-lifecycle.test.cjs android/tests/bundle.test.cjs
```

Las 17 pruebas comprueban matriz, movimiento, contexto limitado, proveedor local, cancelación, tiempos límite, duplicados y preservación de recursos y bridge del widget. Las pruebas de ciclo de vida del micrófono usan dobles de audio y no acreditan captura ni dictado reales. La conversación con Ollama se verificó también en el navegador y por CLI; estas comprobaciones pertenecen a la preview web independiente.

Compilación, firma, alineación y hashes del APK correctos. Lint terminó con cero errores y dos avisos de versiones disponibles de Gradle y AndroidX WebKit; el SHA-256 y el detalle están en el informe enlazado. Queda pendiente probar la instalación, app y widget en Android real.
