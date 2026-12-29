import { cultivationSystems, systemOrder } from './cultivation-data.js';
import './learning-guide.css';

export function mountLearningGuide({ guideSection, compareSection, onSelectSystem, onInspectComponent, onOpenLab }) {
  guideSection.innerHTML = `
    <div class="section-page">
      <div class="guide-heading">
        <div>
          <div class="eyebrow">Guía paso a paso del sistema</div>
          <h2 id="guide-title">Cómo funciona este método de cultivo</h2>
          <p>Estudia la geometría solar, los cultivos recomendados y cada etapa del circuito de riego.</p>
        </div>
        <div class="guide-head-actions">
          <div class="guide-tabs" role="tablist" aria-label="Elegir sistema para estudiar">
            ${systemOrder.map(id => {
              const sys = cultivationSystems[id];
              return `<button type="button" role="tab" class="guide-tab" data-guide-system="${id}" aria-selected="false">${sys.shortName}</button>`;
            }).join('')}
          </div>
          <button type="button" class="go-lab-btn" id="guide-open-lab">Abrir en Laboratorio 3D ↗</button>
        </div>
      </div>

      <div class="guide-hero card" id="guide-content" aria-live="polite"></div>
    </div>`;

  compareSection.innerHTML = `
    <div class="section-page">
      <div class="guide-heading">
        <div>
          <div class="eyebrow">Comparativa para espacios pequeños</div>
          <h2 id="compare-title">¿Qué sistema elegir para tu invernadero?</h2>
          <p>Compara capacidad en 2 × 1 m, consumo de agua, luz solar y tolerancia ante cortes eléctricos.</p>
        </div>
      </div>

      <div class="compare-cards-grid">
        ${systemOrder.map(id => {
          const s = cultivationSystems[id];
          return `<article class="card compare-card" data-compare-card="${id}">
            <div class="compare-card-top">
              <span class="guide-badge">${s.badge}</span>
              <b class="plant-pill">${s.capacities.prototype.plants} plantas / 2 m²</b>
            </div>
            <h3>${s.name}</h3>
            <p>${s.description}</p>
            <dl class="compare-specs">
              <div><dt>Espacio en suelo</dt><dd>${s.footprintLabel}</dd></div>
              <div><dt>Exposición solar</dt><dd>${s.sunExposure}</dd></div>
              <div><dt>Ahorro de agua</dt><dd>${s.waterSaving}</dd></div>
              <div><dt>Sin energía eléctrica</dt><dd>${s.powerTolerance}</dd></div>
              <div><dt>Dificultad de armado</dt><dd>${s.difficulty}</dd></div>
            </dl>
            <div class="compare-card-actions">
              <button type="button" class="guide-view-btn primary" data-load-3d="${id}">Explorar modelo 3D</button>
              <button type="button" class="guide-view-btn" data-open-guide="${id}">Leer guía detallada</button>
            </div>
          </article>`;
        }).join('')}
      </div>

      <div class="card guide-compare">
        <div class="guide-compare-head">
          <h3>Tabla resumen de referencia</h3>
          <span>Base comparativa: Prototipo de 2,0 × 1,0 m (2 m²)</span>
        </div>
        <div class="guide-table-wrap">
          <table class="guide-table">
            <thead>
              <tr>
                <th>Sistema</th>
                <th>Ocupación</th>
                <th>Capacidad (2 × 1 m)</th>
                <th>Luz solar</th>
                <th>Ahorro hídrico</th>
                <th>Respaldo sin luz</th>
                <th>Acción</th>
              </tr>
            </thead>
            <tbody>
              ${systemOrder.map(id => {
                const s = cultivationSystems[id];
                return `<tr data-compare-row="${id}">
                  <td><strong>${s.shortName}</strong><small>${s.badge}</small></td>
                  <td>${s.footprintLabel}</td>
                  <td><b class="plant-pill">${s.capacities.prototype.plants} plantas</b></td>
                  <td>${s.sunExposure}</td>
                  <td>${s.waterSaving}</td>
                  <td>${s.powerTolerance}</td>
                  <td><button type="button" class="guide-view-btn" data-load-3d="${id}">Ver en 3D</button></td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>`;

  const content = guideSection.querySelector('#guide-content');
  const tabs = [...guideSection.querySelectorAll('[data-guide-system]')];
  const rows = [...compareSection.querySelectorAll('[data-compare-row]')];
  const cards = [...compareSection.querySelectorAll('[data-compare-card]')];

  guideSection.querySelector('#guide-open-lab').addEventListener('click', () => onOpenLab());

  tabs.forEach(tab => tab.addEventListener('click', () => {
    onSelectSystem(tab.dataset.guideSystem, { targetView: 'guide' });
  }));

  compareSection.querySelectorAll('[data-load-3d]').forEach(btn => btn.addEventListener('click', () => {
    onSelectSystem(btn.dataset.load3d, { targetView: 'lab' });
  }));

  compareSection.querySelectorAll('[data-open-guide]').forEach(btn => btn.addEventListener('click', () => {
    onSelectSystem(btn.dataset.openGuide, { targetView: 'guide' });
  }));

  function render(systemId, size = 'prototype') {
    const sys = cultivationSystems[systemId] ?? cultivationSystems.pyramid;
    const cap = sys.capacities[size];
    const edu = sys.education;

    tabs.forEach(tab => {
      const active = tab.dataset.guideSystem === systemId;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', String(active));
    });
    rows.forEach(row => row.classList.toggle('active-row', row.dataset.compareRow === systemId));
    cards.forEach(card => card.classList.toggle('active-card', card.dataset.compareCard === systemId));

    content.innerHTML = `
      <div class="guide-banner">
        <div>
          <span class="guide-badge">${sys.badge}</span>
          <h3>${sys.name}</h3>
          <p>${edu.whatIsIt}</p>
        </div>
        <div class="guide-kpis">
          <div><b>${cap.plants}</b><small>Plantas (${size === 'mini' ? 'Mini 60×40 cm' : size === 'full' ? 'Completo 6×3 m' : 'Prototipo 2×1 m'})</small></div>
          <div><b>${sys.waterSaving.split(' ')[0]} %</b><small>Ahorro estimado de agua</small></div>
          <div><b>${sys.difficulty.split(' ')[0]}</b><small>Complejidad de montaje</small></div>
        </div>
      </div>

      <div class="guide-grid">
        <article class="guide-block">
          <h4>¿Por qué es tan eficiente en espacios pequeños?</h4>
          <p>${edu.whyEfficient}</p>
          <h4>Cultivos ideales</h4>
          <ul class="crop-list">
            ${edu.idealCrops.map(c => `<li><strong>${c.name}:</strong> ${c.detail}</li>`).join('')}
          </ul>
        </article>

        <article class="guide-block">
          <h4>Recorrido del agua y piezas del sistema de riego</h4>
          <p>${edu.howIrrigated}</p>
          <div class="irrigation-chain" role="list">
            ${edu.irrigationSteps.map(step => `
              <button type="button" class="chain-step" data-focus-comp="${step.component}" title="Ir al Laboratorio 3D y abrir la ficha de esta pieza">
                <div><strong>${step.title}</strong><span>Ver pieza en 3D ↗</span></div>
                <p>${step.text}</p>
              </button>
            `).join('')}
          </div>
        </article>

        <article class="guide-block guide-automation">
          <div>
            <h4>Control y aprendizaje con ESP32</h4>
            <p>${edu.esp32Role}</p>
          </div>
          <div>
            <h4>Consejos prácticos antes de construir</h4>
            <ul class="tip-list">
              ${edu.tips.map(tip => `<li>${tip}</li>`).join('')}
            </ul>
          </div>
        </article>
      </div>`;

    content.querySelectorAll('[data-focus-comp]').forEach(btn => {
      btn.addEventListener('click', () => onInspectComponent(btn.dataset.focusComp));
    });
  }

  return { render };
}
