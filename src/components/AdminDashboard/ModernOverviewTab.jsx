import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ChefHat,
  ChevronDown,
  CircleDollarSign,
  ClipboardList,
  Clock3,
  Droplets,
  FlaskConical,
  Package,
  RefreshCw,
  ShoppingCart,
  SlidersHorizontal,
  Wheat
} from 'lucide-react';

const statusStyles = {
  DRAFT: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  IN_PRODUCTION: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  LOCKED: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  BAKED: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
  COMPLETED: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
};

const batchStatusOptions = [
  { id: 'DRAFT', label: 'Draft', short: 'D' },
  { id: 'IN_PRODUCTION', label: 'In production', short: 'P' },
  { id: 'BAKED', label: 'Baked', short: 'B' },
  { id: 'COMPLETED', label: 'Completed', short: 'C' }
];

const formatNumber = (value, digits = 0) => Number(value || 0).toLocaleString(undefined, {
  minimumFractionDigits: digits,
  maximumFractionDigits: digits
});

function Metric({ icon: Icon, label, value, detail, tone = 'amber' }) {
  const tones = {
    amber: 'bg-amber-500/10 text-amber-600 dark:text-amber-300',
    blue: 'bg-sky-500/10 text-sky-600 dark:text-sky-300',
    green: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-300',
    slate: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
  };

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-4">
        <span className="text-xs font-bold uppercase tracking-[0.16em] text-slate-400">{label}</span>
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}>
          <Icon size={17} strokeWidth={2.2} />
        </span>
      </div>
      <div className="mt-5 flex items-baseline gap-2">
        <strong className="font-mono text-3xl font-black tracking-tight text-slate-900 dark:text-white">{value}</strong>
        <span className="text-xs font-semibold text-slate-400">{detail}</span>
      </div>
    </div>
  );
}

function SectionHeading({ icon: Icon, title, detail, action, surface = 'light' }) {
  const isDarkSurface = surface === 'dark';
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${isDarkSurface ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>
          <Icon size={17} />
        </span>
        <div>
          <h3 className={`text-sm font-extrabold ${isDarkSurface ? 'text-white' : 'text-slate-900 dark:text-white'}`}>{title}</h3>
          {detail && <p className="mt-0.5 text-xs text-slate-400">{detail}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

export default function ModernOverviewTab({
  t,
  loading,
  calculations,
  loadAllData,
  getBatchShortages,
  handleCopyShoppingList,
  copiedShoppingList,
  selectedCalculationBatchId,
  batches = [],
  handleBatchFilterChange,
  handleUpdateBatchStatus,
  orders = [],
  formatSlotLabel,
  showOverviewFinancials,
  setShowOverviewFinancials,
  calculateBatchRevenue,
  calculateBatchCost,
  handleToggleOrdersLimit,
  starterOverrides = {},
  setStarterOverrides,
  starterWasteFactor = 10,
  starterReserve = {},
  setStarterReserve,
  starters = [],
  availableStarterSeed = {},
  setAvailableStarterSeed,
  starterPresetRatio = {},
  setStarterPresetRatio,
  isProMode = false
}) {
  const [enableTempCalibrator, setEnableTempCalibrator] = useState(() => localStorage.getItem('enableTempCalibrator') === 'true');
  const [ambientTemp, setAmbientTemp] = useState(() => parseFloat(localStorage.getItem('ambientTemp')) || 21);
  const [enableRatioAutoCalc, setEnableRatioAutoCalc] = useState(() => localStorage.getItem('enableRatioAutoCalc') === 'true');
  const [showFormulaSim, setShowFormulaSim] = useState(false);
  const [simFlourKg, setSimFlourKg] = useState(10);
  const [simHydration, setSimHydration] = useState(75);
  const [simStarterPct, setSimStarterPct] = useState(20);
  const [simSaltPct, setSimSaltPct] = useState(2);
  const [bulkTimerSeconds, setBulkTimerSeconds] = useState(null);
  const [finalTimerSeconds, setFinalTimerSeconds] = useState(null);
  const [bulkTimerActive, setBulkTimerActive] = useState(false);
  const [finalTimerActive, setFinalTimerActive] = useState(false);

  useEffect(() => localStorage.setItem('enableTempCalibrator', String(enableTempCalibrator)), [enableTempCalibrator]);
  useEffect(() => localStorage.setItem('ambientTemp', String(ambientTemp)), [ambientTemp]);
  useEffect(() => localStorage.setItem('enableRatioAutoCalc', String(enableRatioAutoCalc)), [enableRatioAutoCalc]);
  const resetBulkTimer = () => { setBulkTimerSeconds(Math.round((enableTempCalibrator ? adjustedBulkTime : 6) * 3600)); setBulkTimerActive(false); };
  const resetFinalTimer = () => { setFinalTimerSeconds(Math.round((enableTempCalibrator ? adjustedFinalTime : 2.5) * 3600)); setFinalTimerActive(false); };
  useEffect(() => { resetBulkTimer(); }, [enableTempCalibrator, ambientTemp]);
  useEffect(() => { resetFinalTimer(); }, [enableTempCalibrator, ambientTemp]);
  useEffect(() => {
    if (!bulkTimerActive || bulkTimerSeconds <= 0) return undefined;
    const timer = setInterval(() => setBulkTimerSeconds(seconds => seconds - 1), 1000);
    return () => clearInterval(timer);
  }, [bulkTimerActive, bulkTimerSeconds]);
  useEffect(() => {
    if (!finalTimerActive || finalTimerSeconds <= 0) return undefined;
    const timer = setInterval(() => setFinalTimerSeconds(seconds => seconds - 1), 1000);
    return () => clearInterval(timer);
  }, [finalTimerActive, finalTimerSeconds]);

  const summary = calculations?.summary || {};
  const shortages = calculations ? getBatchShortages() : [];
  const selectedBatch = selectedCalculationBatchId !== 'all'
    ? batches.find(batch => batch.id === selectedCalculationBatchId)
    : batches.find(batch => ['IN_PRODUCTION', 'LOCKED', 'DRAFT'].includes(batch.status));
  const activeBatch = selectedBatch || batches[0];
  const displayOrders = activeBatch
    ? orders.filter(order => order.batchId === activeBatch.id)
    : orders.filter(order => ['CONFIRMED', 'IN_PRODUCTION', 'READY_FOR_PICKUP'].includes(order.status));
  const revenue = calculateBatchRevenue();
  const cost = calculateBatchCost();
  const profit = revenue - cost;
  const margin = revenue > 0 ? (profit / revenue) * 100 : 0;
  const productBreakdown = calculations?.productBreakdown || [];
  const nextStatus = activeBatch?.status === 'DRAFT'
    ? 'IN_PRODUCTION'
    : ['IN_PRODUCTION', 'LOCKED'].includes(activeBatch?.status)
      ? 'BAKED'
      : activeBatch?.status === 'BAKED' ? 'COMPLETED' : null;
  const rateMultiplier = Math.pow(2, (ambientTemp - 21) / 5);
  const adjustedBulkTime = 6 / rateMultiplier;
  const adjustedFinalTime = 2.5 / rateMultiplier;
  const getStarterValue = (state, name, fallback) => (
    typeof state === 'object' && state !== null
      ? state[name] !== undefined ? state[name] : fallback
      : state !== undefined && state !== '' ? state : fallback
  );
  const updateStarterValue = (setter, state, name, value) => {
    if (typeof state === 'object' && state !== null) setter({ ...state, [name]: value });
    else setter(value);
  };
  const starterPlans = (summary.startersBreakdown || []).map((starter) => {
    const activeName = starterOverrides[starter.name] || starter.name;
    const profile = starters.find(item => item.name === activeName) || {
      id: activeName,
      name: activeName,
      seedParts: 1,
      flourParts: 2,
      waterParts: 2,
      floursBreakdown: [{ name: 'Manitoba', percentage: 100 }]
    };
    const target = Math.ceil(starter.grams || 0);
    const scaledTarget = Math.ceil(target * (1 + (starterWasteFactor / 100)));
    const seedVal = parseFloat(getStarterValue(availableStarterSeed, activeName, 100)) || 0;
    const reserveVal = parseFloat(getStarterValue(starterReserve, activeName, 100)) || 0;
    const ratio = getStarterValue(starterPresetRatio, activeName, `${profile.seedParts || 1}:${profile.flourParts || 2}:${profile.waterParts || 2}`);
    const totalTarget = scaledTarget + reserveVal;
    const parts = String(ratio).split(':').map(Number);
    const totalParts = (parts[0] || 1) + (parts[1] || 2) + (parts[2] || 2);
    const idealSeed = Math.floor(totalTarget / 3);
    const directSeed = seedVal > 0 ? Math.min(seedVal, idealSeed > 0 ? idealSeed : seedVal) : 0;
    const neededAddition = Math.max(0, totalTarget - directSeed);
    const directFlour = Math.ceil(neededAddition / 2);
    const directWater = Math.ceil(neededAddition / 2);
    const autoSeed = Math.ceil((totalTarget / totalParts) * (parts[0] || 1));
    const autoFlour = Math.ceil((totalTarget / totalParts) * (parts[1] || 2));
    const autoWater = Math.ceil((totalTarget / totalParts) * (parts[2] || 2));
    return { ...starter, activeName, profile, target, scaledTarget, seedVal, reserveVal, ratio, totalTarget, directSeed, directFlour, directWater, autoSeed, autoFlour, autoWater };
  }).filter(plan => plan.target > 0);

  const mixingGroups = Object.values(productBreakdown.reduce((groups, item) => {
    if (!item.quantity) return groups;
    const flour = item.flour / item.quantity;
    const water = item.water / item.quantity;
    const starter = item.starter / item.quantity;
    const salt = item.salt / item.quantity;
    const extras = Object.values(item.extraIngredients || {}).reduce((total, value) => total + Number(value || 0), 0) / item.quantity;
    const flourMix = Object.entries(item.floursBreakdown || {}).map(([name, grams]) => `${name}:${flour > 0 ? Math.round((grams / item.flour) * 100) : grams}`).sort().join(',');
    const extrasMix = Object.entries(item.extraIngredients || {}).map(([name, grams]) => `${name}:${flour > 0 ? Math.round((grams / item.flour) * 100) : grams}`).sort().join(',');
    const componentMix = (item.components || []).map(component => `${component.name}:${component.ingredients.map(ingredient => `${ingredient.name}:${Math.round(ingredient.grams / item.quantity)}`).join('|')}`).join(';');
    const key = `${flour > 0 ? Math.round((water / flour) * 100) : 0}-${starter}-${flourMix}-${extrasMix}-${componentMix}`;
    if (!groups[key]) groups[key] = { products: [], flour: 0, water: 0, starter: 0, salt: 0, extras: 0, flourBreakdown: {}, extraIngredients: {}, components: item.components || [], portions: [], hydration: flour > 0 ? Math.round((water / flour) * 100) : 0 };
    const group = groups[key];
    group.flour += item.flour;
    group.water += item.water;
    group.starter += item.starter;
    group.salt += item.salt;
    group.extras += extras * item.quantity;
    if (!group.products.includes(item.productName)) group.products.push(item.productName);
    Object.entries(item.floursBreakdown || {}).forEach(([name, grams]) => { group.flourBreakdown[name] = (group.flourBreakdown[name] || 0) + grams; });
    Object.entries(item.extraIngredients || {}).forEach(([name, grams]) => { group.extraIngredients[name] = (group.extraIngredients[name] || 0) + grams; });
    group.portions.push({ productName: item.productName, size: item.variantSize, quantity: item.quantity, weight: flour + water + starter + salt + extras });
    return groups;
  }, {}));
  const formatTime = (seconds) => {
    if (seconds === null || Number.isNaN(seconds)) return '00:00:00';
    return [Math.floor(seconds / 3600), Math.floor((seconds % 3600) / 60), seconds % 60].map(value => String(value).padStart(2, '0')).join(':');
  };
  const formatDuration = (hours) => `${Math.floor(hours)}h ${Math.round((hours - Math.floor(hours)) * 60)}m`;
  const formulaFlour = simFlourKg * 1000;
  const formulaWater = formulaFlour * simHydration / 100;
  const formulaStarter = formulaFlour * simStarterPct / 100;
  const formulaSalt = formulaFlour * simSaltPct / 100;
  const formulaTotal = formulaFlour + formulaWater + formulaStarter + formulaSalt;

  return (
    <div className={`no-print animate-rise pb-8 ${isProMode ? 'space-y-4' : 'space-y-6'}`}>
      <header className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div>
          <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-amber-600 dark:text-amber-400">
            <span className="h-2 w-2 rounded-full bg-emerald-500" /> Live operations
          </div>
          <h2 className="text-3xl font-black tracking-tight text-slate-950 dark:text-white">Bakery overview</h2>
          {!isProMode && <p className="mt-2 max-w-xl text-sm text-slate-500 dark:text-slate-400">A clear view of what is baking, what needs attention, and what the next move is.</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setShowFormulaSim(!showFormulaSim)} className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs font-bold text-amber-700 dark:text-amber-300">
            {showFormulaSim ? 'Hide Formula Simulator' : 'Dough Formula Simulator'}
          </button>
          <label className="relative">
            <span className="sr-only">Select batch</span>
            <select
              value={selectedCalculationBatchId}
              onChange={handleBatchFilterChange}
              className="min-w-[220px] appearance-none rounded-xl border border-slate-200 bg-white py-2.5 pl-3 pr-10 text-xs font-bold text-slate-700 shadow-sm outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
            >
              <option value="all">{t('activeQueueOption', { defaultValue: 'Live queue' })}</option>
              {batches.map(batch => (
                <option key={batch.id} value={batch.id}>
                  {new Date(batch.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} · {batch.status}
                </option>
              ))}
            </select>
            <ChevronDown size={15} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
          </label>
          <button
            type="button"
            onClick={loadAllData}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 shadow-sm transition hover:border-amber-400 hover:text-amber-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin text-amber-500' : 'text-slate-400'} />
            Sync
          </button>
        </div>
      </header>

      {showFormulaSim && (
        <section className="saas-card space-y-5 p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white">Interactive Baker's Percentage & Hydration Simulator</h3>
              <p className="mt-1 text-xs text-slate-500">Adjust flour and baker's percentages to estimate dough weight and loaf yield.</p>
            </div>
            <button type="button" onClick={() => setShowFormulaSim(false)} className="text-xs font-bold text-slate-500">Close</button>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            {[
              ['Total Flour Weight', simFlourKg, setSimFlourKg, 1, 50, 0.5, 'kg'],
              ['Hydration', simHydration, setSimHydration, 60, 90, 1, '%'],
              ['Levain / Starter', simStarterPct, setSimStarterPct, 10, 35, 1, '%'],
              ['Salt', simSaltPct, setSimSaltPct, 1, 3.5, 0.1, '%']
            ].map(([label, value, setValue, min, max, step, unit]) => (
              <label key={label} className="space-y-2 rounded-xl border border-slate-200 p-3 text-xs font-bold text-slate-600 dark:border-slate-700 dark:text-slate-300">
                <span className="flex justify-between gap-2"><span>{label}</span><span>{value}{unit}</span></span>
                <input type="range" min={min} max={max} step={step} value={value} onChange={event => setValue(Number(event.target.value))} className="saas-slider" />
              </label>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[['Flour', formulaFlour], ['Water', formulaWater], ['Levain', formulaStarter], ['Salt', formulaSalt]].map(([label, grams]) => (
              <div key={label} className="rounded-xl bg-slate-100 p-3 dark:bg-slate-800">
                <span className="block text-xs font-bold text-slate-500">{label}</span>
                <strong className="font-mono text-sm text-slate-900 dark:text-white">{label === 'Salt' ? `${grams} g` : `${(grams / 1000).toFixed(2)} kg`}</strong>
                <span className="block text-xs text-slate-500">{(grams / formulaTotal * 100).toFixed(1)}% of dough</span>
              </div>
            ))}
          </div>
          <p className="text-sm font-black text-emerald-600 dark:text-emerald-400">
            {(formulaTotal / 1000).toFixed(2)} kg total dough (~{(formulaTotal / 820).toFixed(1)} loaves @ 820g)
          </p>
          <div className="flex h-4 overflow-hidden rounded-full" aria-label="Dough composition">
            {[[formulaFlour, 'bg-amber-500'], [formulaWater, 'bg-blue-500'], [formulaStarter, 'bg-orange-500'], [formulaSalt, 'bg-emerald-500']].map(([grams, color]) => (
              <div key={color} className={color} style={{ width: `${grams / formulaTotal * 100}%` }} />
            ))}
          </div>
        </section>
      )}

      {loading ? (
        <div className="flex min-h-[360px] items-center justify-center rounded-3xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="text-center">
            <RefreshCw size={24} className="mx-auto animate-spin text-amber-500" />
            <p className="mt-3 text-xs font-bold uppercase tracking-wider text-slate-400">Updating the bakery plan</p>
          </div>
        </div>
      ) : !calculations ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-20 text-center dark:border-slate-700 dark:bg-slate-900">
          <ChefHat size={30} className="mx-auto text-amber-500" />
          <h3 className="mt-4 text-lg font-extrabold text-slate-900 dark:text-white">Nothing to prepare yet</h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-500 dark:text-slate-400">
            {t('noCalculationsDesc', { defaultValue: 'There are no active orders scheduled for this view.' })}
          </p>
          <button type="button" onClick={loadAllData} className="mt-6 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-amber-600">
            Reload data
          </button>
        </div>
      ) : (
        <>
          <section className="grid grid-cols-2 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Metric icon={ClipboardList} label="Orders" value={summary.totalActiveOrders ?? calculations.ordersCount ?? 0} detail="active" tone="amber" />
            <Metric icon={Package} label="Products" value={summary.totalProductsCount ?? productBreakdown.reduce((total, item) => total + (item.quantity || 0), 0)} detail="loaves" tone="blue" />
            <Metric icon={Wheat} label="Flour" value={formatNumber(summary.totalFlourGrams / 1000, 1)} detail="kg" tone="green" />
            <Metric icon={ClipboardList} label="Dough" value={formatNumber(summary.totalDoughWeightGrams / 1000, 1)} detail="kg" tone="slate" />
          </section>

          <section className="grid grid-cols-1 gap-6">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <SectionHeading
                icon={Clock3}
                title={activeBatch ? `Batch ${activeBatch.id.slice(0, 8).toUpperCase()}` : 'Production plan'}
                detail={activeBatch ? new Date(activeBatch.date).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' }) : 'No batch selected'}
                action={activeBatch && <span className={`rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wider ${statusStyles[activeBatch.status] || statusStyles.DRAFT}`}>{activeBatch.status}</span>}
              />
              {activeBatch ? (
                <>
                  <div className="mt-6 flex flex-col gap-4 rounded-2xl bg-slate-50 p-4 dark:bg-slate-950/60 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      {!isProMode && <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-400">Workflow</p>}
                      <div className="mt-3 flex max-w-full flex-wrap items-center gap-1.5">
                        {batchStatusOptions.map((stage) => {
                          const isActive = activeBatch.status === stage.id || (stage.id === 'IN_PRODUCTION' && activeBatch.status === 'LOCKED');
                          return (
                            <button
                              key={stage.id}
                              type="button"
                              onClick={() => handleUpdateBatchStatus(activeBatch.id, stage.id)}
                              className={`group relative flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[10px] font-black transition ${isActive ? 'bg-amber-500 text-white shadow-sm' : 'bg-white text-slate-500 hover:border-amber-300 hover:text-amber-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:text-amber-300'}`}
                              title={`Set batch to ${stage.label}`}
                            >
                              <span className={`h-2 w-2 rounded-full ${isActive ? 'bg-white' : 'bg-slate-300 dark:bg-slate-600'}`} />
                              <span className="hidden sm:inline">{stage.label}</span>
                              <span className="sm:hidden">{stage.short}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    {nextStatus && (
                      <button type="button" onClick={() => handleUpdateBatchStatus(activeBatch.id, nextStatus)} className="flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-amber-600 dark:bg-white dark:text-slate-900 dark:hover:bg-amber-400">
                        Move to {nextStatus.replace('_', ' ').toLowerCase()}
                        <ArrowUpRight size={14} />
                      </button>
                    )}
                  </div>
                  <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {[
                      ['Flour', summary.totalFlourGrams, Wheat],
                      ['Water', summary.totalWaterGrams, Droplets],
                      ['Starter', summary.totalStarterGrams, FlaskConical],
                      ['Salt', summary.totalSaltGrams, Package]
                    ].map(([label, value, Icon]) => (
                      <div key={label} className="rounded-2xl border border-slate-200 p-3.5 dark:border-slate-800">
                        <Icon size={15} className="text-slate-400" />
                        <p className="mt-3 text-xs font-semibold text-slate-400">{label}</p>
                        <p className="mt-1 font-mono text-lg font-black text-slate-900 dark:text-white">{formatNumber(value)}<span className="ml-1 text-xs font-bold text-slate-400">g</span></p>
                      </div>
                    ))}
                  </div>
                </>
              ) : <p className="mt-8 text-sm text-slate-500">Select a batch to see its workflow.</p>}
            </div>

          </section>

          <section className="grid grid-cols-1 gap-6 xl:grid-cols-[1.1fr_0.9fr]">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <SectionHeading
                icon={FlaskConical}
                title="Starter feeding bench"
                detail={isProMode ? null : 'Prepare the exact levain needed for this bake'}
                action={<button type="button" onClick={() => setEnableRatioAutoCalc(!enableRatioAutoCalc)} className={`rounded-xl px-3 py-2 text-xs font-bold transition ${enableRatioAutoCalc ? 'bg-amber-500 text-white' : 'border border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'}`}>{enableRatioAutoCalc ? 'Auto-ratio on' : 'Direct seed mode'}</button>}
              />
              <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/50">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300"><input type="checkbox" checked={enableTempCalibrator} onChange={event => setEnableTempCalibrator(event.target.checked)} className="rounded text-amber-500 focus:ring-amber-500" /><SlidersHorizontal size={15} className="text-amber-500" /> Ambient temperature calibration</label>
                  {enableTempCalibrator && <span className="font-mono text-xs font-black text-amber-600 dark:text-amber-300">{ambientTemp.toFixed(1)}°C · bulk {formatDuration(adjustedBulkTime)} · final {formatDuration(adjustedFinalTime)}</span>}
                </div>
                {enableTempCalibrator && <input type="range" min="16" max="30" step="0.5" value={ambientTemp} onChange={event => setAmbientTemp(parseFloat(event.target.value))} className="mt-4 h-1.5 w-full accent-amber-500" />}
              </div>

              {starterPlans.length === 0 ? <p className="py-10 text-center text-sm text-slate-500">No starter feeding is required for this plan.</p> : <div className="mt-5 space-y-4">{starterPlans.map(plan => {
                const seed = enableRatioAutoCalc ? plan.autoSeed : plan.directSeed;
                const flour = enableRatioAutoCalc ? plan.autoFlour : plan.directFlour;
                const water = enableRatioAutoCalc ? plan.autoWater : plan.directWater;
                const total = seed + flour + water;
                return (
                  <div key={plan.name} className="rounded-2xl border border-amber-200/80 bg-amber-50/50 p-4 dark:border-amber-500/20 dark:bg-amber-950/10">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div><h4 className="text-sm font-extrabold text-slate-900 dark:text-white">{plan.activeName}</h4>{!isProMode && <p className="mt-1 text-xs text-slate-500">Bake target {formatNumber(plan.target)} g · {starterWasteFactor}% process allowance · {formatNumber(plan.totalTarget)} g total with reserve</p>}</div>
                      {starters.length > 0 && <select value={plan.activeName} onChange={event => setStarterOverrides({ ...starterOverrides, [plan.name]: event.target.value })} className="rounded-lg border border-amber-200 bg-white px-2.5 py-2 text-xs font-bold text-slate-700 dark:border-amber-500/30 dark:bg-slate-900 dark:text-slate-200">{starters.map(starter => <option key={starter.id} value={starter.name}>{starter.name}</option>)}</select>}
                    </div>
                    <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <label className="text-xs font-bold text-slate-500">Seed in jar (g)<input type="number" value={getStarterValue(availableStarterSeed, plan.activeName, 100)} onChange={event => updateStarterValue(setAvailableStarterSeed, availableStarterSeed, plan.activeName, event.target.value === '' ? '' : parseInt(event.target.value, 10) || 0)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-mono text-sm font-black dark:border-slate-700 dark:bg-slate-900 dark:text-white" /></label>
                      <label className="text-xs font-bold text-slate-500">Reserve (g)<input type="number" value={getStarterValue(starterReserve, plan.activeName, 100)} onChange={event => updateStarterValue(setStarterReserve, starterReserve, plan.activeName, event.target.value === '' ? '' : parseInt(event.target.value, 10) || 0)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-mono text-sm font-black dark:border-slate-700 dark:bg-slate-900 dark:text-white" /></label>
                      <div className="text-xs font-bold text-slate-500">Feeding ratio<div className="mt-1 flex gap-1"><div className="grid flex-1 grid-cols-5 gap-1">{['1:1:1', '1:2:2', '1:3:3', '1:4:4', '1:5:5'].map(preset => <button key={preset} type="button" disabled={!enableRatioAutoCalc} onClick={() => updateStarterValue(setStarterPresetRatio, starterPresetRatio, plan.activeName, preset)} className={`rounded-lg border px-1 py-2 text-[10px] font-black ${String(plan.ratio) === preset ? 'border-amber-500 bg-amber-500 text-white' : 'border-slate-200 bg-white text-slate-500 dark:border-slate-700 dark:bg-slate-900'} disabled:cursor-not-allowed disabled:opacity-40`}>{preset}</button>)}</div></div><input disabled={!enableRatioAutoCalc} value={plan.ratio} onChange={event => updateStarterValue(setStarterPresetRatio, starterPresetRatio, plan.activeName, event.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs font-black dark:border-slate-700 dark:bg-slate-900 dark:text-white disabled:opacity-40" /></div>
                    </div>
                    <div className="mt-4 grid grid-cols-3 gap-2"><div className="rounded-xl bg-white p-3 dark:bg-slate-900"><p className="text-[10px] font-bold uppercase text-slate-400">Seed</p><strong className="font-mono text-lg text-amber-600 dark:text-amber-300">{formatNumber(seed)} g</strong></div><div className="rounded-xl bg-white p-3 dark:bg-slate-900"><p className="text-[10px] font-bold uppercase text-slate-400">Flour</p><strong className="font-mono text-lg text-slate-900 dark:text-white">{formatNumber(flour)} g</strong></div><div className="rounded-xl bg-white p-3 dark:bg-slate-900"><p className="text-[10px] font-bold uppercase text-slate-400">Water</p><strong className="font-mono text-lg text-sky-600 dark:text-sky-300">{formatNumber(water)} g</strong></div></div>
                    {plan.profile.floursBreakdown?.length > 0 && <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">{plan.profile.floursBreakdown.map(flourPart => <span key={flourPart.name}>{flourPart.name}: <strong className="font-mono">{formatNumber(Math.ceil(flour * (flourPart.percentage / 100)))} g</strong></span>)}</div>}
                    <p className="mt-3 rounded-xl bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-800 dark:text-amber-200">{enableRatioAutoCalc ? `Use ${formatNumber(seed)} g seed, ${formatNumber(flour)} g flour and ${formatNumber(water)} g water.` : `Take ${formatNumber(seed)} g seed from the ${formatNumber(plan.seedVal)} g in your jar and add ${formatNumber(flour)} g flour and ${formatNumber(water)} g water. ${formatNumber(Math.max(0, plan.seedVal - seed))} g remains in the jar.`} Total yield: <strong>{formatNumber(total)} g</strong>.</p>
                  </div>
                );
              })}</div>}
            </div>

            <div className="space-y-6">
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <SectionHeading icon={Clock3} title="Proofing timers" detail={isProMode ? null : 'Biology-based starting estimates'} />
                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {[['Bulk fermentation', bulkTimerSeconds, bulkTimerActive, setBulkTimerActive, resetBulkTimer, 'amber'], ['Final proof', finalTimerSeconds, finalTimerActive, setFinalTimerActive, resetFinalTimer, 'sky']].map(([label, seconds, active, setActive, reset, color]) => <div key={label} className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800"><div className="flex items-center justify-between"><span className="text-xs font-bold text-slate-500">{label}</span><button type="button" onClick={reset} className="text-[10px] font-bold text-slate-400 hover:text-amber-500">Reset</button></div><p className={`mt-4 font-mono text-2xl font-black ${color === 'amber' ? 'text-amber-500' : 'text-sky-500'}`}>{formatTime(seconds)}</p><button type="button" onClick={() => setActive(!active)} className={`mt-3 w-full rounded-xl py-2 text-xs font-bold ${active ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300' : color === 'amber' ? 'bg-amber-500 text-white' : 'bg-sky-500 text-white'}`}>{active ? 'Pause' : 'Start'} · target {formatDuration(label === 'Bulk fermentation' ? adjustedBulkTime : adjustedFinalTime)}</button></div>)}
                </div>
              </div>
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <SectionHeading icon={Wheat} title="Mixing guide" detail={isProMode ? null : 'Grouped recipes and portion weights'} />
                <div className="mt-5 space-y-3">{mixingGroups.length === 0 ? <p className="py-6 text-center text-sm text-slate-500">No mixing guides available.</p> : mixingGroups.map((group, index) => <details key={index} open={index === 0} className="group rounded-2xl border border-slate-200 dark:border-slate-800"><summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4"><div><p className="text-sm font-extrabold text-slate-900 dark:text-white">{group.products.join(' & ')}</p><p className="mt-1 text-xs text-slate-400">{group.hydration}% hydration · {formatNumber(group.flour + group.water + group.starter + group.salt + group.extras)} g total recipe</p></div><ChevronDown size={16} className="text-slate-400 transition group-open:rotate-180" /></summary><div className="border-t border-slate-100 px-4 pb-4 pt-3 dark:border-slate-800"><div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{[['Flour', group.flour], ['Water', group.water], ['Starter', group.starter], ['Salt', group.salt]].map(([label, value]) => <div key={label} className="rounded-xl bg-slate-50 p-3 dark:bg-slate-950/70"><p className="text-[10px] font-bold uppercase text-slate-400">{label}</p><strong className="font-mono text-sm text-slate-900 dark:text-white">{formatNumber(value)} g</strong></div>)}</div>{Object.keys(group.flourBreakdown).length > 0 && <div className="mt-3 flex flex-wrap gap-2">{Object.entries(group.flourBreakdown).map(([name, value]) => <span key={name} className="rounded-lg bg-amber-500/10 px-2.5 py-1 text-xs font-bold text-amber-700 dark:text-amber-300">{name} · {formatNumber(value)} g</span>)}</div>}{Object.keys(group.extraIngredients).length > 0 && <div className="mt-3 rounded-xl border border-emerald-200/80 bg-emerald-50/60 p-3 dark:border-emerald-500/20 dark:bg-emerald-950/10"><p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">Extra ingredients</p><div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">{Object.entries(group.extraIngredients).map(([name, value]) => <div key={name} className="flex items-center justify-between rounded-lg bg-white/70 px-2.5 py-2 text-xs dark:bg-slate-900/60"><span className="font-semibold text-slate-700 dark:text-slate-200">{name}</span><strong className="font-mono text-emerald-700 dark:text-emerald-300">{formatNumber(value)} g</strong></div>)}</div></div>}{group.components.length > 0 && <div className="mt-3 space-y-2"><p className="text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-300">Recipe components</p>{group.components.map((component, componentIndex) => <div key={componentIndex} className="rounded-xl border border-amber-200/70 p-3 dark:border-amber-500/20"><p className="text-xs font-black text-slate-800 dark:text-white">{component.name}</p><div className="mt-2 grid grid-cols-1 gap-1 sm:grid-cols-2">{component.ingredients.map((ingredient, ingredientIndex) => <div key={ingredientIndex} className="flex justify-between text-[11px]"><span>{ingredient.name}</span><strong className="font-mono">{formatNumber(ingredient.grams)} g</strong></div>)}</div></div>)}</div>}<div className="mt-4 space-y-2">{group.portions.map(portion => <div key={`${portion.productName}-${portion.size}`} className="flex items-center justify-between rounded-xl border border-slate-100 px-3 py-2 text-xs dark:border-slate-800"><span className="font-semibold text-slate-600 dark:text-slate-300">{portion.productName} · {portion.size} · {portion.quantity} units</span><strong className="font-mono text-emerald-600 dark:text-emerald-300">{formatNumber(Math.ceil(portion.weight))} g each</strong></div>)}</div></div></details>)}</div>
              </div>
            </div>
          </section>

          <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <SectionHeading icon={ChefHat} title="Bake mix" detail={isProMode ? null : 'What is being produced'} />
              <div className="mt-5 divide-y divide-slate-100 dark:divide-slate-800">
                {productBreakdown.length === 0 ? <p className="py-8 text-center text-sm text-slate-500">No products in this plan.</p> : productBreakdown.map((item, index) => (
                  <div key={`${item.productName}-${item.variantSize}-${index}`} className="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0">
                    <div className="min-w-0"><p className="truncate text-sm font-bold text-slate-800 dark:text-slate-100">{item.productName}</p><p className="mt-1 text-xs text-slate-400">{item.variantSize}</p></div>
                    <div className="text-right"><p className="font-mono text-lg font-black text-slate-900 dark:text-white">{item.quantity}<span className="ml-1 text-xs font-bold text-slate-400">x</span></p><p className="text-[11px] text-slate-400">{formatNumber(item.flour + item.water + item.starter + item.salt + Object.values(item.extraIngredients || {}).reduce((total, value) => total + Number(value || 0), 0))} g dough</p></div>
                  </div>
                ))}
              </div>
            </div>

            <div className={`rounded-3xl border p-6 shadow-sm ${shortages.length ? 'border-amber-300 bg-amber-50/60 dark:border-amber-500/30 dark:bg-amber-950/10' : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'}`}>
              <SectionHeading icon={shortages.length ? AlertTriangle : CheckCircle2} title={shortages.length ? 'Needs attention' : 'Ready to bake'} detail={isProMode ? null : shortages.length ? `${shortages.length} ingredient${shortages.length === 1 ? '' : 's'} below stock` : 'Pantry levels cover this plan'} />
              {shortages.length ? <div className="mt-5 space-y-2">{shortages.map(shortage => <div key={shortage.name} className="flex items-center justify-between rounded-xl bg-white/80 px-3.5 py-3 text-sm dark:bg-slate-900/70"><span className="font-semibold text-slate-700 dark:text-slate-200">{shortage.name}</span><strong className="font-mono text-amber-700 dark:text-amber-300">{formatNumber(shortage.shortKg * 1000)} g short</strong></div>)}</div> : <div className="mt-8 flex items-center gap-3 rounded-2xl bg-emerald-500/10 p-4 text-sm font-semibold text-emerald-700 dark:text-emerald-300"><CheckCircle2 size={20} /> All required ingredients are available.</div>}
              {shortages.length > 0 && <button type="button" onClick={handleCopyShoppingList} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 py-2.5 text-xs font-bold text-white transition hover:bg-amber-600"><ShoppingCart size={14} />{copiedShoppingList ? 'Shopping list copied' : 'Copy shopping list'}</button>}
            </div>
          </section>

          <section className="w-full max-w-2xl rounded-3xl border border-slate-800 bg-slate-900 p-6 shadow-xl shadow-slate-900/10">
            <SectionHeading icon={CircleDollarSign} title="Batch economics" detail={isProMode ? null : 'Projected from current orders'} surface="dark" />
            <div className="mt-7 flex items-end justify-between gap-4">
              <div><p className="text-xs font-bold uppercase tracking-wider text-slate-400">Projected profit</p><p className="mt-2 font-mono text-3xl font-black text-emerald-400">€{profit.toFixed(2)}</p></div>
              <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-black text-emerald-300">{margin.toFixed(1)}% margin</span>
            </div>
            <div className="mt-6 space-y-3 border-t border-slate-800 pt-5 text-sm">
              <div className="flex justify-between"><span className="text-slate-400">Sales</span><strong className="font-mono text-white">€{revenue.toFixed(2)}</strong></div>
              <div className="flex justify-between"><span className="text-slate-400">Ingredients</span><strong className="font-mono text-white">€{cost.toFixed(2)}</strong></div>
            </div>
            {showOverviewFinancials && <div className="mt-5 grid grid-cols-3 gap-2 border-t border-slate-800 pt-5"><div className="rounded-xl bg-slate-950 p-3 text-center"><p className="text-[10px] font-bold uppercase text-slate-500">Gross sales</p><strong className="mt-1 block font-mono text-sm text-white">€{revenue.toFixed(2)}</strong></div><div className="rounded-xl bg-slate-950 p-3 text-center"><p className="text-[10px] font-bold uppercase text-slate-500">Ingredient cost</p><strong className="mt-1 block font-mono text-sm text-rose-300">- €{cost.toFixed(2)}</strong></div><div className="rounded-xl bg-slate-950 p-3 text-center"><p className="text-[10px] font-bold uppercase text-slate-500">Net profit</p><strong className="mt-1 block font-mono text-sm text-emerald-300">€{profit.toFixed(2)}</strong></div></div>}
            <button type="button" onClick={() => setShowOverviewFinancials(!showOverviewFinancials)} className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 py-2.5 text-xs font-bold text-slate-300 transition hover:border-amber-400 hover:text-amber-300">
              {showOverviewFinancials ? 'Hide detail' : 'Show detail'} <ArrowUpRight size={14} />
            </button>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <SectionHeading icon={ClipboardList} title="Customer queue" detail={`${displayOrders.length} order${displayOrders.length === 1 ? '' : 's'} in the selected plan`} />
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[620px] text-left text-sm">
                <thead className="border-b border-slate-100 text-[10px] font-black uppercase tracking-[0.14em] text-slate-400 dark:border-slate-800"><tr><th className="pb-3">Customer</th><th className="pb-3">Items</th><th className="pb-3">Pickup</th><th className="pb-3 text-right">Status</th></tr></thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {displayOrders.length === 0 ? <tr><td colSpan="4" className="py-10 text-center text-sm text-slate-500">No orders in this plan.</td></tr> : displayOrders.slice(0, 8).map(order => <tr key={order.id}><td className="py-4 font-semibold text-slate-800 dark:text-slate-100">{order.user?.name || 'Customer'}<span className="mt-1 block font-mono text-[10px] text-slate-400">#{order.id.slice(0, 8).toUpperCase()}</span></td><td className="py-4 text-slate-500">{order.items?.reduce((total, item) => total + item.quantity, 0) || 0} items</td><td className="py-4 text-slate-500">{order.pickupSlot ? formatSlotLabel(order.pickupSlot) : 'Not set'}</td><td className="py-4 text-right"><span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-300">{order.status || 'Confirmed'}</span></td></tr>)}
                </tbody>
              </table>
            </div>
            {activeBatch && <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5 dark:border-slate-800"><p className="text-xs text-slate-400">Batch ordering is currently <strong className="text-slate-600 dark:text-slate-200">{activeBatch.ordersClosed ? 'closed' : 'open'}</strong>.</p><button type="button" onClick={() => handleToggleOrdersLimit(activeBatch.id)} className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-600 transition hover:border-amber-400 hover:text-amber-600 dark:border-slate-800 dark:text-slate-300">{activeBatch.ordersClosed ? 'Reopen orders' : 'Close orders'}</button></div>}
          </section>
        </>
      )}
    </div>
  );
}
