# Trazo

Editor de moléculas orgánicas para Física y Química. Dibuja una estructura y compara sus fórmulas esquelética, semidesarrollada y abreviada. Funciona en el navegador sin instalar nada ni crear una cuenta.

[**Abrir Trazo**](https://alvaroiregui.github.io/trazo/)

<a href="https://alvaroiregui.github.io/trazo/"><img src="https://alvaroiregui.github.io/img/trazo.jpg" width="720" alt="Estructura de la aspirina en Trazo, con la paleta de anillos y grupos funcionales."></a>

## Primer dibujo · ¿Dónde está el doble enlace de la propanona?

1. Pulsa **Nuevo** y elige **Cetona** en **Grupos funcionales**.
2. Pulsa sobre el lienzo para colocar la molécula. Elige **Lineal** y **Abreviada** para ver CH₃–CO–CH₃.
3. Cambia a **Semidesarrollada** para ver el doble enlace con el oxígeno o a **Esquelética** para ver el esqueleto carbonado.
4. Pulsa **Generar nombre** para comprobar que se trata de la propanona.

También puedes dibujar enlaces simples, dobles y triples, añadir anillos y grupos funcionales y alternar entre cadenas lineales y en zigzag. El generador de nombres cubre estructuras sencillas de nivel escolar y no asigna estereoquímica.

## Guardar y compartir

- Para insertar un dibujo en apuntes o exámenes, usa **Exportar** y elige PNG o SVG.
- Para seguir editándolo en otro navegador o dispositivo, selecciona **Guardar dibujo editable** y abre después el archivo `.trazo` desde **Exportar**, con la opción **Abrir dibujo**.
- El último dibujo se guarda en el navegador. Los dibujos no se envían a ningún servidor.

## Uso local

Descarga el repositorio, descomprime el ZIP y abre `index.html`. La aplicación usa HTML, CSS y JavaScript sin dependencias externas.

Para ejecutar las pruebas con Node.js 20 o posterior, usa `node tests/editor.cjs`.

---

[Más proyectos de Álvaro Iregui](https://alvaroiregui.github.io/)
