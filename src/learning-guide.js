import { cultivationSystems, systemOrder } from './cultivation-data.js';
import './learning-guide.css';

export function mountLearningGuide(section, { onSelectSystem, onInspectComponent }) {
  section.innerHTML = `
    <div class="guide-heading">
      <div>
        <div class="eyebrow">Guía didáctica del invernadero</div>
        <h2 id="guide-title">Cómo elegir y construir cada sistema de cultivo</h2>
        <p>Compara cómo aprovecha la luz, el espacio vertical y el agua cada técnica dentro del mismo invernadero.</p>
      </div>
      <div class="guide-tabs" role="tablist" aria-label="Guía por sistema de cultivo">
        ${systemOrder.map(id => {
          const sys = cultivationSystems[id];
          return `<button type="button" role="tab" class="guide-tab" data-guide-system="${id}" aria-selected="false">${sys.shortName}</button>`;
        }).join('')}
      </div>
    </div>

    <div class="guide-hero card" id="guide-content" aria-live="polite"></div>

    <div class="card guide-compare">
      <div class="guide-compare-head">
        <h3>Comparativa rápida dentro del invernadero</h3>
        <span>Referencia en escala Prototipo (2 × 1 m = 2 m²)</span>
      </div>
      <div class="guide-table-wrap">
        <table class="guide-table">
          <thead>
            <tr>
              <th>Sistema</th>
              <th>Ocupación de suelo</th>
              <th>Plantas en 2 × 1 m</th>
              <th>Luz solar</th>
              <th>Ahorro de agua</th>
              <th>Resistencia sin luz eléctrica</th>
              <th>Modelo 3D</th>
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
                <td><button type="button" class="guide-view-btn" data-load-3d="${id}">Ver en 3D ↑</button></td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>`;

  const content = section.querySelector('#guide-content');
  const tabs = [...section.querySelectorAll('[data-guide-system]')];
  const rows = [...section.querySelectorAll('[data-compare-row]')];

  tabs.forEach(tab => tab.addEventListener('click', () => {
    onSelectSystem(tab.dataset.guideSystem, { scrollTo3d: false });
  }));

  section.querySelectorAll('[data-load-3d]').forEach(btn => btn.addEventListener('click', () => {
    onSelectSystem(btn.dataset.load3d, { scrollTo3d: true });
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
          <h4>Cómo funciona su sistema de riego</h4>
          <p>${edu.howIrrigated}</p>
          <div class="irrigation-chain" role="list">
            ${edu.irrigationSteps.map(step => `
              <button type="button" class="chain-step" data-focus-comp="${step.component}" title="Enfocar este componente en el visor 3D">
                <div><strong>${step.title}</strong><span>Enfocar en 3D ↗</span></div>
                <p>${step.text}</p>
              </button>
            `).join('')}
          </div>
        </article>

        <article class="guide-block guide-automation">
          <div>
            <h4>Control y aprendizaje con ESP32 en el invernadero</h4>
            <p>${edu.esp32Role}</p>
          </div>
          <div>
            <h4>Consejos clave antes de construir</h4>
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
