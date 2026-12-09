import React from 'react';
import { Plus, Trash2 } from 'lucide-react';

const ingredientTypes = [
  ['flour', 'Flour'],
  ['water', 'Water'],
  ['salt', 'Salt'],
  ['starter', 'Starter'],
  ['other', 'Other ingredient'],
];

export default function RecipeComponentsEditor({ components, onChange, starters = [], t }) {
  const updateComponent = (componentIndex, updater) => {
    onChange(components.map((component, index) => index === componentIndex ? updater(component) : component));
  };

  return (
    <div className="col-span-full space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-400">Recipe components</p>
          <p className="mt-0.5 text-[10px] text-slate-400">Name sections such as Dough, Filling or Cream and define each section independently.</p>
        </div>
        <button
          type="button"
          onClick={() => onChange([...components, { name: `Component ${components.length + 1}`, ingredients: [{ name: '', grams: 0, type: 'other' }] }])}
          className="flex shrink-0 items-center gap-1 text-[10px] font-bold text-amber-600 hover:underline"
        >
          <Plus size={12} /> Add component
        </button>
      </div>

      {components.map((component, componentIndex) => (
        <div key={componentIndex} className="rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <label className="min-w-0 flex-1 text-[9px] font-bold uppercase tracking-wider text-slate-400">
              Component name
              <input
                value={component.name}
                onChange={event => updateComponent(componentIndex, current => ({ ...current, name: event.target.value }))}
                placeholder="e.g. Dough, Filling, Cream"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 p-2 text-[11px] font-bold normal-case tracking-normal text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </label>
            {component.ingredients?.some(ingredient => ingredient.type === 'starter') && (
              <label className="w-40 text-[9px] font-bold uppercase tracking-wider text-slate-400">
                Starter profile
                <select
                  value={component.starterName || 'default'}
                  onChange={event => updateComponent(componentIndex, current => ({ ...current, starterName: event.target.value }))}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 p-2 text-[10px] font-bold normal-case tracking-normal text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                >
                  <option value="default">Standard Starter</option>
                  {starters.filter(starter => starter.id !== 'standard-starter').map(starter => (
                    <option key={starter.id} value={starter.name}>{starter.name}</option>
                  ))}
                </select>
              </label>
            )}
            <button
              type="button"
              disabled={components.length === 1}
              onClick={() => onChange(components.filter((_, index) => index !== componentIndex))}
              className="mt-4 rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-500 disabled:cursor-not-allowed disabled:opacity-30 dark:hover:bg-rose-950/30"
              title="Remove component"
            >
              <Trash2 size={14} />
            </button>
          </div>

          <div className="space-y-2">
            {component.ingredients.map((ingredient, ingredientIndex) => (
              <div key={ingredientIndex} className="grid grid-cols-[minmax(0,1fr)_7rem_6rem_2rem] items-center gap-2">
                <input
                  value={ingredient.name}
                  onChange={event => updateComponent(componentIndex, current => ({
                    ...current,
                    ingredients: current.ingredients.map((item, index) => index === ingredientIndex ? { ...item, name: event.target.value } : item),
                  }))}
                  placeholder="Ingredient"
                  className="min-w-0 rounded-lg border border-slate-200 bg-white p-2 text-[11px] font-semibold dark:border-slate-700 dark:bg-slate-950"
                />
                <select
                  value={ingredient.type || 'other'}
                  onChange={event => updateComponent(componentIndex, current => ({
                    ...current,
                    ingredients: current.ingredients.map((item, index) => index === ingredientIndex ? { ...item, type: event.target.value } : item),
                  }))}
                  className="min-w-0 rounded-lg border border-slate-200 bg-white p-2 text-[10px] font-semibold dark:border-slate-700 dark:bg-slate-950"
                >
                  {ingredientTypes.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={ingredient.grams}
                    onChange={event => updateComponent(componentIndex, current => ({
                      ...current,
                      ingredients: current.ingredients.map((item, index) => index === ingredientIndex ? { ...item, grams: event.target.value } : item),
                    }))}
                    className="w-16 rounded-lg border border-slate-200 bg-white p-2 text-right text-[11px] font-bold dark:border-slate-700 dark:bg-slate-950"
                  />
                  <span className="text-[9px] text-slate-400">g</span>
                </div>
                <button
                  type="button"
                  disabled={component.ingredients.length === 1}
                  onClick={() => updateComponent(componentIndex, current => ({
                    ...current,
                    ingredients: current.ingredients.filter((_, index) => index !== ingredientIndex),
                  }))}
                  className="text-slate-400 hover:text-rose-500 disabled:opacity-30"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => updateComponent(componentIndex, current => ({
                ...current,
                ingredients: [...current.ingredients, { name: '', grams: 0, type: 'other' }],
              }))}
              className="flex items-center gap-1 text-[10px] font-bold text-slate-500 hover:text-amber-600"
            >
              <Plus size={11} /> Add ingredient
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
