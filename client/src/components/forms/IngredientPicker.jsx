import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown, LoaderCircle, Search } from 'lucide-react';
import useDebounce from '../../hooks/useDebounce.js';
import { useIngredients } from '../../hooks/useData.js';
import { FormField } from '../common/Common.jsx';
import styles from './IngredientPicker.module.css';

export default function IngredientPicker({ id, value, onChange, disabled = false, error, label = 'Ingredient' }) {
  const generatedId = useId();
  const inputId = id ?? `ingredient-${generatedId}`;
  const listId = `${inputId}-options`;
  const [text, setText] = useState(value?.name ?? '');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef(null);
  const term = useDebounce(text, 300);
  const { data: ingredients = [], isLoading, isError } = useIngredients(term);

  useEffect(() => {
    if (value) setText(value.name);
  }, [value?.id, value?.name]);

  function choose(ingredient) {
    onChange(ingredient);
    setText(ingredient.name);
    setOpen(false);
  }

  function handleKeyDown(event) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setOpen(true);
      setActive((current) => Math.min(current + 1, ingredients.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((current) => Math.max(current - 1, 0));
    } else if (event.key === 'Enter' && open && ingredients[active]) {
      event.preventDefault();
      choose(ingredients[active]);
    } else if (event.key === 'Escape') {
      setOpen(false);
    }
  }

  return (
    <FormField label={label} htmlFor={inputId} error={error}>
      <div className={styles.picker}>
        <div className={styles.inputWrap}>
          <Search size={18} aria-hidden="true" />
          <input
            ref={inputRef}
            id={inputId}
            role="combobox"
            autoComplete="off"
            aria-autocomplete="list"
            aria-expanded={open}
            aria-controls={listId}
            aria-activedescendant={open && ingredients[active] ? `${listId}-${ingredients[active].id}` : undefined}
            value={text}
            disabled={disabled}
            placeholder="Type an ingredient name"
            onFocus={() => { if (text) setOpen(true); }}
            onChange={(event) => {
              const next = event.target.value;
              setText(next);
              setOpen(true);
              setActive(0);
              if (value) onChange(null);
            }}
            onKeyDown={handleKeyDown}
            onBlur={() => window.setTimeout(() => setOpen(false), 120)}
          />
          <ChevronDown size={17} aria-hidden="true" />
        </div>
        {open && !disabled && text.trim() && (
          <ul id={listId} className={styles.options} role="listbox" aria-label="Ingredients">
            {isLoading && <li className={styles.message} role="status"><LoaderCircle size={16} /> Searching…</li>}
            {isError && <li className={styles.message}>Couldn’t load ingredients.</li>}
            {!isLoading && !isError && ingredients.map((ingredient, index) => (
              <li
                id={`${listId}-${ingredient.id}`}
                key={ingredient.id}
                role="option"
                aria-selected={value?.id === ingredient.id || active === index}
                className={active === index ? styles.active : ''}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => setActive(index)}
              >
                <button type="button" onClick={() => choose(ingredient)}>
                  <span><strong>{ingredient.name}</strong><small>{ingredient.category.replaceAll('_', ' ')} · {ingredient.baseUnit}{ingredient.isStaple ? ' · kitchen staple' : ''}</small></span>
                  {value?.id === ingredient.id && <Check size={17} />}
                </button>
              </li>
            ))}
            {!isLoading && !isError && ingredients.length === 0 && <li className={styles.message}>No matching ingredient.</li>}
          </ul>
        )}
      </div>
    </FormField>
  );
}
