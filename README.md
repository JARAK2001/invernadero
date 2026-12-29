# Raíz · Invernadero experimental

Prototipo local interactivo en Three.js para explorar un invernadero de guadua en Pescador, Caldono, Cauca.

## Ejecutar

```sh
npm install
npm run dev
```

Abre la URL que muestra Vite. `npm run build` genera la versión estática en `dist/`; `npm run preview` permite revisarla.

## Explorar

- Arrastra para girar; usa la rueda o gesto de pinza para acercar. El botón derecho permite desplazar.
- Selecciona perspectiva, vista superior o frontal. El botón de reinicio recupera la perspectiva inicial.
- Activa u oculta cubierta, plantas, riego y cotas desde el panel lateral.
- Pulsa una pieza para consultar su función. Oculta la cubierta para seleccionar con más facilidad los elementos interiores.
- Activa la simulación de riego para ver las gotas. No hay conexión a equipos físicos ni datos reales.

## Alcance físico

Base: 2 × 1 m. Alero propuesto: 1,15 m. Cumbrera: 1,50 m sobre la base. Ocho recipientes ilustrativos con lechugas, tanque exterior, bomba, tuberías, sensor ambiental, dos sondas de sustrato y caja de control ESP32. El tanque y la caja exterior necesitan espacio adicional. La brújula es ilustrativa, no define la orientación del terreno.

Este modelo permite estudiar distribución y acceso; no es un plano estructural ni un esquema eléctrico. Diámetros, amarres, apoyos y refuerzos son orientativos. Antes de construir hay que validar cargas de viento, anclajes, tratamiento de guadua, cubierta, drenaje, alimentación y protección eléctrica. El modelo no implica que la guadua de la casa haya sido inspeccionada.

Los umbrales de riego y ventilación se definirán con el cultivo y mediciones locales. La selección final de plantas sigue pendiente. No se incorpora IA en esta etapa.
