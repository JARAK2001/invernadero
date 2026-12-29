# Raíz · Laboratorio de cultivo en invernadero

Plataforma interactiva de aprendizaje en Three.js para explorar un invernadero de guadua en Pescador, Caldono, Cauca, comparando cuatro sistemas de cultivo para espacios pequeños y la anatomía completa de sus sistemas de riego y control con ESP32.

## Sistemas de cultivo modelados en 3D

1. **Sistema piramidal en "A" (NFT / cascada en zigzag)**: estructura triangular con niveles escalonados a ambos lados para máxima exposición solar directa (sin sombra entre pisos), alimentada por distribuidor superior en "T", caída por gravedad en zigzag y retorno a tanque inferior cubierto.
2. **Torre vertical hidropónica / aeropónica en PVC de 6"**: columnas verticales con bolsillos a 45° ocupando menos de 0,5 m² por torre, cubeta reservorio en circuito cerrado, bomba sumergible, tubo central de subida de 1/2", difusor de lluvia superior y raíces colgantes en cascada oxigenada.
3. **Canaletas horizontales / tubos PVC de 4" apilados en pared**: bastidores laterales con tubos horizontales sujetos mediante abrazaderas, sustrato liviano ideal para fresas colgantes y aromáticas, columna distribuidora con llaves por piso, líneas de goteros y bajante colector de drenaje.
4. **Macetas y camas en suelo (goteo base)**: línea base tradicional en un nivel para comparar productividad, consumo de agua e inercia hídrica.

## Ejecutar

```sh
npm install
npm run dev
```

Abre la URL que muestra Vite. `npm run build` genera la versión estática en `dist/`; `npm run preview` permite revisarla.

## Explorar

- Arrastra para girar; usa la rueda o gesto de pinza para acercar. El botón derecho permite desplazar.
- Selecciona perspectiva, vista superior o frontal. El botón de reinicio recupera la perspectiva inicial.
- Activa u oculta cubierta, plantas, riego, **corte didáctico (interior)** y cotas desde el panel lateral.
- Con **Corte didáctico** y **Simular riego** activos puedes observar el flujo interno del agua, la bomba sumergida, el difusor de lluvia, la película NFT y las raíces dentro de los tubos.
- Consulta la **Guía didáctica de cultivos** debajo del visor para revisar por qué cada sistema es eficiente, qué cultivar, cómo opera su riego paso a paso (con botones para enfocar cada pieza en 3D) y cargar la lista sugerida de materiales.

## Alcance físico

Base: 2 × 1 m. Alero propuesto: 1,15 m. Cumbrera: 1,50 m sobre la base. Ocho recipientes ilustrativos con lechugas, tanque exterior, bomba, tuberías, sensor ambiental, dos sondas de sustrato y caja de control ESP32. El tanque y la caja exterior necesitan espacio adicional. La brújula es ilustrativa, no define la orientación del terreno.

Este modelo permite estudiar distribución y acceso; no es un plano estructural ni un esquema eléctrico. Diámetros, amarres, apoyos y refuerzos son orientativos. Antes de construir hay que validar cargas de viento, anclajes, tratamiento de guadua, cubierta, drenaje, alimentación y protección eléctrica. El modelo no implica que la guadua de la casa haya sido inspeccionada.

Los umbrales de riego y ventilación se definirán con el cultivo y mediciones locales. La selección final de plantas sigue pendiente. No se incorpora IA en esta etapa.
