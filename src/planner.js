import './planner.css';
import { cultivationSystems, systemOrder } from './cultivation-data.js';

const storageKey = 'raiz-project-planner-v1';
const categories = ['Estructura y cubierta', 'Cultivo', 'Riego', 'Electrónica y ventilación', 'Software y pruebas'];
const initialItems = [
  [0, 'Revisar la guadua disponible en casa', '', 'Medir largos y diámetros útiles.'],
  [0, 'Postes, travesaños y refuerzos de guadua', '', 'Definir el despiece según las uniones y la guadua disponible.'],
  [0, 'Uniones y anclajes', '', 'Definir apoyos y fijaciones en el lugar de montaje.'],
  [0, 'Película transparente para el techo', '', 'Medir los dos faldones y dejar margen para fijación.'],
  [0, 'Material para laterales y ventilación', '', 'Definir aberturas, malla o cortinas.'],
  [1, 'Macetas con drenaje', '8 unidades', 'Cantidad ilustrativa del modelo 3D.'],
  [1, 'Sustrato y semillas o plántulas', '', 'Elegir el cultivo antes de comprar.'],
  [2, 'Tanque con tapa y sensor de nivel mínimo', '1 de cada uno', 'Definir la capacidad según el consumo.'],
  [2, 'Bomba, filtro, tubería y conectores', '', 'Medir recorrido y probar el caudal.'],
  [2, 'Goteros', '8 unidades', 'Un gotero por maceta en el modelo.'],
  [3, 'ESP32 y caja de protección', '1 de cada uno', 'Prever un lugar accesible y protegido.'],
  [3, 'Sensor de temperatura y humedad del aire', '1 unidad', 'SHT40 como opción inicial.'],
  [3, 'Sondas de humedad del sustrato', '2 unidades', 'Calibrar con el sustrato elegido.'],
  [3, 'Fuente de alimentación, controlador de bomba y cableado', '', 'Elegirlos según la bomba.'],
  [3, 'Evaluar extractor y sombreo', '', 'Decidir después de medir la temperatura en el sitio.'],
  [4, 'Probar y calibrar sensores', '', 'Registrar temperatura y humedad en el sitio.'],
  [4, 'Probar riego con una maceta', '', 'Medir el agua aplicada y comprobar el corte con tanque vacío.'],
  [4, 'Enviar lecturas del ESP32 al sitio web', '', 'Guardar historial de sensores y eventos de riego.'],
  [4, 'Registrar observaciones del cultivo', '', 'Usar el historial para evaluar futuras sugerencias de IA.'],
];

export function mountPlanner(section) {
  section.innerHTML = `
    <div class="planner-heading">
      <div>
        <h2 id="planner-title">Materiales y tareas de construcción</h2>
        <p>Organiza las tuberías, accesorios de riego, sensores y pruebas según el sistema de cultivo que elijas.</p>
      </div>
      <output id="plan-progress" aria-live="polite"></output>
    </div>
    <div class="card planner-presets">
      <div>
        <strong>Cargar materiales sugeridos por sistema:</strong>
        <span>Reemplaza o inicia la lista con el despiece didáctico de cada técnica.</span>
      </div>
      <div class="preset-buttons">
        ${systemOrder.map(id => `<button type="button" class="plan-secondary" data-preset="${id}">${cultivationSystems[id].shortName}</button>`).join('')}
      </div>
    </div>
    <div class="planner-grid">
      <form class="card plan-form" id="plan-form">
        <h3 id="plan-form-title">Agregar elemento</h3>
        <label>Nombre<input name="itemName" required maxlength="100" placeholder="Ej. Manguera de riego"></label>
        <label>Categoría<select name="category">${categories.map((name, i) => `<option value="${i}">${name}</option>`).join('')}</select></label>
        <label>Cantidad <span>(opcional)</span><input name="quantity" maxlength="40" placeholder="Ej. 3 metros"></label>
        <label>Notas <span>(opcional)</span><textarea name="notes" maxlength="300" rows="3" placeholder="Medidas, proveedor u otros detalles"></textarea></label>
        <div class="plan-actions"><button class="plan-primary" type="submit">Agregar</button><button class="plan-secondary" type="button" id="cancel-edit" hidden>Cancelar</button></div>
        <p class="note" id="plan-storage">La lista se guarda en este navegador.</p>
        <p class="plan-feedback" role="status"></p>
      </form>
      <div class="plan-list" id="plan-list"></div>
    </div>`;

  const form = section.querySelector('form');
  const list = section.querySelector('#plan-list');
  const progress = section.querySelector('#plan-progress');
  const feedback = section.querySelector('.plan-feedback');
  const storageMessage = section.querySelector('#plan-storage');
  const title = section.querySelector('#plan-form-title');
  const submit = form.querySelector('[type="submit"]');
  const cancel = section.querySelector('#cancel-edit');
  const { itemName, category, quantity, notes } = form.elements;
  let items = initialItems.map(([category, name, quantity, notes], index) => ({
    id: `initial-${index}`, category, name, quantity, notes, done: false,
  }));
  let editingId = null;

  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(saved)) items = saved;
  } catch {
    storageMessage.textContent = 'No se pudo cargar la lista guardada.';
  }

  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(items));
      storageMessage.textContent = 'La lista se guarda en este navegador.';
    } catch {
      storageMessage.textContent = 'El navegador no pudo guardar los cambios.';
    }
  }

  function updateProgress() {
    progress.textContent = `${items.filter(item => item.done).length} de ${items.length} listos`;
  }

  function resetForm() {
    editingId = null;
    form.reset();
    title.textContent = 'Agregar elemento';
    submit.textContent = 'Agregar';
    cancel.hidden = true;
  }

  function makeItem(item) {
    const row = document.createElement('li');
    row.className = 'plan-row';
    row.innerHTML = `
      <label class="plan-check"><input type="checkbox"><span></span></label>
      <div class="plan-meta"><strong></strong><p></p></div>
      <div class="plan-actions"><button type="button" class="plan-secondary">Editar</button><button type="button" class="plan-secondary">Quitar</button></div>`;
    const checkbox = row.querySelector('input');
    checkbox.checked = item.done;
    row.querySelector('.plan-check span').textContent = item.name;
    row.querySelector('strong').textContent = item.quantity || 'Cantidad por definir';
    row.querySelector('.plan-meta p').textContent = item.notes;
    checkbox.addEventListener('change', () => {
      item.done = checkbox.checked;
      save();
      updateProgress();
    });

    const [edit, remove] = row.querySelectorAll('button');
    edit.setAttribute('aria-label', `Editar ${item.name}`);
    remove.setAttribute('aria-label', `Quitar ${item.name}`);
    edit.addEventListener('click', () => {
      editingId = item.id;
      itemName.value = item.name;
      category.value = item.category;
      quantity.value = item.quantity;
      notes.value = item.notes;
      title.textContent = 'Editar elemento';
      submit.textContent = 'Guardar cambios';
      cancel.hidden = false;
      feedback.textContent = '';
      itemName.focus();
    });
    remove.addEventListener('click', () => {
      if (!window.confirm(`¿Quitar «${item.name}» de la lista?`)) return;
      items = items.filter(entry => entry.id !== item.id);
      if (editingId === item.id) resetForm();
      save();
      render();
      feedback.textContent = 'Elemento quitado.';
    });
    return row;
  }

  function render() {
    const open = new Map([...list.querySelectorAll('details')].map(group => [group.dataset.category, group.open]));
    list.replaceChildren();
    categories.forEach((name, index) => {
      const entries = items.filter(item => item.category === index);
      const group = document.createElement('details');
      group.dataset.category = index;
      group.className = 'card plan-group';
      group.open = open.get(String(index)) ?? index === 0;
      const summary = document.createElement('summary');
      summary.textContent = `${name} · ${entries.length}`;
      group.append(summary);
      if (entries.length) {
        const rows = document.createElement('ul');
        rows.append(...entries.map(makeItem));
        group.append(rows);
      } else {
        const empty = document.createElement('p');
        empty.className = 'note';
        empty.textContent = 'Esta categoría está vacía.';
        group.append(empty);
      }
      list.append(group);
    });
    updateProgress();
  }

  itemName.addEventListener('input', () => itemName.setCustomValidity(''));
  cancel.addEventListener('click', () => {
    resetForm();
    itemName.setCustomValidity('');
    itemName.focus();
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const name = itemName.value.trim();
    if (!name) {
      itemName.setCustomValidity('Escribe un nombre para el elemento.');
      itemName.reportValidity();
      return;
    }
    const fields = { name, category: Number(category.value), quantity: quantity.value.trim(), notes: notes.value.trim() };
    const existing = items.find(item => item.id === editingId);
    if (existing) Object.assign(existing, fields);
    else items.push({ ...fields, id: crypto.randomUUID(), done: false });
    save();
    resetForm();
    render();
    list.querySelector(`[data-category="${fields.category}"]`).open = true;
    feedback.textContent = existing ? 'Cambios guardados en la lista.' : 'Elemento agregado.';
  });

  render();

  function loadPreset(systemId, confirmReplace = true) {
    const sys = cultivationSystems[systemId];
    if (!sys?.plannerItems) return;
    if (confirmReplace && items.some(i => i.done) && !window.confirm(`¿Cargar la lista sugerida para «${sys.name}»? Se reemplazará la lista actual.`)) {
      return;
    }
    items = sys.plannerItems.map(([cat, name, quantity, note], idx) => ({
      id: `${systemId}-${idx}`,
      category: cat,
      name,
      quantity,
      notes: note,
      done: false,
    }));
    resetForm();
    save();
    render();
    section.querySelectorAll('[data-preset]').forEach(btn => {
      btn.classList.toggle('preset-active', btn.dataset.preset === systemId);
    });
    feedback.textContent = `Lista actualizada para: ${sys.shortName}.`;
  }

  section.querySelectorAll('[data-preset]').forEach(btn => {
    btn.addEventListener('click', () => loadPreset(btn.dataset.preset, true));
  });

  return { loadPreset };
}
