# Organic Draw

Editor de moléculas orgánicas para Física y Química. Dibuja una estructura y compara sus fórmulas esquelética, semidesarrollada y abreviada. Funciona en el navegador sin instalar nada ni crear una cuenta.

[**Abrir Organic Draw**](https://alvaroiregui.github.io/organic-draw/)

## Primer dibujo · ¿Dónde está el doble enlace de la propanona?

1. Pulsa **Nueva** y elige **Cetona** en **Grupos funcionales**.
2. Pulsa sobre el lienzo para colocar la molécula. Elige **Lineal** y **Abreviada** para ver CH₃–CO–CH₃.
3. Cambia a **Semidesarrollada** para ver el doble enlace con el oxígeno o a **Esquelética** para ver el esqueleto carbonado.

## Hacer una variante de una molécula

1. Activa el puntero (**V**) y arrastra el ratón desde un hueco para dibujar un recuadro. También puedes hacer doble clic en un átomo o enlace para seleccionar toda su molécula.
2. Pulsa **Duplicar** (Ctrl/⌘ D). Arrastra la copia para colocarla y elige una herramienta para editarla. **Esc** quita la selección.
3. **Borrar** (Supr) elimina solo lo seleccionado. Puedes deshacer cada cambio.

Para seleccionar todo el dibujo, usa Ctrl/⌘ A. Para desplazar el lienzo, arrastra con Mayús o con el botón central del ratón. En pantallas táctiles, arrastra el fondo con un dedo.

## Guardar y compartir

- Para pegar solo la selección, pulsa **Copiar imagen** en el menú del recuadro o usa Ctrl/⌘ C. El PNG siempre tendrá fondo transparente.
- Para insertar un dibujo en apuntes o exámenes, usa **Exportar** y elige PNG o SVG.
- Para seguir editándolo en otro navegador o dispositivo, selecciona **Guardar dibujo editable** y abre después el archivo `.organicdraw` desde **Exportar**, con la opción **Abrir dibujo**. También puedes abrir tus antiguos archivos `.trazo`.
- El último dibujo se guarda en el navegador. Los dibujos no se envían a ningún servidor.

## Uso local

Descarga el repositorio, descomprime el ZIP y abre `index.html`. La aplicación usa HTML, CSS y JavaScript sin dependencias externas.

Para comprobar el editor con Node.js 20 o posterior, ejecuta `node --test tests/*.cjs` en la carpeta del proyecto.

---

[Más proyectos de Álvaro Iregui](https://alvaroiregui.github.io/)
