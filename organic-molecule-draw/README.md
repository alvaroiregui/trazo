# Organic Molecule Draw

Complemento de editor para Google Docs basado en Organic Draw. Gratis, sin anuncios y con interfaz en español e inglés. Versión de prueba para ordenador.

[Demo interactiva](https://alvaroiregui.github.io/organic-draw/organic-molecule-draw/) · [Prueba en un documento](https://alvaroiregui.github.io/organic-draw/organic-molecule-draw/#install) · [Privacidad](https://alvaroiregui.github.io/organic-draw/organic-molecule-draw/#privacy)

## Probar en un único documento

1. Crea un documento de Google en blanco. En Extensiones, abre Apps Script.
2. Pulsa «Copiar código de prueba» en la demo o usa el contenido de `Prueba-Docs.gs` del paquete. Sustituye la función de ejemplo en el proyecto nuevo y guarda.
3. Recarga el documento. Coloca el cursor en un párrafo o celda, abre Organic Molecule Draw y elige «Dibujar molécula». Revisa los permisos solicitados por Google.
4. Dibuja y pulsa «Insertar». Selecciona solo la imagen en línea, abre el menú y pulsa «Editar molécula seleccionada». Prueba a cambiar de vista y pulsa «Actualizar».

## Probar el complemento de editor

En un nuevo proyecto independiente de Apps Script llamado Organic Molecule Draw, usa los tres archivos de `addon/` del paquete. Activa la visualización del manifiesto en la configuración del proyecto. Como alternativa para copiar de una vez, usa `Organic-Molecule-Draw.gs` y el mismo manifiesto. No mezcles las dos variantes.

En Implementar, abre Implementaciones de prueba, elige Complemento de editor y crea una prueba con el código más reciente y un documento de prueba. Guarda y ejecuta la prueba. [Guía de Google](https://developers.google.com/workspace/add-ons/how-tos/testing-editor-addons)

Esta versión no está aprobada ni publicada en Google Workspace Marketplace. La publicación requiere configurar el proyecto de Google Cloud y el consentimiento OAuth, completar la ficha y pasar la revisión de Google.

## Cómo se guarda

- El editor genera un PNG transparente y guarda las coordenadas, los átomos, los enlaces y la vista en propiedades del documento para ese script. El título alternativo de la imagen contiene el identificador de la revisión. Puedes modificar su descripción.
- Conserva la imagen en línea en el mismo documento y usa el mismo proyecto. Descargarla, cambiar su título alternativo o llevarla a otro documento puede impedir su edición. No importa imágenes químicas de otras aplicaciones.
- Al editar, se conserva la anchura y se recalcula la altura. Cada actualización genera otra revisión para poder recuperar las anteriores al deshacer. También mantiene independientes las copias en el mismo documento. Las revisiones ocupan espacio aunque se elimine la imagen. Si se alcanza el límite de almacenamiento, se interrumpe el guardado.
- No hay servicios de pago, seguimiento ni peticiones externas desde el editor. Solo se piden permisos para el documento abierto y la ventana del editor.

## English

Free, ad-free Google Docs Editor add-on for desktop. For a one-document trial, open a **new blank document**, choose Apps Script under Extensions, paste the contents of `Prueba-Docs.gs` over the sample function, save and reload the document. Open Organic Molecule Draw, choose Draw molecule, review the permissions and insert your drawing. Select just the inline image, choose Edit selected molecule, then Update.

Keep the same document, script project and image alt title. The editable data and previous revisions are stored in the script's document properties. Downloaded images do not contain editable data. Deleting the image does not erase stored revisions.

For a standalone Editor add-on test, use the three files in `addon/` in a new Apps Script project and follow [Google’s test deployment guide](https://developers.google.com/workspace/add-ons/how-tos/testing-editor-addons). This build has not been published in Google Workspace Marketplace.

## Desarrollo en el repositorio de Organic Draw

Con Node.js 22 o superior, ejecuta desde esta carpeta.

```sh
node build.mjs
node --test check.cjs
node check-ui.cjs
```

El último comando requiere Playwright con Chromium. La variable CHROME admite una ruta a Chromium. La compilación integra los archivos originales de Organic Draw en un HTML autónomo y genera las variantes de Apps Script en dist. El simulador del documento solo se carga en la demo. Las pruebas automáticas usan dobles de los servicios de Google.

Antes de publicar, comprobar con una cuenta real el cursor dentro de un párrafo, una lista y una celda, una pestaña secundaria, la edición tras cerrar y reabrir el documento, el duplicado, Deshacer, las dos configuraciones de idioma y la selección de una imagen ajena.
