# Trazo

Editor de moléculas orgánicas para Física y Química. Dibuja una estructura y compara sus fórmulas esquelética, semidesarrollada y abreviada. Funciona en el navegador sin instalar nada ni crear una cuenta.

[**Abrir Trazo**](https://alvaroiregui.github.io/trazo/)

<a href="https://alvaroiregui.github.io/trazo/"><img src="https://alvaroiregui.github.io/img/trazo.jpg" width="720" alt="Ejemplo inicial en Trazo, con la paleta de anillos y grupos funcionales."></a>

## Primer dibujo · ¿Dónde está el doble enlace de la propanona?

1. Pulsa **Nueva** y elige **Cetona** en **Grupos funcionales**.
2. Pulsa sobre el lienzo para colocar la molécula. Elige **Lineal** y **Abreviada** para ver CH₃–CO–CH₃.
3. Cambia a **Semidesarrollada** para ver el doble enlace con el oxígeno o a **Esquelética** para ver el esqueleto carbonado.
4. Pulsa **Generar nombre** para comprobar que se trata de la propanona.

También puedes dibujar enlaces simples, dobles y triples, añadir anillos y grupos funcionales y alternar entre cadenas lineales y en zigzag. El generador de nombres cubre estructuras sencillas de nivel escolar y no asigna estereoquímica.

## Hacer una variante de una molécula

1. Activa el puntero (**V**) y arrastra el ratón desde un hueco para dibujar un recuadro. También puedes hacer doble clic en un átomo o enlace para seleccionar toda su molécula.
2. Pulsa **Duplicar** (Ctrl/⌘ D). Arrastra la copia para colocarla y elige una herramienta para editarla. **Esc** quita la selección.
3. Selecciona una molécula completa y pulsa **Nombre** para identificarla. **Borrar** (Supr) elimina solo lo seleccionado. Puedes deshacer cada cambio.

Para seleccionar todo el dibujo, usa Ctrl/⌘ A. Para desplazar el lienzo, arrastra con Mayús o con el botón central del ratón. En pantallas táctiles, arrastra el fondo con un dedo.

## Guardar y compartir

- Para pegar solo la selección, pulsa **Copiar imagen** en el menú del recuadro o usa Ctrl/⌘ C. El PNG siempre tendrá fondo transparente.
- Para insertar un dibujo en apuntes o exámenes, usa **Exportar** y elige PNG o SVG.
- Para seguir editándolo en otro navegador o dispositivo, selecciona **Guardar dibujo editable** y abre después el archivo `.trazo` desde **Exportar**, con la opción **Abrir dibujo**.
- El último dibujo se guarda en el navegador. Los dibujos no se envían a ningún servidor.

## Uso local

Descarga el repositorio, descomprime el ZIP y abre `index.html`. La aplicación usa HTML, CSS y JavaScript sin dependencias externas.

Para ejecutar las pruebas con Node.js 20 o posterior, usa `node tests/editor.cjs` y `node tests/selection.cjs`.

---

[Más proyectos de Álvaro Iregui](https://alvaroiregui.github.io/)
