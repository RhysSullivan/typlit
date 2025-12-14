// Configuration UI rendering for schema fields

import type { SchemaField } from './types';

const DEBOUNCE_DELAY = 300;

/**
 * Debounce helper for delayed execution
 */
function debounce<T extends (...args: any[]) => void>(fn: T, delay: number): T {
  let timeoutId: ReturnType<typeof setTimeout>;
  return ((...args: any[]) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), delay);
  }) as T;
}

/**
 * Render configuration UI for schema fields.
 * Takes a container element, schema fields, current config, and onChange callback.
 */
export function renderConfigUI(
  container: HTMLElement,
  schema: SchemaField[],
  config: Record<string, any>,
  onChange: (newConfig: Record<string, any>) => void
): void {
  container.innerHTML = '';
  container.style.display = 'block';
  
  const title = document.createElement('h3');
  title.textContent = 'Configuration';
  container.appendChild(title);
  
  // Create grid container
  const grid = document.createElement('div');
  grid.className = 'config-grid';
  container.appendChild(grid);
  
  // Debounced onChange for text inputs
  const debouncedOnChange = debounce(onChange, DEBOUNCE_DELAY);
  
  for (const field of schema) {
    const fieldWrapper = document.createElement('div');
    fieldWrapper.className = 'config-field';
    
    // Make text fields that look like numbers narrower
    const isNumeric = field.default && /^\d+$/.test(String(field.default));
    if (field.type === 'toggle' || field.type === 'color') {
      // These take less space
    } else if (field.type === 'text' && field.name.length > 12) {
      fieldWrapper.classList.add('full-width');
    }
    
    const label = document.createElement('label');
    label.textContent = field.name;
    if (field.desc) {
      label.title = field.desc;
    }
    fieldWrapper.appendChild(label);
    
    switch (field.type) {
      case 'toggle': {
        const toggleWrapper = document.createElement('div');
        toggleWrapper.className = 'toggle-wrapper';
        
        const toggle = document.createElement('div');
        toggle.className = 'toggle' + ((config[field.id] ?? field.default) ? ' active' : '');
        toggle.onclick = () => {
          const newValue = !toggle.classList.contains('active');
          toggle.classList.toggle('active', newValue);
          config[field.id] = newValue;
          onChange(config);
        };
        
        toggleWrapper.appendChild(toggle);
        fieldWrapper.appendChild(toggleWrapper);
        break;
      }
        
      case 'dropdown': {
        const select = document.createElement('select');
        for (const opt of field.options || []) {
          const option = document.createElement('option');
          option.value = opt.value;
          option.textContent = opt.display;
          if ((config[field.id] ?? field.default) === opt.value) {
            option.selected = true;
          }
          select.appendChild(option);
        }
        select.onchange = () => {
          config[field.id] = select.value;
          onChange(config);
        };
        fieldWrapper.appendChild(select);
        break;
      }
        
      case 'color': {
        const colorInput = document.createElement('input');
        colorInput.type = 'color';
        colorInput.value = config[field.id] ?? field.default ?? '#FFFFFF';
        colorInput.oninput = () => {
          config[field.id] = colorInput.value.toUpperCase();
          debouncedOnChange(config);
        };
        fieldWrapper.appendChild(colorInput);
        break;
      }
        
      default: {
        // text, datetime, etc
        const textInput = document.createElement('input');
        textInput.type = isNumeric ? 'number' : 'text';
        textInput.value = config[field.id] ?? field.default ?? '';
        textInput.placeholder = field.name;
        
        // Update on every keystroke with debounce
        textInput.oninput = () => {
          config[field.id] = textInput.value;
          debouncedOnChange(config);
        };
        
        fieldWrapper.appendChild(textInput);
        break;
      }
    }
    
    grid.appendChild(fieldWrapper);
  }
}
