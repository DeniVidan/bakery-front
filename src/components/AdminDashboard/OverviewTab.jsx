import React, { useState, useEffect } from 'react';
import { 
  AlertCircle, 
  RotateCw, 
  ChefHat, 
  Settings, 
  Sliders
} from 'lucide-react';

export default function OverviewTab({
  t,
  loading,
  calculations,
  loadAllData,
  getBatchShortages,
  handleCopyShoppingList,
  copiedShoppingList,
  starterOverrides,
  setStarterOverrides,
  starterWasteFactor,
  starterReserve,
  setStarterReserve,
  starters,
  availableStarterSeed,
  setAvailableStarterSeed,
  starterPresetRatio,
  setStarterPresetRatio,
  selectedCalculationBatchId,
  batches,
  handleBatchFilterChange,
  handleUpdateBatchStatus,
  orders,
  setRescheduleOrder,
  setRescheduleDate,
  setShowRescheduleModal,
  handleUnbatchOrder,
  handleDeleteOrder,
  setWhatsappOrder,
  formatSlotLabel,
  showOverviewFinancials,
  setShowOverviewFinancials,
  showMarginBreakdown,
  setShowMarginBreakdown,
  calculateBatchRevenue,
  calculateBatchCost,
  getBatchCostItems,
  handleToggleOrdersLimit,
  isProMode
}) {
  // Local state for Sourdough Proofing Temperature & Timer Calibrator (persisted in localStorage)
  const [enableTempCalibrator, setEnableTempCalibrator] = useState(() => {
    return localStorage.getItem('enableTempCalibrator') === 'true';
  });
  const [ambientTemp, setAmbientTemp] = useState(() => {
    return parseFloat(localStorage.getItem('ambientTemp')) || 21.0;
  });

  // Local state for Starter Ratio Auto-Calculator mode toggle (persisted in localStorage)
  const [enableRatioAutoCalc, setEnableRatioAutoCalc] = useState(() => {
    return localStorage.getItem('enableRatioAutoCalc') === 'true';
  });

  // Level 2: Interactive Sourdough Formula & Hydration Simulator State
  const [showFormulaSim, setShowFormulaSim] = useState(false);
  const [simFlourKg, setSimFlourKg] = useState(10.0);
  const [simHydration, setSimHydration] = useState(75);
  const [simStarterPct, setSimStarterPct] = useState(20);
  const [simSaltPct, setSimSaltPct] = useState(2.0);

  useEffect(() => {
    localStorage.setItem('enableTempCalibrator', enableTempCalibrator);
  }, [enableTempCalibrator]);

  useEffect(() => {
    localStorage.setItem('ambientTemp', ambientTemp);
  }, [ambientTemp]);

  useEffect(() => {
    localStorage.setItem('enableRatioAutoCalc', enableRatioAutoCalc);
  }, [enableRatioAutoCalc]);

  // Calibrated proofing estimation logic based on thermal fermentation kinetics
  // Sourdough rate doubles roughly for every 5.0°C increase from 21.0°C
  const rateMultiplier = Math.pow(2, (ambientTemp - 21.0) / 5.0);
  const adjustedBulkTime = 6.0 / rateMultiplier;
  const adjustedFinalTime = 2.5 / rateMultiplier;

  // Kitchen Focus Mode state variables
  const [kitchenMode, setKitchenMode] = useState(() => {
    return localStorage.getItem('kitchenMode') === 'true';
  });

  useEffect(() => {
    localStorage.setItem('kitchenMode', kitchenMode);
  }, [kitchenMode]);

  // Persistent Kitchen checklists state
  const [kitchenChecklist, setKitchenChecklist] = useState(() => {
    const keys = Object.keys(localStorage).filter(k => k.startsWith('kcheck-'));
    const initial = {};
    for (const k of keys) {
      initial[k.replace('kcheck-', '')] = localStorage.getItem(k) === 'true';
    }
    return initial;
  });

  const toggleChecklist = (key) => {
    const newVal = !kitchenChecklist[key];
    setKitchenChecklist(prev => ({ ...prev, [key]: newVal }));
    localStorage.setItem(`kcheck-${key}`, String(newVal));
  };

  const clearChecklistForBatch = (batchId) => {
    const prefix = `${batchId}-`;
    const keys = Object.keys(localStorage).filter(k => k.startsWith('kcheck-') && k.includes(prefix));
    for (const k of keys) {
      localStorage.removeItem(k);
    }
    setKitchenChecklist(prev => {
      const updated = { ...prev };
      for (const k of Object.keys(updated)) {
        if (k.includes(prefix)) {
          delete updated[k];
        }
      }
      return updated;
    });
  };

  // Biological Sourdough Proofing Timers
  const [bulkTimerSeconds, setBulkTimerSeconds] = useState(null);
  const [finalTimerSeconds, setFinalTimerSeconds] = useState(null);
  const [bulkTimerActive, setBulkTimerActive] = useState(false);
  const [finalTimerActive, setFinalTimerActive] = useState(false);

  // Auto-initialize timers on calculation changes or first start
  const initializeBulkTimer = () => {
    const secs = Math.round((enableTempCalibrator ? adjustedBulkTime : 6.0) * 3600);
    setBulkTimerSeconds(secs);
    setBulkTimerActive(false);
  };

  const initializeFinalTimer = () => {
    const secs = Math.round((enableTempCalibrator ? adjustedFinalTime : 2.5) * 3600);
    setFinalTimerSeconds(secs);
    setFinalTimerActive(false);
  };

  useEffect(() => {
    if (bulkTimerSeconds === null) {
      initializeBulkTimer();
    }
  }, [adjustedBulkTime, enableTempCalibrator]);

  useEffect(() => {
    if (finalTimerSeconds === null) {
      initializeFinalTimer();
    }
  }, [adjustedFinalTime, enableTempCalibrator]);

  // Timers countdown tick intervals
  useEffect(() => {
    let interval = null;
    if (bulkTimerActive && bulkTimerSeconds > 0) {
      interval = setInterval(() => {
        setBulkTimerSeconds(s => s - 1);
      }, 1000);
    } else if (bulkTimerSeconds === 0) {
      setBulkTimerActive(false);
    }
    return () => clearInterval(interval);
  }, [bulkTimerActive, bulkTimerSeconds]);

  useEffect(() => {
    let interval = null;
    if (finalTimerActive && finalTimerSeconds > 0) {
      interval = setInterval(() => {
        setFinalTimerSeconds(s => s - 1);
      }, 1000);
    } else if (finalTimerSeconds === 0) {
      setFinalTimerActive(false);
    }
    return () => clearInterval(interval);
  }, [finalTimerActive, finalTimerSeconds]);

  const formatTime = (totalSeconds) => {
    if (totalSeconds === null || isNaN(totalSeconds)) return '00:00:00';
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;
    return [h, m, s].map(v => String(v).padStart(2, '0')).join(':');
  };

  // Helper to format float hours nicely
  const formatDuration = (hours) => {
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    return `${h}h ${m}m`;
  };

  // Helper for status transitions details
  const getNextStatusDetails = (status) => {
    switch (status) {
      case 'DRAFT':
        return {
          next: 'IN_PRODUCTION',
          label: t('startProductionLabel', { defaultValue: 'Start Production ➔' }),
          color: 'bg-amber-500 hover:bg-amber-600 text-white shadow-amber-500/10',
          desc: t('startProductionDesc', { defaultValue: 'Lock calculations, alert queue' })
        };
      case 'IN_PRODUCTION':
      case 'LOCKED':
        return {
          next: 'BAKED',
          label: t('markAsBakedLabel', { defaultValue: 'Mark Batch as Baked 🔥' }),
          color: 'bg-sky-500 hover:bg-sky-600 text-white shadow-sky-500/10',
          desc: t('markAsBakedDesc', { defaultValue: 'Triggers automatic stock deductions' })
        };
      case 'BAKED':
        return {
          next: 'COMPLETED',
          label: t('completeAndCloseLabel', { defaultValue: 'Complete & Close Batch 🏁' }),
          color: 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-emerald-500/10',
          desc: t('completeAndCloseDesc', { defaultValue: 'Closes bakes, archives stats' })
        };
      default:
        return null;
    }
  };

  // Temperature status badges and labels
  let roomStatus = "";
  let roomStatusColor = "";
  if (ambientTemp < 20.0) {
    roomStatus = t('chillyKitchenBadge', { defaultValue: 'Chilly Kitchen (Slow Fermentation)' });
    roomStatusColor = "text-blue-500 bg-blue-500/5 dark:bg-blue-500/10 border-blue-500/20";
  } else if (ambientTemp <= 22.5) {
    roomStatus = t('standardKitchenBadge', { defaultValue: 'Standard Baseline Room Temp' });
    roomStatusColor = "text-emerald-500 bg-emerald-500/5 dark:bg-emerald-500/10 border-emerald-500/20";
  } else if (ambientTemp <= 26.5) {
    roomStatus = t('warmKitchenBadge', { defaultValue: 'Warm Kitchen (Fast Fermentation)' });
    roomStatusColor = "text-amber-500 bg-amber-500/5 dark:bg-amber-500/10 border-amber-500/20";
  } else {
    roomStatus = t('hotKitchenBadge', { defaultValue: 'Very Hot (Extreme Fermentation - Watch Closely!)' });
    roomStatusColor = "text-rose-500 bg-rose-500/5 dark:bg-rose-500/10 border-rose-500/20";
  }

  const renderKitchenMode = () => {
    const activeBatch = batches?.find(b => b.id === selectedCalculationBatchId);
    if (!activeBatch) {
      return (
        <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-6 text-center">
          <div className="text-5xl mb-4">🧑‍🍳</div>
          <h2 className="text-xl font-black">{t('noActiveBatchKitchenMode', { defaultValue: 'Please Select a Specific Batch to Enter Kitchen Mode' })}</h2>
          <button
            onClick={() => setKitchenMode(false)}
            className="mt-6 px-6 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold transition"
          >
            ✕ {t('exitKitchenMode', { defaultValue: 'Exit Kitchen Mode' })}
          </button>
        </div>
      );
    }

    const batchOrders = orders?.filter(o => o.batchId === selectedCalculationBatchId) || [];
    const formattedDate = new Date(activeBatch.date).toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric'
    });

    const nextDetails = getNextStatusDetails(activeBatch.status);

    // Keyed lookup helper for starter override values
    const getVal = (stateObj, starterName, defaultVal) => {
      if (typeof stateObj === 'object' && stateObj !== null) {
        return stateObj[starterName] !== undefined ? stateObj[starterName] : defaultVal;
      }
      return stateObj !== undefined && stateObj !== "" ? stateObj : defaultVal;
    };

    // Calculate sourdough starters breakdown with active overrides applied
    const startersBreakdown = (calculations?.summary?.startersBreakdown || []).map(sb => {
      const activeStarterName = starterOverrides?.[sb.name] || sb.name;
      return {
        starterName: activeStarterName,
        starterGrams: sb.grams
      };
    });

    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 p-6 font-sans space-y-6 flex flex-col antialiased no-print select-none">
        {/* KITCHEN TOP HEADER BAR */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-900 pb-5">
          <div className="flex items-center gap-3">
            <span className="text-3xl animate-pulse">🧑‍🍳</span>
            <div>
              <h1 className="text-lg font-black tracking-widest text-slate-200 uppercase flex items-center gap-2">
                BakEngine <span className="text-bakery-500 font-extrabold text-xs px-2 py-0.5 rounded bg-bakery-500/10 border border-bakery-500/30">KITCHEN LIVE</span>
              </h1>
              <p className="text-xs text-slate-400 font-semibold mt-0.5">
                Batch Run {formattedDate} — #{activeBatch.id.slice(0, 8).toUpperCase()} ({activeBatch.status})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            {/* Quick Batch Switcher dropdown inside Kitchen mode */}
            <select
              value={selectedCalculationBatchId}
              onChange={handleBatchFilterChange}
              className="bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-xs font-black text-slate-100 focus:outline-none focus:ring-2 focus:ring-bakery-500 shadow-sm cursor-pointer"
            >
              {batches?.filter(b => b.status !== 'COMPLETED').map((b) => {
                const bDateStr = new Date(b.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
                return (
                  <option key={b.id} value={b.id}>
                    📦 {bDateStr} - Run #{b.id.slice(0, 8).toUpperCase()} ({b.status})
                  </option>
                );
              })}
            </select>

            <button
              onClick={() => setKitchenMode(false)}
              className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500 border border-rose-500/20 text-rose-400 hover:text-white text-xs font-black transition duration-200"
            >
              ✕ {t('exitKitchenMode', { defaultValue: 'Close Kitchen Mode' })}
            </button>
          </div>
        </div>

        {/* ACTIVE TIMERS & AMBIENT THERMODYNAMICS SECTION */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Temperature Status */}
          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800/80 flex flex-col justify-between">
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">THERMOMETER MONITOR</span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-3xl font-black text-slate-100">{ambientTemp.toFixed(1)}°C</span>
                <span className="text-xs text-slate-400 font-bold">({(ambientTemp * 1.8 + 32).toFixed(1)}°F)</span>
              </div>
              <p className="text-[11px] font-semibold text-amber-500 mt-2">
                🌡️ {roomStatus}
              </p>
            </div>
            {/* Ambient Temperature Quick-Slider directly in Kitchen Mode */}
            <div className="mt-4 pt-4 border-t border-slate-800/60">
              <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Interactive Temperature Override</label>
              <input
                type="range"
                min="16"
                max="30"
                step="0.5"
                value={ambientTemp}
                onChange={(e) => setAmbientTemp(parseFloat(e.target.value))}
                className="w-full accent-bakery-500 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
              />
            </div>
          </div>

          {/* Bulk Fermentation Countdown Timer */}
          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800/80 space-y-3 relative overflow-hidden">
            {bulkTimerActive && (
              <div className="absolute top-0 left-0 w-full h-0.5 bg-amber-500 animate-pulse" />
            )}
            <div className="flex justify-between items-center">
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 flex items-center gap-1.5">
                🍞 Bulk Fermentation Countdown
              </span>
              <button
                onClick={initializeBulkTimer}
                className="text-[9px] font-bold text-slate-400 hover:text-white uppercase transition"
              >
                Reset Timer
              </button>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-mono text-4xl font-extrabold text-amber-400 drop-shadow-[0_0_10px_rgba(251,191,36,0.15)]">
                {formatTime(bulkTimerSeconds)}
              </span>
              <button
                onClick={() => setBulkTimerActive(!bulkTimerActive)}
                className={`w-12 h-12 rounded-full flex items-center justify-center font-black text-lg transition duration-150 active:scale-95 ${bulkTimerActive ? 'bg-amber-500/10 border border-amber-500/40 text-amber-400 hover:bg-amber-500/20' : 'bg-amber-500 text-slate-950 hover:bg-amber-400'}`}
              >
                {bulkTimerActive ? '⏸' : '▶'}
              </button>
            </div>
            <p className="text-[10px] font-semibold text-slate-400">
              Target Mixing Time: <strong>{formatDuration(enableTempCalibrator ? adjustedBulkTime : 6.0)}</strong> (thermodynamic kinetics adjusted)
            </p>
          </div>

          {/* Final Proof Countdown Timer */}
          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800/80 space-y-3 relative overflow-hidden">
            {finalTimerActive && (
              <div className="absolute top-0 left-0 w-full h-0.5 bg-sky-500 animate-pulse" />
            )}
            <div className="flex justify-between items-center">
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 flex items-center gap-1.5">
                ❄️ Final Proof Countdown
              </span>
              <button
                onClick={initializeFinalTimer}
                className="text-[9px] font-bold text-slate-400 hover:text-white uppercase transition"
              >
                Reset Timer
              </button>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-mono text-4xl font-extrabold text-amber-400 drop-shadow-[0_0_10px_rgba(245,158,11,0.15)]">
                {formatTime(finalTimerSeconds)}
              </span>
              <button
                onClick={() => setFinalTimerActive(!finalTimerActive)}
                className={`w-12 h-12 rounded-full flex items-center justify-center font-black text-lg transition duration-150 active:scale-95 ${finalTimerActive ? 'bg-sky-500/10 border border-sky-500/40 text-sky-400 hover:bg-sky-500/20' : 'bg-sky-500 text-slate-950 hover:bg-sky-400'}`}
              >
                {finalTimerActive ? '⏸' : '▶'}
              </button>
            </div>
            <p className="text-[10px] font-semibold text-slate-400">
              Target Proofing Time: <strong>{formatDuration(enableTempCalibrator ? adjustedFinalTime : 2.5)}</strong> (thermodynamic kinetics adjusted)
            </p>
          </div>
        </div>

        {/* MAIN SPLIT COLUMNS LAYOUT */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* LEFT COLUMN: MIXING AND PREP TASKS */}
          <div className="space-y-6">
            {/* Task 1: Starter Feeding Checklist */}
            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-300 flex items-center gap-2">
                  <span className="bg-bakery-500 text-slate-950 w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-black">1</span>
                  Sourdough Starter Feeding Prep
                </h3>
                <button
                  onClick={() => clearChecklistForBatch(`${activeBatch.id}-starter`)}
                  className="text-[9px] font-bold text-slate-500 hover:text-slate-300"
                >
                  Clear Checklist
                </button>
              </div>

              <div className="space-y-3">
                {startersBreakdown && startersBreakdown.length > 0 ? (
                  startersBreakdown.map((item) => {
                    const checkKey = `${activeBatch.id}-starter-${item.starterName}`;
                    const isChecked = !!kitchenChecklist[checkKey];
                    const seedVal = parseFloat(getVal(availableStarterSeed, item.starterName, 100)) || 0;
                    const reserveVal = parseFloat(getVal(starterReserve, item.starterName, 100)) || 0;
                    const ratioStr = getVal(starterPresetRatio, item.starterName, '1:2:2');

                    // Math scaling
                    const parts = ratioStr.split(':').map(Number);
                    const totalParts = parts.reduce((acc, c) => acc + (c || 0), 0);
                    const totalTarget = item.starterGrams + reserveVal;
                    const scaleFactor = totalTarget / totalParts;
                    const reqSeed = parts[0] * scaleFactor;
                    const reqFlour = parts[1] * scaleFactor;
                    const reqWater = parts[2] * scaleFactor;

                    return (
                      <div
                        key={item.starterName}
                        onClick={() => toggleChecklist(checkKey)}
                        className={`p-4 rounded-xl border transition cursor-pointer flex items-center justify-between ${isChecked ? 'bg-slate-900/40 border-slate-850/60 opacity-50' : 'bg-slate-950 border-slate-800 hover:border-slate-700'}`}
                      >
                        <div className="flex items-center gap-4">
                          <div className={`w-8 h-8 rounded-full border flex items-center justify-center text-lg ${isChecked ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-slate-900 border-slate-800 text-slate-500'}`}>
                            {isChecked ? '✓' : '🌾'}
                          </div>
                          <div>
                            <h4 className={`text-sm font-extrabold ${isChecked ? 'line-through text-slate-500' : 'text-slate-200'}`}>
                              {item.starterName}
                            </h4>
                            <p className="text-[11px] text-slate-400 font-medium mt-1 leading-relaxed">
                              Required: <strong className="text-slate-200">{Math.round(reqSeed)}g</strong> Seed + <strong className="text-slate-200">{Math.round(reqFlour)}g</strong> Flour + <strong className="text-slate-200">{Math.round(reqWater)}g</strong> Water
                            </p>
                          </div>
                        </div>
                        <span className={`text-[11px] font-black uppercase px-2 py-0.5 rounded ${isChecked ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-900 text-slate-400'}`}>
                          {isChecked ? 'Fed' : 'Feed'}
                        </span>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-xs text-slate-500 text-center py-4">{t('noStartersInBatch', { defaultValue: 'No active starters required in this batch.' })}</div>
                )}
              </div>
            </div>

            {/* Task 2: Single Bowl Bulk Mix Checklist */}
            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-300 flex items-center gap-2">
                  <span className="bg-bakery-500 text-slate-950 w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-black">2</span>
                  Mixing Bowl Scale & Weights
                </h3>
                <button
                  onClick={() => clearChecklistForBatch(`${activeBatch.id}-mix`)}
                  className="text-[9px] font-bold text-slate-500 hover:text-slate-300"
                >
                  Clear Checklist
                </button>
              </div>

              {calculations ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Flours scale weights */}
                  <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                    <span className="text-[10px] font-black tracking-widest text-slate-500 uppercase">FLOUR COMPOSITION WEIGHTS</span>
                    <div className="space-y-2">
                      {(calculations.summary?.floursBreakdown || []).map((fb) => {
                        const name = fb.name;
                        const grams = fb.grams;
                        const checkKey = `${activeBatch.id}-mix-flour-${name}`;
                        const isChecked = !!kitchenChecklist[checkKey];
                        return (
                          <div
                            key={name}
                            onClick={() => toggleChecklist(checkKey)}
                            className={`flex items-center justify-between p-2 rounded border cursor-pointer select-none transition ${isChecked ? 'border-emerald-500/20 bg-emerald-500/5 text-slate-500 opacity-60' : 'border-slate-800 bg-slate-900/40 hover:border-slate-700'}`}
                          >
                            <span className={`text-[11px] font-extrabold ${isChecked ? 'line-through text-slate-500' : 'text-slate-300'}`}>{name}</span>
                            <span className="font-mono text-xs font-black">{Math.round(grams)}g</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Core scaling items */}
                  <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                    <span className="text-[10px] font-black tracking-widest text-slate-500 uppercase">CORE LIQUIDS & MINORS</span>
                    <div className="space-y-2">
                      {[
                        { name: 'Water', value: calculations.summary?.totalWaterGrams || 0 },
                        { name: 'Sourdough Starter', value: calculations.summary?.totalStarterGrams || 0 },
                        { name: 'Fine Salt', value: calculations.summary?.totalSaltGrams || 0 }
                      ].map((item) => {
                        const checkKey = `${activeBatch.id}-mix-core-${item.name}`;
                        const isChecked = !!kitchenChecklist[checkKey];
                        return (
                          <div
                            key={item.name}
                            onClick={() => toggleChecklist(checkKey)}
                            className={`flex items-center justify-between p-2 rounded border cursor-pointer select-none transition ${isChecked ? 'border-emerald-500/20 bg-emerald-500/5 text-slate-500 opacity-60' : 'border-slate-800 bg-slate-900/40 hover:border-slate-700'}`}
                          >
                            <span className={`text-[11px] font-extrabold ${isChecked ? 'line-through text-slate-500' : 'text-slate-300'}`}>{item.name}</span>
                            <span className="font-mono text-xs font-black">{Math.round(item.value)}g</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-xs text-slate-500 text-center py-4">{t('noCalculationDataAvailable', { defaultValue: 'No calculations compiled yet.' })}</div>
              )}
            </div>
          </div>

          {/* RIGHT COLUMN: ORDERS, ADVANCEMENT & PACKAGING */}
          <div className="space-y-6">
            {/* Task 3: One-Tap Batch Status Advancer */}
            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
              <div className="border-b border-slate-800/80 pb-2 flex justify-between items-center">
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-300 flex items-center gap-2">
                  <span className="bg-bakery-500 text-slate-950 w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-black">3</span>
                  Batch Workflow Pipeline Advancer
                </h3>
                {['BAKED', 'COMPLETED'].includes(activeBatch.status) && (
                  <span className="text-[9px] font-black uppercase bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded border border-emerald-500/20">
                    📦 Inventory Deducted
                  </span>
                )}
              </div>

              {nextDetails ? (
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                  <div>
                    <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-0.5">CURRENT STAGE</span>
                    <span className="text-xs font-black text-slate-300 uppercase bg-slate-900 px-2.5 py-1 rounded border border-slate-800">
                      {activeBatch.status}
                    </span>
                  </div>
                  <div className="pt-2">
                    <button
                      onClick={() => handleUpdateBatchStatus(activeBatch.id, nextDetails.next)}
                      className={`w-full py-3.5 px-4 rounded-xl font-black text-xs tracking-wider uppercase transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2 shadow-lg ${nextDetails.color}`}
                    >
                      {nextDetails.label}
                    </button>
                    {!isProMode && (
                      <p className="text-[10px] text-slate-400 text-center mt-2 font-medium italic">
                        ℹ️ {nextDetails.desc}
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/10 text-center space-y-2">
                  <div className="text-3xl">🏁</div>
                  <h4 className="text-xs font-black text-emerald-400 uppercase tracking-wider">Batch Closed & Completed</h4>
                  {!isProMode && (
                    <p className="text-[10px] text-slate-400">
                      This run is archived. Recipes costed, stock deducted, packing finalized.
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Task 4: Baking & Packaging List (Customers orders checkboxes) */}
            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-300 flex items-center gap-2">
                  <span className="bg-bakery-500 text-slate-950 w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-black">4</span>
                  Customer Packing & Checkout Sheet
                </h3>
                <button
                  onClick={() => clearChecklistForBatch(`${activeBatch.id}-order`)}
                  className="text-[9px] font-bold text-slate-500 hover:text-slate-300"
                >
                  Clear Checklist
                </button>
              </div>

              <div className="space-y-4 max-h-[450px] overflow-y-auto pr-2 custom-scrollbar">
                {batchOrders.length > 0 ? (
                  batchOrders.map((o) => (
                    <div key={o.id} className="p-4 rounded-xl bg-slate-950 border border-slate-800/80 space-y-3">
                      {/* Customer info header */}
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-full bg-bakery-500 text-slate-950 flex items-center justify-center text-[10px] font-black">
                            {o.user.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <span className="text-xs font-black text-slate-200 block">{o.user.name}</span>
                            <span className="text-[9px] text-slate-500 block">{o.user.phone || o.user.email}</span>
                          </div>
                        </div>
                        {o.pickupSlot && (
                          <span className="text-[9px] font-bold text-amber-500 bg-amber-500/5 px-2 py-0.5 rounded border border-amber-500/10">
                            🕒 {formatSlotLabel(o.pickupSlot)}
                          </span>
                        )}
                      </div>

                      {/* Item bakes checkboxes */}
                      <div className="space-y-1.5 pt-2 border-t border-slate-900">
                        {o.items.map((item) => {
                          const checkKey = `${activeBatch.id}-order-${o.id}-${item.id}`;
                          const isChecked = !!kitchenChecklist[checkKey];
                          return (
                            <div
                              key={item.id}
                              onClick={() => toggleChecklist(checkKey)}
                              className={`p-3 rounded-lg border flex items-center justify-between cursor-pointer transition select-none ${isChecked ? 'bg-slate-900/30 border-slate-850 opacity-50' : 'bg-slate-900 border-slate-800 hover:border-slate-700'}`}
                            >
                              <div className="flex items-center gap-3">
                                <div className={`w-5 h-5 rounded border flex items-center justify-center text-[11px] ${isChecked ? 'bg-emerald-500 border-emerald-500 text-slate-950 font-black' : 'border-slate-700 text-transparent'}`}>
                                  ✓
                                </div>
                                <span className={`text-[11px] font-bold ${isChecked ? 'line-through text-slate-500' : 'text-slate-300'}`}>
                                  {item.productVariant.product.name} ({item.productVariant.size})
                                </span>
                              </div>
                              <span className="font-mono text-xs font-black text-bakery-400">
                                x{item.quantity}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-xs text-slate-500 text-center py-4">{t('noOrdersInBatch', { defaultValue: 'No orders linked to this batch.' })}</div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  if (kitchenMode) {
    return renderKitchenMode();
  }

  return (
    <div className="space-y-8 no-print animate-rise">
      {/* PERSISTENT HEADER BLOCK */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 dark:border-slate-800/80 pb-6">
        <div>
          <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-base shadow-sm">🌾</span>
            {t('bakeryDashboard', { defaultValue: 'Bakery Operations' })}
          </h2>
          <p className="text-xs text-slate-500 font-medium mt-1">
            {selectedCalculationBatchId === 'all' 
              ? t('realtimeOps', { defaultValue: 'Real-time recipe scaling & active queue logistics' })
              : (() => {
                  const selectedBatch = batches?.find(b => b.id === selectedCalculationBatchId);
                  const isArchived = selectedBatch && ['COMPLETED', 'BAKED'].includes(selectedBatch.status);
                  return isArchived
                    ? t('historicalOps', { defaultValue: 'Viewing archived batch details & calculated stats' })
                    : t('upcomingOps', { defaultValue: 'Viewing upcoming batch details & scheduled calculations' });
                })()
            }
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center flex-wrap gap-3">
          {/* Glassmorphic Batch Selector Dropdown */}
          <div className="relative">
            <select
              value={selectedCalculationBatchId}
              onChange={handleBatchFilterChange}
              className="appearance-none bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/80 rounded-xl pl-9 pr-10 py-2.5 text-xs font-bold text-slate-800 dark:text-slate-100 hover:border-slate-300 dark:hover:border-slate-700 transition focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 shadow-sm cursor-pointer min-w-[210px]"
            >
              <option value="all">
                {t('activeQueueOption', { defaultValue: 'Live Queue (Auto-Sync)' })}
              </option>
              {batches && batches.length > 0 && (
                <optgroup label={t('pastBatchesGroup', { defaultValue: 'Historical Runs' })} className="text-slate-400 font-normal">
                  {[...batches]
                    .sort((a, b) => new Date(b.date) - new Date(a.date))
                    .map((b) => {
                      const dateStr = new Date(b.date).toLocaleDateString(undefined, {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric'
                      });
                      const label = `${dateStr} - Run #${b.id.slice(0, 8).toUpperCase()} (${b.status})`;
                      return (
                        <option key={b.id} value={b.id} className="text-slate-800 dark:text-slate-100 font-bold">
                          {label}
                        </option>
                      );
                    })
                  }
                </optgroup>
              )}
            </select>
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none text-xs">
              {selectedCalculationBatchId === 'all' ? '🌐' : '📦'}
            </div>
            <div className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
              </svg>
            </div>
          </div>

          <button
            onClick={() => setShowFormulaSim(!showFormulaSim)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition duration-150 active:scale-95 shadow-sm cursor-pointer ${
              showFormulaSim
                ? 'bg-amber-500 text-slate-950 border-amber-400 font-black shadow-amber-500/20'
                : 'bg-white/70 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800/80 text-slate-700 dark:text-slate-300 hover:border-amber-500/50'
            }`}
          >
            <span>⚖️</span>
            <span>{showFormulaSim ? 'Hide Formula Simulator' : 'Dough Formula Simulator'}</span>
          </button>

          <button
            onClick={loadAllData}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition duration-150 active:scale-95 shadow-sm"
          >
            <RotateCw size={14} className={loading ? 'animate-spin text-amber-500' : 'text-slate-400'} />
            {t('refreshEngine', { defaultValue: 'Sync Engine' })}
          </button>

          {selectedCalculationBatchId && selectedCalculationBatchId !== 'all' && (
            <button
              onClick={() => setKitchenMode(true)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white text-xs font-black transition duration-150 active:scale-95 shadow-lg shadow-amber-500/20"
            >
              <span>🧑‍🍳</span>
              {t('kitchenModeButton', { defaultValue: 'Kitchen Mode' })}
            </button>
          )}
        </div>
      </div>

      {/* ─── LEVEL 2: INTERACTIVE BAKER'S PERCENTAGE & HYDRATION FORMULA SIMULATOR ─── */}
      {showFormulaSim && (() => {
        const flourG = simFlourKg * 1000;
        const waterG = (flourG * simHydration) / 100;
        const starterG = (flourG * simStarterPct) / 100;
        const saltG = (flourG * simSaltPct) / 100;
        const totalDoughG = flourG + waterG + starterG + saltG;
        const estLoaves = (totalDoughG / 820).toFixed(1);

        const flourPct = (flourG / totalDoughG) * 100;
        const waterPct = (waterG / totalDoughG) * 100;
        const starterPct = (starterG / totalDoughG) * 100;
        const saltPct = (saltG / totalDoughG) * 100;

        return (
          <div className="glass-panel rounded-3xl p-6 border border-amber-500/30 bg-gradient-to-br from-amber-500/10 via-slate-900/60 to-blue-500/10 shadow-xl space-y-6 no-print animate-modal-pop">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xl">⚖️</span>
                  <h3 className="text-sm font-black uppercase tracking-wider text-slate-800 dark:text-white">
                    Interactive Baker's Percentage & Hydration Simulator
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                    LIVE CALC
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                  Adjust target flour batch size and Baker's Percentages in real time to simulate exact dough weight and loaf yield.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowFormulaSim(false)}
                className="text-xs text-slate-400 hover:text-white font-bold px-2.5 py-1 rounded-lg hover:bg-white/10 transition"
              >
                ✕ Close Simulator
              </button>
            </div>

            {/* Range Sliders Controls */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {/* Total Flour Slider */}
              <div className="space-y-2 saas-card p-4">
                <div className="flex justify-between items-center text-xs font-bold">
                  <span className="text-slate-400 uppercase tracking-wider text-[10px]">Total Flour Weight</span>
                  <span className="font-mono text-amber-500 font-black text-sm">{simFlourKg.toFixed(1)} kg</span>
                </div>
                <input
                  type="range"
                  min="1.0"
                  max="50.0"
                  step="0.5"
                  value={simFlourKg}
                  onChange={(e) => setSimFlourKg(parseFloat(e.target.value))}
                  className="saas-slider"
                />
                <span className="text-[10px] text-slate-400 block text-right font-mono">100.0% Base</span>
              </div>

              {/* Hydration % Slider */}
              <div className="space-y-2 saas-card p-4">
                <div className="flex justify-between items-center text-xs font-bold">
                  <span className="text-slate-400 uppercase tracking-wider text-[10px]">Hydration %</span>
                  <span className="font-mono text-blue-500 font-black text-sm">{simHydration}%</span>
                </div>
                <input
                  type="range"
                  min="60"
                  max="90"
                  step="1"
                  value={simHydration}
                  onChange={(e) => setSimHydration(parseInt(e.target.value, 10))}
                  className="saas-slider"
                />
                <span className="text-[10px] text-slate-400 block text-right font-mono">{(waterG / 1000).toFixed(2)} kg Water</span>
              </div>

              {/* Starter % Slider */}
              <div className="space-y-2 saas-card p-4">
                <div className="flex justify-between items-center text-xs font-bold">
                  <span className="text-slate-400 uppercase tracking-wider text-[10px]">Levain / Starter %</span>
                  <span className="font-mono text-amber-600 font-black text-sm">{simStarterPct}%</span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="35"
                  step="1"
                  value={simStarterPct}
                  onChange={(e) => setSimStarterPct(parseInt(e.target.value, 10))}
                  className="saas-slider"
                />
                <span className="text-[10px] text-slate-400 block text-right font-mono">{starterG} g Levain</span>
              </div>

              {/* Salt % Slider */}
              <div className="space-y-2 saas-card p-4">
                <div className="flex justify-between items-center text-xs font-bold">
                  <span className="text-slate-400 uppercase tracking-wider text-[10px]">Salt %</span>
                  <span className="font-mono text-emerald-500 font-black text-sm">{simSaltPct.toFixed(1)}%</span>
                </div>
                <input
                  type="range"
                  min="1.0"
                  max="3.5"
                  step="0.1"
                  value={simSaltPct}
                  onChange={(e) => setSimSaltPct(parseFloat(e.target.value))}
                  className="saas-slider"
                />
                <span className="text-[10px] text-slate-400 block text-right font-mono">{saltG} g Salt</span>
              </div>
            </div>

            {/* Calculated Weight Summary Pills */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-center">
                <span className="text-[9px] uppercase font-bold text-amber-600 dark:text-amber-400 block">Flour Weight</span>
                <span className="font-mono text-base font-black text-slate-800 dark:text-slate-100">{(flourG / 1000).toFixed(2)} kg</span>
              </div>
              <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-xl text-center">
                <span className="text-[9px] uppercase font-bold text-blue-600 dark:text-blue-400 block">Water Weight</span>
                <span className="font-mono text-base font-black text-slate-800 dark:text-slate-100">{(waterG / 1000).toFixed(2)} kg</span>
              </div>
              <div className="p-3 bg-orange-500/10 border border-orange-500/20 rounded-xl text-center">
                <span className="text-[9px] uppercase font-bold text-orange-600 dark:text-orange-400 block">Levain Weight</span>
                <span className="font-mono text-base font-black text-slate-800 dark:text-slate-100">{(starterG / 1000).toFixed(2)} kg</span>
              </div>
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-center">
                <span className="text-[9px] uppercase font-bold text-emerald-600 dark:text-emerald-400 block">Salt Weight</span>
                <span className="font-mono text-base font-black text-slate-800 dark:text-slate-100">{saltG} g</span>
              </div>
            </div>

            {/* Total Dough Composition Bar & Est Loaf Yield */}
            <div className="p-4 bg-slate-950/60 rounded-2xl border border-slate-800 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2 text-xs font-black">
                <span className="text-slate-300 uppercase tracking-wider">Total Batch Mass:</span>
                <span className="font-mono text-emerald-400 text-base font-black">
                  {(totalDoughG / 1000).toFixed(2)} kg total dough (~{estLoaves} loaves @ 820g)
                </span>
              </div>

              {/* Visual Composition Stacked Bar */}
              <div className="h-4 w-full bg-slate-900 rounded-full overflow-hidden flex border border-slate-800 p-0.5 gap-0.5">
                <div style={{ width: `${flourPct}%` }} className="bg-amber-500 h-full rounded-l-full" title={`Flour: ${flourPct.toFixed(1)}%`} />
                <div style={{ width: `${waterPct}%` }} className="bg-blue-500 h-full" title={`Water: ${waterPct.toFixed(1)}%`} />
                <div style={{ width: `${starterPct}%` }} className="bg-orange-500 h-full" title={`Starter: ${starterPct.toFixed(1)}%`} />
                <div style={{ width: `${saltPct}%` }} className="bg-emerald-500 h-full rounded-r-full" title={`Salt: ${saltPct.toFixed(1)}%`} />
              </div>

              <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 pt-1 flex-wrap gap-2">
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500 inline-block"></span> Flour ({flourPct.toFixed(1)}%)</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-500 inline-block"></span> Water ({waterPct.toFixed(1)}%)</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-orange-500 inline-block"></span> Starter ({starterPct.toFixed(1)}%)</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500 inline-block"></span> Salt ({saltPct.toFixed(1)}%)</span>
              </div>
            </div>
          </div>
        );
      })()}

      {/* CONDITIONAL BODY LOADING / EMPTY / MAIN CONTENT */}
      {loading ? (
        <div className="rounded-3xl p-16 border border-slate-200 dark:border-slate-800 text-center shadow-lg bg-white dark:bg-slate-900/60 backdrop-blur-md animate-fade-in">
          <div className="flex flex-col items-center justify-center space-y-4">
            <div className="relative flex items-center justify-center">
              <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
              <span className="absolute text-lg">🌾</span>
            </div>
            <p className="text-xs text-slate-400 font-extrabold tracking-wide uppercase mt-4">
              {t('loadingOperations', { defaultValue: 'Calculating recipe weights, batch costs, and inventories...' })}
            </p>
          </div>
        </div>
      ) : !calculations ? (
        <div className="rounded-3xl p-16 border border-slate-200 dark:border-slate-800 text-center shadow-lg bg-white dark:bg-slate-900/60 backdrop-blur-md animate-fade-in">
          <div className="flex flex-col items-center justify-center space-y-5 max-w-md mx-auto">
            <div className="w-16 h-16 bg-amber-500/10 rounded-2xl border border-amber-500/20 flex items-center justify-center text-3xl animate-pulse">
              🌾
            </div>
            <div>
              <h4 className="text-base font-extrabold text-slate-800 dark:text-slate-200">
                {t('noCalculationsAvailable', { defaultValue: 'No Calculation Data Available' })}
              </h4>
              <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                {selectedCalculationBatchId === 'all'
                  ? t('noCalculationsDesc', { defaultValue: 'There are no active orders scheduled, or the BakEngine calculation service is offline. Place an order or schedule a batch.' })
                  : t('noHistoricalCalculationsDesc', { defaultValue: 'No calculation record could be compiled for this historical batch. It may have no bakes allocated.' })
                }
              </p>
            </div>
            {selectedCalculationBatchId === 'all' && (
              <button
                type="button"
                onClick={loadAllData}
                className="py-2.5 px-6 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold transition duration-250 shadow-md shadow-amber-500/20 active:scale-95"
              >
                {t('refreshEngine', { defaultValue: 'Reload Engine' })}
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Historical Batch Selected Banner */}
          {selectedCalculationBatchId !== 'all' && batches && (() => {
            const selectedBatch = batches.find(b => b.id === selectedCalculationBatchId);
            if (!selectedBatch) return null;
            const isArchived = ['COMPLETED', 'BAKED'].includes(selectedBatch.status);
            if (!isArchived) return null;
            const formattedDate = new Date(selectedBatch.date).toLocaleDateString(undefined, {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric'
            });
            return (
              <div className="rounded-2xl p-4 border border-amber-500/30 bg-amber-500/10 text-amber-300 flex items-center justify-between flex-wrap gap-4 animate-rise no-print backdrop-blur-xl">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">📦</span>
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-wider text-amber-200">
                      {t('historicalBatchView', { defaultValue: 'Viewing Archived Batch Run' })}
                    </h4>
                    <p className="text-[11px] opacity-90 mt-0.5 font-medium text-amber-300/80">
                      {t('historicalBatchViewDesc', { 
                        defaultValue: 'You are viewing the compiled recipes, ingredients, and metrics for Batch #{uid} (baked on {date}).' 
                      }).replace('{uid}', selectedBatch.id.slice(0, 8).toUpperCase()).replace('{date}', formattedDate)}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => handleBatchFilterChange({ target: { value: 'all' } })}
                  className="py-2 px-4 rounded-xl bg-amber-500/20 hover:bg-amber-500 text-amber-200 hover:text-white text-[10px] font-extrabold transition duration-150 uppercase tracking-wider border border-amber-500/40"
                >
                  {t('backToActiveQueue', { defaultValue: 'Return to Active Queue' })}
                </button>
              </div>
            );
          })()}

      {/* Top Active Production Batch Pipeline Control */}
      {batches && batches.length > 0 && (() => {
        const topBatch = (selectedCalculationBatchId !== 'all' 
          ? batches.find(b => b.id === selectedCalculationBatchId) 
          : batches.find(b => b.status === 'IN_PRODUCTION' || b.status === 'LOCKED')) || batches[0];
        
        if (!topBatch) return null;

        return (
          <div className="rounded-2xl p-5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm no-print relative overflow-hidden">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 relative z-10">
              <div className="space-y-1">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="text-xl">🔥</span>
                  <h3 className="font-black text-sm text-slate-900 dark:text-white uppercase tracking-wide">
                    Production Batch Run #{topBatch.id.slice(0, 8).toUpperCase()}
                  </h3>
                  <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-300 font-mono border border-amber-500/30">
                    📅 {new Date(topBatch.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
                  </span>
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                    ({topBatch.orders?.length || 0} orders)
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 flex-wrap sm:flex-nowrap">
                {[
                  { id: 'DRAFT', label: 'Draft', icon: '📝' },
                  { id: 'IN_PRODUCTION', label: 'In Production', icon: '🥣' },
                  { id: 'BAKED', label: 'Baked', icon: '🥯' },
                  { id: 'COMPLETED', label: 'Completed', icon: '✅' }
                ].map((stage) => {
                  const isActive = topBatch.status === stage.id || (stage.id === 'IN_PRODUCTION' && topBatch.status === 'LOCKED');
                  return (
                    <button
                      key={stage.id}
                      type="button"
                      onClick={() => handleUpdateBatchStatus && handleUpdateBatchStatus(topBatch.id, stage.id)}
                      className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all duration-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                        isActive
                          ? 'bg-amber-500 text-white shadow-sm scale-[1.02]'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-white dark:hover:bg-slate-800'
                      }`}
                    >
                      <span>{stage.icon}</span>
                      <span>{stage.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Sleek High-Impact SaaS Metrics Widget */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between transition">
          <span className="text-[10px] uppercase font-black tracking-widest text-slate-400">
            {t('totalActiveOrders', { defaultValue: 'Total Active Orders' })}
          </span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-black text-slate-900 dark:text-white tracking-tight font-mono">
              {calculations ? (calculations.summary?.totalActiveOrders ?? calculations.ordersCount ?? 0) : 0}
            </span>
            <span className="text-xs text-amber-600 dark:text-amber-400 font-extrabold uppercase tracking-wider">{t('ordersLabel', { defaultValue: 'orders' })}</span>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between transition">
          <span className="text-[10px] uppercase font-black tracking-widest text-slate-400">
            {t('totalProductsBaking', { defaultValue: 'Total Products Baking' })}
          </span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-black text-slate-900 dark:text-white tracking-tight font-mono">
              {calculations ? (calculations.summary?.totalProductsCount ?? (calculations.productBreakdown?.reduce((acc, p) => acc + (p.quantity || 0), 0) ?? 0)) : 0}
            </span>
            <span className="text-xs text-sky-600 dark:text-sky-400 font-extrabold uppercase tracking-wider">{t('itemsLabel', { defaultValue: 'loaves' })}</span>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between transition">
          <span className="text-[10px] uppercase font-black tracking-widest text-slate-400">
            {t('cumulFlourKg', { defaultValue: 'Cumulative Flour' })}
          </span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-black text-slate-900 dark:text-white tracking-tight font-mono">
              {calculations ? (calculations.summary.totalFlourGrams / 1000).toFixed(1) : '0.0'}
            </span>
            <span className="text-xs text-emerald-600 dark:text-emerald-400 font-extrabold uppercase tracking-wider">kg flour</span>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between transition">
          <span className="text-[10px] uppercase font-black tracking-widest text-slate-400">
            {t('totalEstDoughWeight', { defaultValue: 'Est. Dough Weight' })}
          </span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-black text-slate-900 dark:text-white tracking-tight font-mono">
              {calculations ? (calculations.summary.totalDoughWeightGrams / 1000).toFixed(1) : '0.0'}
            </span>
            <span className="text-xs text-amber-600 dark:text-amber-400 font-extrabold uppercase tracking-wider">kg dough</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 Columns: Chronological bake workflow */}
        <div className="lg:col-span-2 space-y-8">

          {/* PRO MODE VS STANDARD MODE BRANCH */}
          {isProMode ? (
            /* ULTRA-RAW BRUTALIST MIXING BENCH SHEET FOR PRO MODE */
            <div className="space-y-6 py-2">
              {/* Top Control Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <h2 className="text-lg md:text-xl font-black uppercase tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
                    <span>⚡</span>
                    <span>Pro Mixing Bench Sheet</span>
                  </h2>
                  <p className="text-xs font-bold text-slate-500 uppercase mt-0.5 font-mono">
                    {selectedCalculationBatchId === 'all' ? 'All Batches Combined' : `Batch: ${selectedCalculationBatchId}`}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEnableRatioAutoCalc(!enableRatioAutoCalc)}
                    className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white font-black text-xs uppercase tracking-wider rounded-xl cursor-pointer shadow-sm transition"
                  >
                    Starter Mode: {enableRatioAutoCalc ? 'Auto-Ratio ON' : 'Auto-Ratio OFF'}
                  </button>
                </div>
              </div>

              {/* 1. STARTER FEEDING SECTION */}
              <div className="space-y-4">
                <div className="flex justify-between items-center pb-1">
                  <h3 className="text-xs font-black uppercase tracking-wider text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                    <span>🧪</span>
                    <span>1. Starter Feeding</span>
                  </h3>
                  <span className="text-[10px] font-mono font-bold text-slate-400 uppercase">Target Weights</span>
                </div>

                {calculations && calculations.summary.startersBreakdown && calculations.summary.startersBreakdown.length > 0 ? (
                  <div className="space-y-4">
                    {calculations.summary.startersBreakdown.map((sb) => {
                      const activeStarterName = starterOverrides[sb.name] || sb.name;
                      const target = Math.ceil(sb.grams);
                      if (target <= 0) return null;

                      const profile = starters.find(s => s.name === activeStarterName) || {
                        id: 'standard-starter',
                        name: activeStarterName || 'Standard Sourdough Starter',
                        seedParts: 1,
                        flourParts: 2,
                        waterParts: 2
                      };

                      const scaledTarget = Math.ceil(target * (1 + (starterWasteFactor / 100)));
                      const getVal = (stateObj, starterName, defaultVal) => {
                        if (typeof stateObj === 'object' && stateObj !== null) {
                          return stateObj[starterName] !== undefined ? stateObj[starterName] : defaultVal;
                        }
                        return stateObj !== undefined && stateObj !== "" ? stateObj : defaultVal;
                      };

                      const reserveVal = parseFloat(getVal(starterReserve, activeStarterName, 100)) || 0;
                      const seedVal = parseFloat(getVal(availableStarterSeed, activeStarterName, 100)) || 0;
                      const totalTarget = scaledTarget + reserveVal;

                      const currentPresetRatio = (() => {
                        const r = getVal(starterPresetRatio, activeStarterName, '');
                        if (r) return r;
                        return `${profile.seedParts || 1}:${profile.flourParts || 2}:${profile.waterParts || 2}`;
                      })();

                      let seedWeight = 0;
                      let flourWeight = 0;
                      let waterWeight = 0;

                      if (!enableRatioAutoCalc) {
                        const neededAddition = Math.max(0, totalTarget - seedVal);
                        flourWeight = Math.ceil(neededAddition / 2);
                        waterWeight = Math.ceil(neededAddition / 2);
                        seedWeight = seedVal;
                      } else {
                        const [seedParts, flourParts, waterParts] = currentPresetRatio.split(':').map(Number);
                        const totalParts = (seedParts || 1) + (flourParts || 2) + (waterParts || 2);
                        const weightPerPart = totalTarget / (totalParts || 5);
                        seedWeight = Math.ceil(weightPerPart * (seedParts || 1));
                        flourWeight = Math.ceil(weightPerPart * (flourParts || 2));
                        waterWeight = Math.ceil(weightPerPart * (waterParts || 2));
                      }

                      return (
                        <div key={profile.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 shadow-sm">
                          <div className="flex justify-between items-center">
                            <span className="text-sm font-black text-slate-900 dark:text-white">🧪 {profile.name}</span>
                            <span className="text-xs font-mono font-black text-amber-600 dark:text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded-lg border border-amber-500/20">
                              Target: {totalTarget} g
                            </span>
                          </div>

                          {/* CONTROLS ROW */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                            {/* SEED IN JAR */}
                            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                              <span className="text-xs font-black text-slate-500">Seed in Jar:</span>
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="number"
                                  value={getVal(availableStarterSeed, activeStarterName, 100)}
                                  onChange={(e) => {
                                    const raw = e.target.value;
                                    let val = raw;
                                    if (raw !== "") {
                                      val = parseInt(raw, 10);
                                      if (isNaN(val)) val = "";
                                    }
                                    if (typeof availableStarterSeed === 'object' && availableStarterSeed !== null) {
                                      setAvailableStarterSeed({
                                        ...availableStarterSeed,
                                        [activeStarterName]: val
                                      });
                                    } else {
                                      setAvailableStarterSeed(val);
                                    }
                                  }}
                                  className="w-20 px-2 py-1 text-xs font-mono font-black border rounded-lg border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-center"
                                />
                                <span className="text-xs font-mono font-bold text-slate-400">g</span>
                              </div>
                            </div>

                            {/* LEFTOVER RESERVE */}
                            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                              <span className="text-xs font-black text-slate-500">Reserve Leftover:</span>
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="number"
                                  value={getVal(starterReserve, activeStarterName, 100)}
                                  onChange={(e) => {
                                    const raw = e.target.value;
                                    let val = raw;
                                    if (raw !== "") {
                                      val = parseInt(raw, 10);
                                      if (isNaN(val)) val = "";
                                    }
                                    if (typeof starterReserve === 'object' && starterReserve !== null) {
                                      setStarterReserve({
                                        ...starterReserve,
                                        [activeStarterName]: val
                                      });
                                    } else {
                                      setStarterReserve(val);
                                    }
                                  }}
                                  className="w-20 px-2 py-1 text-xs font-mono font-black border rounded-lg border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-center"
                                />
                                <span className="text-xs font-mono font-bold text-slate-400">g</span>
                              </div>
                            </div>
                          </div>

                          {/* STARTER INGREDIENTS METRICS GRID */}
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                            <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-center">
                              <span className="text-[10px] font-black uppercase text-slate-500 block">1. Seed</span>
                              <div className="text-xl font-black font-mono text-slate-900 dark:text-white mt-0.5">{seedWeight} g</div>
                            </div>
                            <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-center">
                              <span className="text-[10px] font-black uppercase text-slate-500 block">2. Flour</span>
                              <div className="text-xl font-black font-mono text-amber-600 dark:text-amber-400 mt-0.5">{flourWeight} g</div>
                            </div>
                            <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-center">
                              <span className="text-[10px] font-black uppercase text-slate-500 block">3. Water</span>
                              <div className="text-xl font-black font-mono text-blue-600 dark:text-blue-400 mt-0.5">{waterWeight} g</div>
                            </div>
                            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-center">
                              <span className="text-[10px] font-black uppercase text-amber-700 dark:text-amber-300 block">Total Levain</span>
                              <div className="text-xl font-black font-mono text-amber-600 dark:text-amber-400 mt-0.5">{seedWeight + flourWeight + waterWeight} g</div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-mono text-slate-400 text-center uppercase">
                    No starter feeding required for active batch.
                  </div>
                )}
              </div>

              {/* 2. BOWL MIXING & PORTIONS SECTION */}
              <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
                <div className="flex justify-between items-center pb-1">
                  <h3 className="text-xs font-black uppercase tracking-wider text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                    <span>🥣</span>
                    <span>2. Bowl Mixing & Portions</span>
                  </h3>
                  <span className="text-[10px] font-mono font-bold text-slate-400 uppercase">Sequential Order</span>
                </div>

                {calculations && calculations.productBreakdown && calculations.productBreakdown.length > 0 ? (
                  <div className="space-y-4">
                    {(() => {
                      const groups = {};
                      calculations.productBreakdown.forEach((pb) => {
                        const singleFlour = pb.flour / pb.quantity;
                        if (!singleFlour || singleFlour === 0) return;
                        
                        const singleWater = pb.water / pb.quantity;
                        const singleStarter = pb.starter / pb.quantity;
                        const singleSalt = pb.salt / pb.quantity;
                        
                        const hydrationPct = Math.round((singleWater / singleFlour) * 100);
                        const starterPct = Math.round((singleStarter / singleFlour) * 100);
                        const saltPct = Math.round((singleSalt / singleFlour) * 100 * 10) / 10;
                        
                        const floursPct = Object.entries(pb.floursBreakdown || {}).map(([fName, fGrams]) => {
                          const pct = Math.round((fGrams / pb.flour) * 100);
                          return { name: fName, pct };
                        }).filter(item => item.pct > 0);
                        floursPct.sort((a, b) => a.name.localeCompare(b.name));
                        const sortedFloursStr = floursPct.map(item => `${item.name}:${item.pct}%`).join(',');
                        
                        const extrasPct = Object.entries(pb.extraIngredients || {}).map(([extName, extGrams]) => {
                          const pct = Math.round((extGrams / pb.flour) * 100);
                          return { name: extName, pct };
                        }).filter(item => item.pct > 0);
                        extrasPct.sort((a, b) => a.name.localeCompare(b.name));
                        const sortedExtrasStr = extrasPct.map(item => `${item.name}:${item.pct}%`).join(',');
                        
                        const signature = `H${hydrationPct}:S${starterPct}:Sa${saltPct}:F[${sortedFloursStr}]:E[${sortedExtrasStr}]`;
                        
                        if (!groups[signature]) {
                          groups[signature] = {
                            signature,
                            hydrationPct,
                            starterPct,
                            saltPct,
                            flour: 0,
                            water: 0,
                            starter: 0,
                            salt: 0,
                            floursBreakdown: {},
                            extraIngredients: {},
                            productNames: [],
                            variants: [],
                            floursPctList: floursPct,
                            extrasPctList: extrasPct
                          };
                        }
                        
                        const g = groups[signature];
                        g.flour += pb.flour;
                        g.water += pb.water;
                        g.starter += pb.starter;
                        g.salt += pb.salt;
                        
                        if (!g.productNames.includes(pb.productName)) {
                          g.productNames.push(pb.productName);
                        }
                        
                        if (pb.floursBreakdown) {
                          Object.entries(pb.floursBreakdown).forEach(([fName, fGrams]) => {
                            g.floursBreakdown[fName] = (g.floursBreakdown[fName] || 0) + fGrams;
                          });
                        }
                        
                        if (pb.extraIngredients) {
                          Object.entries(pb.extraIngredients).forEach(([extName, extGrams]) => {
                            g.extraIngredients[extName] = (g.extraIngredients[extName] || 0) + extGrams;
                          });
                        }
                        
                        const singleExtras = Object.values(pb.extraIngredients || {}).reduce((acc, curr) => acc + curr, 0) / pb.quantity;
                        const singleDoughWeight = singleFlour + singleWater + singleStarter + singleSalt + singleExtras;
                        
                        g.variants.push({
                          productName: pb.productName,
                          size: pb.variantSize,
                          quantity: pb.quantity,
                          singleFlour,
                          singleDoughWeight
                        });
                      });

                      return Object.values(groups);
                    })().map((group, idx) => {
                      const totalExtrasWeight = Object.values(group.extraIngredients).reduce((a, b) => a + Number(b || 0), 0);
                      const totalBatchWeight = group.flour + group.water + group.starter + group.salt + totalExtrasWeight;

                      return (
                        <div key={idx} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 shadow-sm">
                          {/* Batch Header */}
                          <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-3">
                            <span className="text-base font-black text-slate-900 dark:text-white">🥣 {group.productNames.join(" & ")}</span>
                            <span className="text-xs font-mono font-black text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-lg border border-emerald-500/20">
                              Total Bowl: {Math.ceil(totalBatchWeight)} g
                            </span>
                          </div>

                          {/* Sequential Mixing List */}
                          <div className="space-y-2 text-sm">
                            <div className="flex justify-between items-center py-1.5 border-b border-slate-100 dark:border-slate-800/60">
                              <span className="font-extrabold text-slate-500">1. FLOUR</span>
                              <span className="text-lg font-black font-mono text-slate-900 dark:text-white">{Math.ceil(group.flour)} g</span>
                            </div>

                            {/* Flour Breakdown if multiple */}
                            {Object.keys(group.floursBreakdown).length > 1 && (
                              <div className="pl-4 space-y-1 text-xs text-amber-600 dark:text-amber-400 font-bold">
                                {Object.entries(group.floursBreakdown).map(([fName, fGrams]) => (
                                  <div key={fName} className="flex justify-between">
                                    <span>↳ {fName.toUpperCase()}</span>
                                    <span className="font-mono font-black">{Math.ceil(fGrams)} g</span>
                                  </div>
                                ))}
                              </div>
                            )}

                            <div className="flex justify-between items-center py-1.5 border-b border-slate-100 dark:border-slate-800/60">
                              <span className="font-extrabold text-slate-500">2. WATER</span>
                              <span className="text-lg font-black font-mono text-blue-600 dark:text-blue-400">{Math.ceil(group.water)} g</span>
                            </div>

                            <div className="flex justify-between items-center py-1.5 border-b border-slate-100 dark:border-slate-800/60">
                              <span className="font-extrabold text-slate-500">3. STARTER</span>
                              <span className="text-lg font-black font-mono text-amber-600 dark:text-amber-400">{Math.ceil(group.starter)} g</span>
                            </div>

                            <div className="flex justify-between items-center py-1.5 border-b border-slate-100 dark:border-slate-800/60">
                              <span className="font-extrabold text-slate-500">4. SALT</span>
                              <span className="text-lg font-black font-mono text-slate-900 dark:text-white">{Math.ceil(group.salt)} g</span>
                            </div>

                            {/* Extras if any */}
                            {Object.keys(group.extraIngredients).length > 0 && (
                              <div className="space-y-1 py-1.5 border-b border-slate-100 dark:border-slate-800/60">
                                <div className="flex justify-between items-center">
                                  <span className="font-extrabold text-purple-600 dark:text-purple-400">5. EXTRAS</span>
                                  <span className="text-lg font-black font-mono text-purple-600 dark:text-purple-400">{Math.ceil(totalExtrasWeight)} g</span>
                                </div>
                                <div className="pl-4 space-y-1 text-xs text-purple-600 dark:text-purple-400 font-bold">
                                  {Object.entries(group.extraIngredients).map(([extName, extGrams]) => (
                                    <div key={extName} className="flex justify-between">
                                      <span>↳ {extName.toUpperCase()}</span>
                                      <span className="font-mono font-black">{Math.ceil(extGrams)} g</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>

                          {/* Portioning Weights Callout */}
                          <div className="mt-3 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                            <span className="text-[10px] font-black uppercase block text-slate-400 mb-2">⚖️ Scale Portioning Target:</span>
                            {group.variants.map((v, vIdx) => (
                              <div key={vIdx} className="flex flex-col sm:flex-row sm:items-center justify-between text-xs font-black gap-1">
                                <span className="text-slate-700 dark:text-slate-300">{v.productName.toUpperCase()} ({v.quantity} UNITS @ {v.size}):</span>
                                <span className="text-base font-mono text-emerald-600 dark:text-emerald-400 font-black">
                                  {Math.ceil(v.singleDoughWeight)} g EACH
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-mono text-slate-400 text-center uppercase">
                    No bowl mixing data available.
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* STANDARD MODE WITH FULL UI CARDS & PANELS */
            <>
              {/* Baker's Financial Margin & Costing Panel */}
              {calculations && (
                <div className="rounded-3xl border border-slate-800 bg-slate-900/90 shadow-xl p-4 backdrop-blur-xl space-y-3">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-base">💰</span>
                      <div>
                        <h4 className="text-xs font-black uppercase tracking-wider text-slate-100">
                          {t('financialPerformanceTitle', { defaultValue: "Batch Financials" })}
                        </h4>
                        <p className="text-xs text-slate-400 mt-0.5 font-mono">
                          Sales: <strong className="text-white">€{calculateBatchRevenue().toFixed(2)}</strong> | Profit: <strong className="text-emerald-400 font-black">€{(calculateBatchRevenue() - calculateBatchCost()).toFixed(2)}</strong>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {(() => {
                        const revenue = calculateBatchRevenue();
                        const cost = calculateBatchCost();
                        const profit = revenue - cost;
                        const margin = revenue > 0 ? (profit / revenue) * 100 : 0;
                        return (
                          <div className="px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-xs font-mono font-black flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                            {margin.toFixed(1)}% Margin
                          </div>
                        );
                      })()}

                      <button
                        type="button"
                        onClick={() => setShowOverviewFinancials(!showOverviewFinancials)}
                        className="px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-extrabold text-slate-300 transition cursor-pointer"
                      >
                        {showOverviewFinancials ? 'Hide Details' : 'Show Details'}
                      </button>
                    </div>
                  </div>

                  {showOverviewFinancials && (
                    <div className="space-y-3 pt-3 border-t border-slate-800 animate-rise">
                      <div className="grid grid-cols-3 gap-3">
                        <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 text-center">
                          <span className="text-[10px] uppercase font-black tracking-wider text-slate-400 block">{t('grossSales', { defaultValue: 'Gross Sales' })}</span>
                          <span className="text-xl md:text-2xl font-black text-white mt-1 block font-mono">
                            €{calculateBatchRevenue().toFixed(2)}
                          </span>
                        </div>
                        <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 text-center">
                          <span className="text-[10px] uppercase font-black tracking-wider text-slate-400 block">{t('ingredientCost', { defaultValue: 'Ingredient Cost' })}</span>
                          <span className="text-xl md:text-2xl font-black text-rose-400 mt-1 block font-mono">
                            - €{calculateBatchCost().toFixed(2)}
                          </span>
                        </div>
                        <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 text-center">
                          <span className="text-[10px] uppercase font-black tracking-wider text-slate-400 block">{t('projectedProfit', { defaultValue: 'Projected Net Profit' })}</span>
                          <span className="text-xl md:text-2xl font-black text-emerald-400 mt-1 block font-mono">
                            €{(calculateBatchRevenue() - calculateBatchCost()).toFixed(2)}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

          {/* STEP 1: Sourdough Starter Feeding Assistant */}
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800/40 flex-wrap gap-2">
              <h4 className="text-sm font-black uppercase tracking-wider text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <span className="bg-amber-500 text-white w-5 h-5 rounded-full flex items-center justify-center text-xs font-black">1</span>
                {isProMode ? 'Starter Feeding' : t('step1StarterFeeding', { defaultValue: 'Step 1: Sourdough Starter Feeding Assistant' })}
              </h4>

              {/* Toggle Ratio Mode vs Direct Seed Mode */}
              <button
                type="button"
                onClick={() => setEnableRatioAutoCalc(!enableRatioAutoCalc)}
                className={`px-3 py-1.5 rounded-xl text-xs font-black border flex items-center gap-2 transition duration-200 shadow-sm cursor-pointer ${
                  enableRatioAutoCalc
                    ? 'bg-amber-500 text-slate-950 border-amber-400 font-black shadow-amber-500/20'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-amber-500/50'
                }`}
              >
                <span>{enableRatioAutoCalc ? '⚡ Auto-Ratio Calculator ON' : '⚖️ Auto-Ratio Calculator OFF'}</span>
                <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-black ${
                  enableRatioAutoCalc ? 'bg-slate-950 text-amber-400' : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                }`}>
                  {enableRatioAutoCalc ? 'AUTO SEED' : 'DIRECT INPUT'}
                </span>
              </button>
            </div>

            {calculations && calculations.summary.startersBreakdown && calculations.summary.startersBreakdown.length > 0 ? (
              <div className="space-y-4">
                {calculations.summary.startersBreakdown.map((sb) => {
                  const activeStarterName = starterOverrides[sb.name] || sb.name;
                  const target = Math.ceil(sb.grams);
                  if (target <= 0) return null;

                  // Find configuration profile
                  const profile = starters.find(s => s.name === activeStarterName) || {
                    id: 'standard-starter',
                    name: activeStarterName || 'Standard Sourdough Starter',
                    seedParts: 1,
                    flourParts: 2,
                    waterParts: 2,
                    floursBreakdown: [{ name: 'Manitoba', percentage: 100 }]
                  };

                  // Scale target tonight by starterWasteFactor to cover transfer/scraping loss:
                  const scaledTarget = Math.ceil(target * (1 + (starterWasteFactor / 100)));

                  // Keyed lookup helper
                  const getVal = (stateObj, starterName, defaultVal) => {
                    if (typeof stateObj === 'object' && stateObj !== null) {
                      return stateObj[starterName] !== undefined ? stateObj[starterName] : defaultVal;
                    }
                    return stateObj !== undefined && stateObj !== "" ? stateObj : defaultVal;
                  };

                  const reserveVal = parseFloat(getVal(starterReserve, activeStarterName, 100)) || 0;
                  const seedVal = parseFloat(getVal(availableStarterSeed, activeStarterName, 100)) || 0;
                  const currentPresetRatio = (() => {
                    const r = getVal(starterPresetRatio, activeStarterName, '');
                    if (r) return r;
                    return `${profile.seedParts || 1}:${profile.flourParts || 2}:${profile.waterParts || 2}`;
                  })();
                  const totalTarget = scaledTarget + reserveVal;

                  // Render fully interactive card for all starters
                  return (
                    <div key={profile.id} className="glass-card rounded-3xl p-5 border border-amber-500/20 bg-amber-500/5 dark:bg-amber-950/10 space-y-4 animate-rise">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-amber-500/10">
                        <div className="flex items-center gap-2">
                          <span className="text-xl">🧪</span>
                          <div>
                            <h4 className="text-sm font-black uppercase tracking-wider text-amber-600 dark:text-amber-400">
                              {profile.name}
                            </h4>
                          </div>
                        </div>

                        {/* Starter Profile Selector */}
                        <div className="flex items-center gap-3">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-black uppercase tracking-wider text-slate-400 whitespace-nowrap">
                              Starter:
                            </span>
                            <select
                              value={activeStarterName}
                              onChange={(e) => {
                                setStarterOverrides({
                                  ...starterOverrides,
                                  [sb.name]: e.target.value
                                });
                              }}
                              className="py-1 px-2.5 text-xs font-extrabold rounded-xl border border-amber-500/20 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                            >
                              {starters.map(s => (
                                <option key={s.id} value={s.name}>
                                  {s.name}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="bg-amber-500/10 text-amber-600 dark:text-amber-400 px-2 py-0.5 rounded-lg text-xs font-black tracking-wide whitespace-nowrap">
                            ⚙️ {profile.feedingMethod === 'method-b' ? 'Adaptive' : 'Preset'}
                          </div>
                        </div>
                      </div>

                      {/* Ratio presets & Custom Ratio Input */}
                      <div className="space-y-1.5 animate-rise">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-black uppercase tracking-wider text-slate-400 block">
                            {t('starterFeedingRatio', { defaultValue: 'Choose Feeding Ratio (Seed : Flour : Water)' })}
                          </label>
                          <span className={`text-xs font-mono font-bold ${enableRatioAutoCalc ? 'text-amber-600 dark:text-amber-400' : 'text-slate-400 dark:text-slate-500'}`}>
                            {enableRatioAutoCalc ? `Active Ratio: ${currentPresetRatio}` : '🔒 Ratio Selection Disabled'}
                          </span>
                        </div>

                        <div className={`flex flex-col sm:flex-row gap-2 items-center ${!enableRatioAutoCalc ? 'opacity-40 pointer-events-none grayscale' : ''}`}>
                          {/* Quick Preset Buttons */}
                          <div className="grid grid-cols-5 gap-1.5 flex-1 w-full">
                            {['1:1:1', '1:2:2', '1:3:3', '1:4:4', '1:5:5'].map((ratio) => (
                              <button
                                key={ratio}
                                type="button"
                                disabled={!enableRatioAutoCalc}
                                onClick={() => {
                                  if (typeof starterPresetRatio === 'object' && starterPresetRatio !== null) {
                                    setStarterPresetRatio({
                                      ...starterPresetRatio,
                                      [activeStarterName]: ratio
                                    });
                                  } else {
                                    setStarterPresetRatio(ratio);
                                  }
                                }}
                                className={`py-2 px-1 text-center rounded-xl text-xs font-black border transition duration-200 hover:scale-[1.02] cursor-pointer ${
                                  currentPresetRatio === ratio
                                    ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md shadow-amber-500/10'
                                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-amber-500/50'
                                }`}
                              >
                                {ratio}
                              </button>
                            ))}
                          </div>

                          {/* Custom Ratio Input Field */}
                          <div className="w-full sm:w-36 flex items-center gap-1.5">
                            <span className="text-xs font-bold text-slate-400 whitespace-nowrap">Custom:</span>
                            <input
                              type="text"
                              disabled={!enableRatioAutoCalc}
                              value={currentPresetRatio}
                              onChange={(e) => {
                                const val = e.target.value;
                                if (typeof starterPresetRatio === 'object' && starterPresetRatio !== null) {
                                  setStarterPresetRatio({
                                    ...starterPresetRatio,
                                    [activeStarterName]: val
                                  });
                                } else {
                                  setStarterPresetRatio(val);
                                }
                              }}
                              placeholder="e.g. 1:2:2"
                              className="p-1.5 w-full text-xs font-mono font-bold text-center rounded-xl border dark:bg-slate-950 dark:border-slate-800 bg-white text-amber-600 dark:text-amber-400 focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                            />
                          </div>
                        </div>

                      </div>

                      {/* Seed & Reserve Inputs */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                        <div className="space-y-1">
                          <label className="text-xs font-extrabold uppercase tracking-wider text-slate-400 block">
                            {t('availableSeedLabel', { defaultValue: 'Starter seed in jar (g)' })} {!enableRatioAutoCalc ? <span className="text-emerald-500 font-bold">(Your Actual Seed)</span> : <span className="text-amber-500 font-normal">(Manual)</span>}
                          </label>
                          <input
                            type="number"
                            value={getVal(availableStarterSeed, activeStarterName, 100)}
                            onChange={(e) => {
                              const raw = e.target.value;
                              let val = raw;
                              if (raw !== "") {
                                val = parseInt(raw, 10);
                                if (isNaN(val)) val = "";
                              }
                              if (typeof availableStarterSeed === 'object' && availableStarterSeed !== null) {
                                setAvailableStarterSeed({
                                  ...availableStarterSeed,
                                  [activeStarterName]: val
                                });
                              } else {
                                setAvailableStarterSeed(val);
                              }
                            }}
                            className="p-2.5 w-full text-base rounded-xl border dark:bg-slate-950 dark:border-slate-800 bg-white font-mono font-black text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-xs font-extrabold uppercase tracking-wider text-slate-400 block">
                            {t('desiredReserveLabel', { defaultValue: 'Desired leftover in jar (g)' })}
                          </label>
                          <input
                            type="number"
                            value={getVal(starterReserve, activeStarterName, 100)}
                            onChange={(e) => {
                              const raw = e.target.value;
                              let val = raw;
                              if (raw !== "") {
                                val = parseInt(raw, 10);
                                if (isNaN(val)) val = "";
                              }
                              if (typeof starterReserve === 'object' && starterReserve !== null) {
                                setStarterReserve({
                                  ...starterReserve,
                                  [activeStarterName]: val
                                });
                              } else {
                                setStarterReserve(val);
                              }
                            }}
                            className="p-2.5 w-full text-base rounded-xl border dark:bg-slate-950 dark:border-slate-800 bg-white font-mono font-black text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                          />
                        </div>

                        <div className="bg-slate-950/10 dark:bg-slate-950/40 p-3 rounded-xl border border-slate-200/50 dark:border-slate-800/50 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                          🎯 {t('bakingTarget', { defaultValue: 'Baking Target' })}: <strong className="text-slate-700 dark:text-slate-200 font-mono font-black text-sm">{target}g</strong><br />
                          🌾 {t('scaledTarget', { defaultValue: 'For Scraping Loss' })} ({starterWasteFactor}%): <strong className="text-slate-700 dark:text-slate-200 font-mono font-black text-sm">{scaledTarget}g</strong><br />
                          📈 {t('totalWithReserve', { defaultValue: 'Total Target' })}: <strong className="text-slate-700 dark:text-slate-200 font-mono font-black text-sm">{totalTarget}g</strong>
                        </div>
                      </div>

                      {/* Calculation Results splits */}
                      <div className="grid grid-cols-1 gap-4 pt-1">
                        {!enableRatioAutoCalc ? (
                          /* Mode OFF: User defines total starter in jar -> system calculates how much seed to put in feeding bowl + flour + water */
                          (() => {
                            const seedInJar = seedVal;
                            // Target 1:1:1 split for feeding, or use all seed if jar has less than ideal 1/3 share
                            const idealSeed = Math.floor(totalTarget / 3);
                            const starterToUse = seedInJar > 0 ? Math.min(seedInJar, idealSeed > 0 ? idealSeed : seedInJar) : 0;
                            const neededAddition = Math.max(0, totalTarget - starterToUse);
                            const feedFlour = Math.ceil(neededAddition / 2);
                            const feedWater = Math.ceil(neededAddition / 2);
                            const totalYield = starterToUse + feedFlour + feedWater;
                            const leftoverInJar = Math.max(0, seedInJar - starterToUse);

                            return (
                              <div className="p-5 rounded-2xl border border-blue-500/15 bg-blue-500/5 dark:bg-blue-950/10 space-y-4 animate-rise">
                                <div className="flex items-center justify-between flex-wrap gap-2">
                                  <span className="text-xs font-black uppercase tracking-wider text-blue-600 dark:text-blue-400 block">
                                    ⚖️ Fixed Seed Weight Feed ({seedInJar}g available in jar)
                                  </span>
                                  <span className="text-xs font-extrabold text-blue-500 bg-blue-500/10 px-2.5 py-1 rounded border border-blue-500/20">
                                    AUTO-RATIO OFF
                                  </span>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-slate-700 dark:text-slate-200">
                                  <div className="p-3 bg-white dark:bg-slate-950/60 rounded-xl border border-blue-500/30 flex justify-between items-center">
                                    <span className="text-xs font-bold text-slate-500">🧪 {t('starterSeedInput', { defaultValue: 'Take Seed From Jar' })}:</span>
                                    <strong className="font-mono text-blue-600 dark:text-blue-400 text-xl font-black">{starterToUse} g</strong>
                                  </div>
                                  <div className="p-3 bg-white dark:bg-slate-950/60 rounded-xl border border-blue-500/30 flex justify-between items-center">
                                    <span className="text-xs font-bold text-slate-500">🥖 {t('addFlourRatio', { defaultValue: 'Add Flour' })}:</span>
                                    <strong className="font-mono text-blue-600 dark:text-blue-400 text-xl font-black">{feedFlour} g</strong>
                                  </div>
                                  {profile.floursBreakdown && profile.floursBreakdown.length > 0 && (
                                    <div className="sm:col-span-2 pl-3 border-l-2 border-blue-500/30 ml-1 py-1 space-y-1 bg-blue-500/[0.02] p-2 rounded-lg">
                                      {profile.floursBreakdown.map((fb, fbIdx) => {
                                        const fbGrams = Math.ceil(feedFlour * (fb.percentage / 100));
                                        return (
                                          <div key={fbIdx} className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
                                            <span>↳ {fb.name} ({fb.percentage}%):</span>
                                            <strong className="font-mono font-bold">{fbGrams} g</strong>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}
                                  <div className="p-3 bg-white dark:bg-slate-950/60 rounded-xl border border-blue-500/30 flex justify-between items-center">
                                    <span className="text-xs font-bold text-slate-500">💧 {t('addWaterRatio', { defaultValue: 'Add Water' })}:</span>
                                    <strong className="font-mono text-blue-600 dark:text-blue-400 text-xl font-black">{feedWater} g</strong>
                                  </div>
                                  <div className="p-3 bg-white dark:bg-slate-950/60 rounded-xl border border-slate-200/50 dark:border-slate-800/60 flex justify-between items-center">
                                    <span className="text-xs font-bold text-slate-500">📈 {t('totalYieldProduced', { defaultValue: 'Total Levain Produced' })}:</span>
                                    <strong className="font-mono text-emerald-600 dark:text-emerald-400 text-xl font-black">{totalYield} g</strong>
                                  </div>
                                </div>

                                {!isProMode && (
                                  <div className="p-3 bg-emerald-500/10 rounded-xl border border-emerald-500/20 text-center text-xs text-emerald-700 dark:text-emerald-400 leading-normal font-semibold">
                                    ✨ <strong>Feeding Mix:</strong> Taking {starterToUse}g seed from your {seedInJar}g jar + {feedFlour}g flour + {feedWater}g water produces exactly {totalYield}g fresh levain ({leftoverInJar}g left in jar).
                                  </div>
                                )}
                              </div>
                            );
                          })()
                        ) : (
                          /* Mode ON: Auto-Ratio Calculation based on Target Batch Weight & Selected Ratio */
                          (() => {
                            const seedParts = parseInt(currentPresetRatio.split(':')[0], 10) || 1;
                            const flourParts = parseInt(currentPresetRatio.split(':')[1], 10) || 2;
                            const waterParts = parseInt(currentPresetRatio.split(':')[2], 10) || 2;
                            const totalParts = seedParts + flourParts + waterParts;

                            const weightPerPart = totalTarget / totalParts;
                            const requiredSeed = Math.ceil(weightPerPart * seedParts);
                            const requiredFlour = Math.ceil(weightPerPart * flourParts);
                            const requiredWater = Math.ceil(weightPerPart * waterParts);

                            return (
                              <div className="p-5 rounded-2xl border border-amber-500/15 bg-amber-500/5 dark:bg-amber-950/5 space-y-4 animate-rise">
                                <div className="flex items-center justify-between flex-wrap gap-2">
                                  <span className="text-xs font-black uppercase tracking-wider text-amber-600 dark:text-amber-400 block">
                                    ⚡ Auto Target Batch Feed ({currentPresetRatio} ratio split)
                                  </span>
                                  <span className="text-xs font-extrabold text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                                    AUTO-RATIO ON
                                  </span>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-slate-700 dark:text-slate-200">
                                  <div className="p-3 bg-white dark:bg-slate-950/60 rounded-xl border border-amber-500/40 flex justify-between items-center shadow-sm">
                                    <span className="text-xs font-bold text-slate-500">🧪 {t('starterSeedRequired', { defaultValue: 'Seed Required' })}:</span>
                                    <strong className="font-mono text-amber-600 dark:text-amber-400 text-xl font-black">{requiredSeed} g</strong>
                                  </div>
                                  <div className="p-3 bg-white dark:bg-slate-950/60 rounded-xl border border-slate-200/50 dark:border-slate-800/60 flex justify-between items-center">
                                    <span className="text-xs font-bold text-slate-500">🥖 {t('addFlourRequired', { defaultValue: 'Add Flour' })}:</span>
                                    <strong className="font-mono text-slate-800 dark:text-slate-100 text-xl font-black">{requiredFlour} g</strong>
                                  </div>
                                  {profile.floursBreakdown && profile.floursBreakdown.length > 0 && (
                                    <div className="sm:col-span-2 pl-3 border-l-2 border-amber-500/30 ml-1 py-1 space-y-1 bg-amber-500/[0.02] p-2 rounded-lg">
                                      {profile.floursBreakdown.map((fb, fbIdx) => {
                                        const fbGrams = Math.ceil(requiredFlour * (fb.percentage / 100));
                                        return (
                                          <div key={fbIdx} className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
                                            <span>↳ {fb.name} ({fb.percentage}%):</span>
                                            <strong className="font-mono font-bold">{fbGrams} g</strong>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}
                                  <div className="p-3 bg-white dark:bg-slate-950/60 rounded-xl border border-slate-200/50 dark:border-slate-800/60 flex justify-between items-center">
                                    <span className="text-xs font-bold text-slate-500">💧 {t('addWaterRequired', { defaultValue: 'Add Water' })}:</span>
                                    <strong className="font-mono text-slate-800 dark:text-slate-100 text-xl font-black">{requiredWater} g</strong>
                                  </div>
                                  <div className="p-3 bg-white dark:bg-slate-950/60 rounded-xl border border-slate-200/50 dark:border-slate-800/60 flex justify-between items-center">
                                    <span className="text-xs font-bold text-slate-500">📈 {t('totalBatchTargetProduced', { defaultValue: 'Total Starter Produced' })}:</span>
                                    <strong className="font-mono text-amber-600 dark:text-amber-400 text-xl font-black">{requiredSeed + requiredFlour + requiredWater} g</strong>
                                  </div>
                                </div>

                                {!isProMode && (
                                  <div className="p-3 bg-amber-500/10 rounded-xl border border-amber-500/20 text-center text-xs text-amber-700 dark:text-amber-300 leading-normal font-semibold">
                                    🥣 Scoop exactly <strong className="text-amber-600 dark:text-amber-400 font-bold">{requiredSeed}g</strong> seed, add <strong className="text-amber-600 dark:text-amber-400 font-bold">{requiredFlour}g</strong> flour and <strong className="text-amber-600 dark:text-amber-400 font-bold">{requiredWater}g</strong> water for <strong className="text-amber-600 dark:text-amber-400 font-bold">{scaledTarget}g</strong> batch + <strong className="text-amber-600 dark:text-amber-400 font-bold">{reserveVal}g</strong> reserve.
                                  </div>
                                )}
                              </div>
                            );
                          })()
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-8 text-slate-400 text-xs bg-slate-50 dark:bg-slate-900/30 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800">{t('noStarterBreakdowns', { defaultValue: 'No active starter feed required for today\'s orders.' })}</div>
            )}
          </div>

          {/* STEP 2: Ingredient Totals & Flour Types Breakdown */}
          <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800/40">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-850">
              <h4 className="text-sm font-black uppercase tracking-wider text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <span className="bg-amber-500 text-white w-5 h-5 rounded-full flex items-center justify-center text-xs font-black">2</span>
                {isProMode ? 'Ingredient Totals' : t('step2IngredientTotals', { defaultValue: 'Step 2: Ingredient Totals & Flour Breakdown' })}
              </h4>
            </div>

            {/* Flour, water, starter, salt boxes */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="p-4 rounded-2xl bg-orange-50/50 dark:bg-orange-950/20 border border-orange-200/40 text-center shadow-sm">
                <span className="text-xs uppercase tracking-wider font-black text-orange-600 dark:text-orange-400 block">{t('flourRequired')}</span>
                <span className="text-xl md:text-2xl font-black font-mono text-slate-900 dark:text-white mt-1 block">{Math.ceil(calculations.summary.totalFlourGrams).toLocaleString()} g</span>
                <span className="text-xs text-slate-400 font-bold block mt-0.5">{(calculations.summary.totalFlourGrams / 1000).toFixed(3)} kg</span>
                {(() => {
                  const flourShortages = getBatchShortages().filter(s => s.name !== 'Salt' && s.name !== 'Sourdough Starter');
                  return flourShortages.length > 0 ? (
                    <span className="text-xs mt-1.5 text-amber-600 dark:text-amber-400 bg-amber-500/10 border border-amber-500/20 py-0.5 px-2 rounded-lg inline-block font-black animate-pulse">
                      ⚠️ {flourShortages.length} {t('short', { defaultValue: 'short' })}
                    </span>
                  ) : null;
                })()}
              </div>

              <div className="p-4 rounded-2xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200/40 text-center shadow-sm">
                <span className="text-xs uppercase tracking-wider font-black text-blue-600 dark:text-blue-400 block">{t('waterRequired')}</span>
                <span className="text-xl md:text-2xl font-black font-mono text-slate-900 dark:text-white mt-1 block">{Math.ceil(calculations.summary.totalWaterGrams).toLocaleString()} g</span>
                <span className="text-xs text-slate-400 font-bold block mt-0.5">{(calculations.summary.totalWaterGrams / 1000).toFixed(3)} L</span>
              </div>

              <div className="p-4 rounded-2xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/40 text-center shadow-sm">
                <span className="text-xs uppercase tracking-wider font-black text-amber-600 dark:text-amber-400 block">{t('starterLeaven')}</span>
                <span className="text-xl md:text-2xl font-black font-mono text-slate-900 dark:text-white mt-1 block">{Math.ceil(calculations.summary.totalStarterGrams).toLocaleString()} g</span>
                <span className="text-xs text-slate-400 font-bold block mt-0.5">{(calculations.summary.totalStarterGrams / 1000).toFixed(3)} kg</span>
                {(() => {
                  const starterShortage = getBatchShortages().find(s => s.name === 'Sourdough Starter');
                  return starterShortage ? (
                    <span className="text-xs mt-1.5 text-amber-600 dark:text-amber-400 bg-amber-500/10 border border-amber-500/20 py-0.5 px-2 rounded-lg inline-block font-black animate-pulse">
                      ⚠️ {t('short', { defaultValue: 'Short' })} {starterShortage.shortKg.toFixed(3)} kg
                    </span>
                  ) : null;
                })()}
              </div>

              <div className="p-4 rounded-2xl bg-slate-100/50 dark:bg-slate-800/20 border border-slate-300/40 text-center shadow-sm">
                <span className="text-xs uppercase tracking-wider font-black text-slate-600 dark:text-slate-300 block">{t('fineSeaSalt')}</span>
                <span className="text-xl md:text-2xl font-black font-mono text-slate-900 dark:text-white mt-1 block">{Math.ceil(calculations.summary.totalSaltGrams).toLocaleString()} g</span>
                <span className="text-xs text-slate-400 font-bold block mt-0.5">{(calculations.summary.totalSaltGrams / 1000).toFixed(3)} kg</span>
                {(() => {
                  const saltShortage = getBatchShortages().find(s => s.name === 'Salt');
                  return saltShortage ? (
                    <span className="text-xs mt-1.5 text-amber-600 dark:text-amber-400 bg-amber-500/10 border border-amber-500/20 py-0.5 px-2 rounded-lg inline-block font-black animate-pulse">
                      ⚠️ {t('short', { defaultValue: 'Short' })} {saltShortage.shortKg.toFixed(3)} kg
                    </span>
                  ) : null;
                })()}
              </div>
            </div>

            {/* Flour Types Breakdown card */}
            {calculations.summary.floursBreakdown && calculations.summary.floursBreakdown.length > 0 && (
              <div className="glass-panel p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white/40 dark:bg-slate-900/40 space-y-4 animate-rise">
                <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-2">
                  <span className="text-xs uppercase font-extrabold tracking-widest text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    🌾 {t('flourTypesBreakdown', { defaultValue: 'Flour Types Breakdown' })}
                  </span>
                  <span className="text-xs font-bold text-slate-400">
                    {t('totalFlour', { defaultValue: 'Total Flour' })}: <strong className="font-mono text-slate-800 dark:text-slate-100 text-sm font-black">{Math.ceil(calculations.summary.totalFlourGrams).toLocaleString()} g</strong>
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {calculations.summary.floursBreakdown.map((fb, idx) => {
                    const shortItem = getBatchShortages().find(s => s.name === fb.name);
                    return (
                      <div 
                        key={idx} 
                        className={`flex flex-col justify-between text-xs p-3.5 rounded-xl bg-white/80 dark:bg-slate-950/60 border shadow-sm transition-all duration-200 hover:scale-[1.01] ${
                          shortItem 
                            ? 'border-amber-400/40 dark:border-amber-500/25 bg-amber-500/[0.02]' 
                            : 'border-slate-200/50 dark:border-slate-800/50'
                        }`}
                      >
                        <div className="flex justify-between items-center w-full">
                          <span className="font-bold text-slate-800 dark:text-slate-200 text-sm">{fb.name}</span>
                          <span className="font-black text-amber-600 dark:text-amber-400 font-mono text-base">
                            {Math.ceil(fb.grams).toLocaleString()} g
                          </span>
                        </div>
                        {shortItem && (
                          <div className="text-xs text-amber-600 dark:text-amber-400 font-black mt-2 pt-1.5 border-t border-amber-500/10 flex items-center gap-1">
                            <span>⚠️ Short: {Math.ceil(shortItem.shortKg * 1000).toLocaleString()} g</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Extras & Fillings breakdown */}
            {calculations.summary.extras && calculations.summary.extras.length > 0 && (
              <div className="glass-panel p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white/40 dark:bg-slate-900/40 space-y-4 animate-rise">
                <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-2">
                  <span className="text-xs uppercase font-extrabold tracking-widest text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    🧪 {t('richEnrichment', { defaultValue: 'Extras & Enrichments' })}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {calculations.summary.extras.map((extra, idx) => {
                    const shortExtra = getBatchShortages().find(s => s.name === extra.name);
                    return (
                      <div 
                        key={idx} 
                        className={`flex flex-col justify-between text-xs p-3.5 rounded-xl bg-white/80 dark:bg-slate-950/60 border shadow-sm transition-all duration-200 hover:scale-[1.01] ${
                          shortExtra 
                            ? 'border-amber-400/40 dark:border-amber-500/25 bg-amber-500/[0.02]' 
                            : 'border-slate-200/50 dark:border-slate-800/50'
                        }`}
                      >
                        <div className="flex justify-between items-center w-full">
                          <span className="font-bold text-slate-800 dark:text-slate-200 text-sm">{extra.name}</span>
                          <span className="font-black text-amber-600 dark:text-amber-400 font-mono text-base">
                            {Math.ceil(extra.grams).toLocaleString()} g
                          </span>
                        </div>
                        {shortExtra && (
                          <div className="text-xs text-amber-600 dark:text-amber-400 font-black mt-2 pt-1.5 border-t border-amber-500/10 flex items-center gap-1">
                            <span>⚠️ Short: {Math.ceil(shortExtra.shortKg * 1000).toLocaleString()} g</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Clipboard button for shortages */}
            {getBatchShortages().length > 0 && (
              <div className="pt-2 animate-rise">
                <button
                  type="button"
                  onClick={handleCopyShoppingList}
                  className={`w-full py-2.5 rounded-2xl text-[11px] font-black flex items-center justify-center gap-2 transition duration-200 shadow-md ${
                    copiedShoppingList 
                      ? 'bg-emerald-600 text-white shadow-emerald-500/10 scale-[0.99]' 
                      : 'bg-amber-500 hover:bg-amber-600 text-white shadow-amber-500/10 hover:scale-[1.01]'
                  }`}
                >
                  <span>{copiedShoppingList ? '✅' : '📋'}</span>
                  <span>{copiedShoppingList ? t('shoppingListCopied', { defaultValue: 'Copied to Clipboard!' }) : t('copyShoppingList', { defaultValue: 'Copy Shopping List for WhatsApp' })}</span>
                </button>
              </div>
            )}

            {/* Cumulative Dough Weight */}
            <div className="flex items-center justify-between text-xs p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white/40 dark:bg-slate-900/20 shadow-sm animate-rise">
              <span className="font-bold text-slate-500">{t('estCumulativeDough', { defaultValue: 'Estimated Cumulative Dough Weight' })}</span>
              <span className="font-black text-bakery-600 dark:text-bakery-400 text-sm">{Math.ceil(calculations.summary.totalDoughWeightGrams).toLocaleString()} g ({(calculations.summary.totalDoughWeightGrams / 1000).toFixed(3)} kg)</span>
            </div>
          </div>

          {/* STEP 3: Smart Single-Bowl Bulk Mixing */}
          <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800/40">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-850">
              <h4 className="text-sm font-black uppercase tracking-wider text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <span className="bg-amber-500 text-white w-5 h-5 rounded-full flex items-center justify-center text-xs font-black">3</span>
                {isProMode ? 'Smart Bulk Mixing & Portion Guides' : t('step3BulkMixing', { defaultValue: 'Step 3: Smart Single-Bowl Bulk Mixing & Portion Guides' })}
              </h4>
            </div>

            {/* Premium Sourdough Proofing Temperature & Timer Calibrator Widget */}
            <div className={`rounded-2xl border border-slate-200 dark:border-slate-800/60 bg-slate-100/50 dark:bg-slate-950/20 animate-rise ${isProMode ? 'p-3' : 'p-4 space-y-3'}`}>
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={enableTempCalibrator}
                    onChange={(e) => setEnableTempCalibrator(e.target.checked)}
                    className="w-4 h-4 rounded text-amber-500 border-slate-300 focus:ring-amber-500/20"
                  />
                  <div className="flex items-center gap-1.5">
                    <Sliders size={15} className="text-amber-500" />
                    <span className="text-xs font-black text-slate-700 dark:text-slate-200 uppercase tracking-tight">
                      {t('tempCalibratorTitle', { defaultValue: 'Ambient Temperature Calibrator' })}
                    </span>
                  </div>
                </label>
                {enableTempCalibrator && (
                  <span className={`text-xs font-black uppercase tracking-wider border py-0.5 px-2 rounded-md transition duration-150 ${roomStatusColor}`}>
                    {roomStatus}
                  </span>
                )}
              </div>

              {enableTempCalibrator && (
                <div className="space-y-2 mt-2 animate-rise">
                  {!isProMode && (
                    <p className="text-xs text-slate-400">
                      {t('tempCalibratorDesc', { defaultValue: 'Adjusts sourdough fermentation estimates using biology-based thermodynamics. Baseline room temp: 21.0°C.' })}
                    </p>
                  )}
                  <div className="flex items-center gap-4">
                    <input
                      type="range"
                      min="16.0"
                      max="30.0"
                      step="0.5"
                      value={ambientTemp}
                      onChange={(e) => setAmbientTemp(parseFloat(e.target.value))}
                      className="flex-1 accent-amber-500 bg-slate-200 dark:bg-slate-800 h-2 rounded-lg cursor-pointer"
                    />
                    <div className="p-1.5 px-3 rounded-xl bg-amber-500/10 border border-amber-500/20 font-mono font-black text-amber-600 dark:text-amber-400 text-base tracking-tight shrink-0">
                      {ambientTemp.toFixed(1)}°C
                    </div>
                  </div>
                </div>
              )}
            </div>

            {calculations && calculations.productBreakdown && calculations.productBreakdown.length > 0 ? (
              <div className="grid grid-cols-1 gap-6 animate-rise">
                {(() => {
                  const groups = {};
                  calculations.productBreakdown.forEach((pb) => {
                    const singleFlour = pb.flour / pb.quantity;
                    if (!singleFlour || singleFlour === 0) return;
                    
                    const singleWater = pb.water / pb.quantity;
                    const singleStarter = pb.starter / pb.quantity;
                    const singleSalt = pb.salt / pb.quantity;
                    
                    // Compute percentages relative to main recipe flour
                    const hydrationPct = Math.round((singleWater / singleFlour) * 100);
                    const starterPct = Math.round((singleStarter / singleFlour) * 100);
                    const saltPct = Math.round((singleSalt / singleFlour) * 100 * 10) / 10;
                    
                    const floursPct = Object.entries(pb.floursBreakdown || {}).map(([fName, fGrams]) => {
                      const pct = Math.round((fGrams / pb.flour) * 100);
                      return { name: fName, pct };
                    }).filter(item => item.pct > 0);
                    floursPct.sort((a, b) => a.name.localeCompare(b.name));
                    const sortedFloursStr = floursPct.map(item => `${item.name}:${item.pct}%`).join(',');
                    
                    const extrasPct = Object.entries(pb.extraIngredients || {}).map(([extName, extGrams]) => {
                      const pct = Math.round((extGrams / pb.flour) * 100);
                      return { name: extName, pct };
                    }).filter(item => item.pct > 0);
                    extrasPct.sort((a, b) => a.name.localeCompare(b.name));
                    const sortedExtrasStr = extrasPct.map(item => `${item.name}:${item.pct}%`).join(',');
                    
                    const signature = `H${hydrationPct}:S${starterPct}:Sa${saltPct}:F[${sortedFloursStr}]:E[${sortedExtrasStr}]`;
                    
                    if (!groups[signature]) {
                      groups[signature] = {
                        signature,
                        hydrationPct,
                        starterPct,
                        saltPct,
                        flour: 0,
                        water: 0,
                        starter: 0,
                        salt: 0,
                        floursBreakdown: {},
                        extraIngredients: {},
                        productNames: [],
                        variants: [],
                        floursPctList: floursPct,
                        extrasPctList: extrasPct
                      };
                    }
                    
                    const g = groups[signature];
                    g.flour += pb.flour;
                    g.water += pb.water;
                    g.starter += pb.starter;
                    g.salt += pb.salt;
                    
                    if (!g.productNames.includes(pb.productName)) {
                      g.productNames.push(pb.productName);
                    }
                    
                    if (pb.floursBreakdown) {
                      Object.entries(pb.floursBreakdown).forEach(([fName, fGrams]) => {
                        g.floursBreakdown[fName] = (g.floursBreakdown[fName] || 0) + fGrams;
                      });
                    }
                    
                    if (pb.extraIngredients) {
                      Object.entries(pb.extraIngredients).forEach(([extName, extGrams]) => {
                        g.extraIngredients[extName] = (g.extraIngredients[extName] || 0) + extGrams;
                      });
                    }
                    
                    const singleExtras = Object.values(pb.extraIngredients || {}).reduce((acc, curr) => acc + curr, 0) / pb.quantity;
                    const singleDoughWeight = singleFlour + singleWater + singleStarter + singleSalt + singleExtras;
                    
                    g.variants.push({
                      productName: pb.productName,
                      size: pb.variantSize,
                      quantity: pb.quantity,
                      singleFlour,
                      singleDoughWeight
                    });
                  });

                  return Object.values(groups);
                })().map((group, idx) => {
                  const totalExtrasWeight = Object.values(group.extraIngredients).reduce((a, b) => a + Number(b || 0), 0);
                  const totalBatchWeight = group.flour + group.water + group.starter + group.salt + totalExtrasWeight;

                  return (
                    <div key={idx} className="p-5 md:p-6 rounded-3xl bg-white dark:bg-slate-900/60 border-2 border-slate-200/80 dark:border-slate-800 shadow-md space-y-5">
                      {/* Header: Batch Title & Big Batch Weight */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
                        <div>
                          <h3 className="text-lg md:text-xl font-black text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
                            <span>🥣</span>
                            <span>{group.productNames.join(" & ")}</span>
                          </h3>
                          {!isProMode && (
                            <span className="text-xs font-mono font-bold text-slate-400 mt-1 block">
                              Hydration: {group.hydrationPct}% | Starter: {group.starterPct}% | Salt: {group.saltPct}%
                            </span>
                          )}
                        </div>
                        <div className="bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 px-4 py-2 rounded-2xl flex items-center gap-2 shrink-0">
                          <span className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">Total Bowl:</span>
                          <strong className="text-xl md:text-2xl font-black font-mono">{Math.ceil(totalBatchWeight).toLocaleString()} g</strong>
                        </div>
                      </div>

                      {/* Giant Recipe Weight Scale Grid */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {/* Flour */}
                        <div className="p-4 rounded-2xl bg-orange-50/70 dark:bg-orange-950/30 border border-orange-200/60 dark:border-orange-800/40 text-center shadow-sm">
                          <span className="text-xs font-black uppercase text-orange-600 dark:text-orange-400 block tracking-wider">{t('totalFlour')}</span>
                          <span className="text-2xl md:text-3xl font-black font-mono text-slate-900 dark:text-white mt-1 block">
                            {Math.ceil(group.flour).toLocaleString()} g
                          </span>
                        </div>

                        {/* Water */}
                        <div className="p-4 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/60 dark:border-blue-800/40 text-center shadow-sm">
                          <span className="text-xs font-black uppercase text-blue-600 dark:text-blue-400 block tracking-wider">{t('totalWater')}</span>
                          <span className="text-2xl md:text-3xl font-black font-mono text-slate-900 dark:text-white mt-1 block">
                            {Math.ceil(group.water).toLocaleString()} g
                          </span>
                        </div>

                        {/* Starter */}
                        <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/60 dark:border-amber-800/40 text-center shadow-sm">
                          <span className="text-xs font-black uppercase text-amber-600 dark:text-amber-400 block tracking-wider">{t('totalStarter')}</span>
                          <span className="text-2xl md:text-3xl font-black font-mono text-slate-900 dark:text-white mt-1 block">
                            {Math.ceil(group.starter).toLocaleString()} g
                          </span>
                        </div>

                        {/* Salt */}
                        <div className="p-4 rounded-2xl bg-slate-100/80 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/50 text-center shadow-sm">
                          <span className="text-xs font-black uppercase text-slate-600 dark:text-slate-300 block tracking-wider">{t('totalSalt')}</span>
                          <span className="text-2xl md:text-3xl font-black font-mono text-slate-900 dark:text-white mt-1 block">
                            {Math.ceil(group.salt).toLocaleString()} g
                          </span>
                        </div>
                      </div>

                      {/* Flour Types Breakdown inside Batch */}
                      {Object.keys(group.floursBreakdown).length > 0 && (
                        <div className="p-4 bg-amber-500/5 dark:bg-amber-950/20 rounded-2xl border border-amber-500/20 space-y-2">
                          <span className="text-xs font-black uppercase tracking-wider text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                            🌾 {t('flourTypesBreakdown')}
                          </span>
                          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                            {Object.entries(group.floursBreakdown).map(([fName, fGrams]) => (
                              <div key={fName} className="p-3 bg-white dark:bg-slate-950 rounded-xl border border-amber-500/20 flex justify-between items-center shadow-sm">
                                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{fName}</span>
                                <strong className="font-mono text-base font-black text-amber-600 dark:text-amber-400">{Math.ceil(fGrams).toLocaleString()} g</strong>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Extras / Enrichments inside Batch */}
                      {Object.keys(group.extraIngredients).length > 0 && (
                        <div className="p-4 bg-purple-500/5 dark:bg-purple-950/20 rounded-2xl border border-purple-500/20 space-y-2">
                          <span className="text-xs font-black uppercase tracking-wider text-purple-600 dark:text-purple-400 flex items-center gap-1.5">
                            🧪 {t('enrichmentsFillingsExtras')}
                          </span>
                          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                            {Object.entries(group.extraIngredients).map(([extName, extGrams]) => (
                              <div key={extName} className="p-3 bg-white dark:bg-slate-950 rounded-xl border border-purple-500/20 flex justify-between items-center shadow-sm">
                                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{extName}</span>
                                <strong className="font-mono text-base font-black text-purple-600 dark:text-purple-400">{Math.ceil(extGrams).toLocaleString()} g</strong>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Proofing Timer Estimates */}
                      {enableTempCalibrator && (
                        <div className="p-3.5 rounded-2xl bg-amber-500/10 dark:bg-amber-500/10 border border-amber-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                          <span className="font-black text-amber-700 dark:text-amber-400 uppercase tracking-wider flex items-center gap-1.5 text-xs">
                            🌡️ Ambient Proof Estimates ({ambientTemp.toFixed(1)}°C)
                          </span>
                          <div className="flex items-center gap-4 text-slate-800 dark:text-slate-100 font-bold font-mono">
                            <span>Bulk Rise: <strong className="text-amber-600 dark:text-amber-400 font-black text-sm">{formatDuration(adjustedBulkTime)}</strong></span>
                            <span>Final Proof: <strong className="text-amber-600 dark:text-amber-400 font-black text-sm">{formatDuration(adjustedFinalTime)}</strong></span>
                          </div>
                        </div>
                      )}

                      {/* Dough Portioning & Scaling Checklist */}
                      <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-3">
                        <span className="text-xs uppercase font-black tracking-wider text-slate-400 block">
                          ⚖️ {t('scalingInstructions')}
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {group.variants.map((v, vIdx) => (
                            <div key={vIdx} className="p-3.5 bg-slate-50 dark:bg-slate-950/50 rounded-2xl border border-slate-200 dark:border-slate-800 flex justify-between items-center shadow-sm">
                              <div>
                                <span className="font-extrabold text-slate-900 dark:text-slate-100 text-sm block">
                                  {v.productName} ({v.size})
                                </span>
                                <span className="text-xs font-bold text-slate-400">
                                  Quantity: <strong className="text-slate-700 dark:text-slate-200 font-mono font-black">{v.quantity} units</strong>
                                </span>
                              </div>
                              <div className="bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-xl text-right">
                                <span className="text-[10px] font-black uppercase text-emerald-600 dark:text-emerald-400 block">Portion Each</span>
                                <strong className="font-mono text-emerald-600 dark:text-emerald-400 text-base md:text-lg font-black block">
                                  {Math.ceil(v.singleDoughWeight).toLocaleString()} g
                                </strong>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-12 text-slate-400 text-xs">
                {t('noBulkMixing')}
              </div>
            )}
          </div>
            </>
          )}

          {/* STEP 4: Unified Batch Orders & Progress Management */}
          {selectedCalculationBatchId && selectedCalculationBatchId !== 'all' && (
            <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800/40">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-850">
                <h4 className="text-sm font-black uppercase tracking-wider text-slate-800 dark:text-slate-100 flex items-center gap-2">
                  <span className="bg-bakery-500 text-white w-5 h-5 rounded-full flex items-center justify-center text-[10px]">4</span>
                  Step 4: Unified Batch Orders & Progress Management
                </h4>
                {(() => {
                  const b = batches.find(x => x.id === selectedCalculationBatchId);
                  return b ? (
                    <div className="flex items-center gap-2">
                      {['BAKED', 'COMPLETED'].includes(b.status) && (
                        <span className="text-[9px] font-black uppercase bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded border border-emerald-500/20">
                          📦 {t('inventoryDeductedBadge', { defaultValue: 'Inventory Deducted' })}
                        </span>
                      )}
                      <span className="text-[10px] font-extrabold uppercase bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-2 py-0.5 rounded-lg border border-slate-200/50 dark:border-slate-700/50">
                        Batch Status: <strong className="font-mono text-bakery-600 dark:text-bakery-400">{b.status}</strong>
                      </span>
                    </div>
                  ) : null;
                })()}
              </div>

              {(() => {
                const b = batches.find(x => x.id === selectedCalculationBatchId);
                if (!b) return null;

                const batchOrders = orders.filter(o => o.batchId === selectedCalculationBatchId);

                  return (
                    <div className="space-y-4 animate-rise">
                      {/* Batch Orders Limit Toggle Control */}
                      <div className={`p-4 rounded-2xl border shadow-sm space-y-3 transition-all duration-300 ${
                        b.ordersClosed 
                          ? 'border-rose-500/20 bg-rose-500/[0.02] dark:bg-rose-950/[0.05]' 
                          : 'border-emerald-500/20 bg-emerald-500/[0.02] dark:bg-emerald-950/[0.05]'
                      }`}>
                        <div className="flex justify-between items-center">
                          <span className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                            🛒 {t('batchOrdersLimitControl', { defaultValue: 'Batch Ordering Status' })}
                          </span>
                          <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded border transition-all duration-300 ${
                            b.ordersClosed 
                              ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20' 
                              : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                          }`}>
                            {b.ordersClosed 
                              ? `🔒 ${t('ordersClosedFullyBooked', { defaultValue: 'Orders Closed / Fully Booked' })}` 
                              : `🔓 ${t('ordersOpenAccepting', { defaultValue: 'Accepting Customer Orders' })}`
                            }
                          </span>
                        </div>
                        <button
                          onClick={() => handleToggleOrdersLimit(b.id)}
                          className={`w-full py-2.5 px-4 rounded-xl font-black text-xs tracking-wider uppercase transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2 shadow-md ${
                            b.ordersClosed 
                              ? 'bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white shadow-emerald-500/20' 
                              : 'bg-gradient-to-r from-rose-500 to-pink-600 hover:from-rose-600 hover:to-pink-700 text-white shadow-rose-500/20'
                          }`}
                        >
                          {b.ordersClosed 
                            ? `🔓 ${t('allowCustomerOrders', { defaultValue: 'Allow Customer Orders' })}` 
                            : `🔒 ${t('stopBatchOrders', { defaultValue: 'Stop Batch Orders (Close)' })}`
                          }
                        </button>
                        {!isProMode && (
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 text-center font-medium italic mt-2">
                            ℹ️ {b.ordersClosed 
                              ? t('ordersClosedHelpText', { defaultValue: 'Customers see this date as "Fully Booked". Selecting it is disabled, and submissions are blocked.' })
                              : t('ordersOpenHelpText', { defaultValue: 'Customers can place new orders for this pickup date in the client dashboard.' })
                            }
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

          {/* Automated Grocery Shopping List Sheet */}
          {(() => {
            const shortages = getBatchShortages();
            if (shortages.length === 0) return null;
            return (
              <div className="glass-panel rounded-3xl p-5 border border-amber-500/20 bg-amber-500/[0.03] dark:bg-amber-950/10 space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">🛒</span>
                    <div>
                      <h4 className="text-xs font-black uppercase tracking-wider text-amber-600 dark:text-amber-400">
                        {t('groceryListTitle', { defaultValue: 'Automated Grocery Shopping List' })}
                      </h4>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        {t('groceryListDesc', { defaultValue: 'The following ingredients are short for this batch. Pick them up before baking!' })}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Shortage checklist items */}
                <div className="space-y-2 bg-white/50 dark:bg-slate-950/20 p-3 rounded-2xl border border-amber-500/10">
                  {shortages.map((s, idx) => (
                    <div key={idx} className="flex items-center gap-2.5 text-xs py-1">
                      <input 
                        type="checkbox" 
                        id={`shortage-${idx}`}
                        className="w-3.5 h-3.5 rounded text-amber-500 border-slate-300 focus:ring-amber-500/20"
                      />
                      <label htmlFor={`shortage-${idx}`} className="font-semibold text-slate-700 dark:text-slate-200 flex items-center justify-between w-full cursor-pointer select-none">
                        <span>{s.name}</span>
                        <strong className="font-mono text-amber-600 dark:text-amber-400 font-extrabold">{s.shortKg >= 1.0 ? `${(Math.ceil(s.shortKg * 1000) / 1000).toFixed(3)} kg` : `${Math.ceil(s.shortKg * 1000)} g`}</strong>
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}
        </div>

        {/* Right 1 Column: Bakes breakdown list */}
        <div className="lg:col-span-1 glass-panel rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-lg">
          <h3 className="text-md font-bold text-slate-800 dark:text-slate-100 mb-4 flex items-center gap-2">
            <ChefHat size={18} className="text-bakery-500" />
            {t('bakeListBreakdown')}
          </h3>

          {calculations && calculations.productBreakdown.length > 0 ? (
            <div className="space-y-4 max-h-[600px] overflow-y-auto pr-1">
              {calculations.productBreakdown.map((pb, idx) => (
                <div key={idx} className="flex justify-between items-center text-xs p-3 rounded-xl bg-white/40 dark:bg-slate-900/30 border border-slate-100 dark:border-slate-800/40 animate-rise">
                  <div>
                    <span className="font-bold block text-slate-800 dark:text-slate-100 truncate w-36">{pb.productName}</span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5">{pb.variantSize}</span>
                    {pb.floursBreakdown && Object.keys(pb.floursBreakdown).length > 0 && (
                      <div className="text-[9px] text-amber-600 dark:text-amber-400 mt-1 space-y-0.5 font-medium">
                        {Object.entries(pb.floursBreakdown).map(([fName, fGrams]) => (
                          <div key={fName}>🌾 {fName}: {Math.ceil(fGrams).toLocaleString()} g</div>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="text-right">
                    <span className="bg-bakery-500 text-white text-[10px] font-extrabold px-2 py-0.5 rounded-full block">Qty: {pb.quantity}</span>
                    <span className="text-[9px] text-slate-400 mt-1 block">{Math.ceil(pb.flour + pb.water + pb.starter + pb.salt + Object.values(pb.extraIngredients).reduce((a, b) => a + Number(b || 0), 0)).toLocaleString()} g</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-slate-400 text-xs">{t('noBakingBreakdowns')}</div>
          )}
        </div>
      </div>

      {/* Customer Item Breakdown & Packing Checklist for Selected Batch */}
      {(() => {
        const selectedBatch = selectedCalculationBatchId !== 'all'
          ? batches?.find(b => b.id === selectedCalculationBatchId)
          : (batches?.find(b => b.status === 'in_progress' || b.status === 'planned') || batches?.[0]);

        const displayOrders = selectedBatch
          ? (orders || []).filter(o => o.batchId === selectedBatch.id)
          : (orders || []).filter(o => !o.batchId && (o.status === 'CONFIRMED' || o.status === 'IN_PRODUCTION' || o.status === 'READY_FOR_PICKUP'));

        return (
          <div className="glass-panel rounded-3xl p-6 border border-slate-200 dark:border-slate-800/80 shadow-lg space-y-4 no-print mt-8 animate-rise">
            <div className="flex items-center justify-between flex-wrap gap-3 pb-3 border-b border-slate-200/60 dark:border-slate-800/60">
              <div className="flex items-center gap-3">
                <span className="text-2xl">👥</span>
                <div>
                  <h3 className="text-sm md:text-base font-black uppercase tracking-wider text-slate-800 dark:text-slate-100 flex items-center gap-2">
                    <span>
                      {selectedBatch
                        ? `Clients for Batch #${selectedBatch.id.slice(0, 6).toUpperCase()} (${new Date(selectedBatch.date).toLocaleDateString()})`
                        : 'Active Queue Clients'
                      }
                    </span>
                    <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-bakery-500/10 text-bakery-600 dark:text-bakery-400 font-mono">
                      {displayOrders.length} {t('clientsLabel', { defaultValue: 'clients' })}
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-medium">
                    {t('customerItemsBreakdownDesc', { defaultValue: 'List of clients for this batch and the items each user has.' })}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => clearChecklistForBatch(`${selectedCalculationBatchId}-order`)}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 transition flex items-center gap-1.5 cursor-pointer"
                >
                  🧹 {t('clearPackingChecklist', { defaultValue: 'Clear Checklist' })}
                </button>
              </div>
            </div>

            {/* Orders Table */}
            <div className="overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-slate-800/80">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100/80 dark:bg-slate-900/90 text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider text-[10px] border-b border-slate-200 dark:border-slate-800">
                    <th className="p-3.5">{t('orderInfo', { defaultValue: 'Order & Slot' })}</th>
                    <th className="p-3.5">{t('customer', { defaultValue: 'Customer Details' })}</th>
                    <th className="p-3.5">{t('items', { defaultValue: 'Ordered Items ("Which Person Has Which Item")' })}</th>
                    <th className="p-3.5 text-right">{t('actions', { defaultValue: 'Actions' })}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 bg-white/40 dark:bg-slate-950/20">
                  {displayOrders.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="p-8 text-center text-slate-400 text-xs font-semibold">
                        {t('noOrdersInBatch', { defaultValue: 'No orders linked to this batch selection.' })}
                      </td>
                    </tr>
                  ) : (
                    displayOrders.map((o) => (
                      <tr key={o.id} className="hover:bg-slate-100/50 dark:hover:bg-slate-900/40 transition">
                        {/* Order & Slot */}
                        <td className="p-3.5 font-mono align-top">
                          <span className="font-extrabold text-slate-900 dark:text-slate-100 text-xs block">#{o.id.slice(0, 8).toUpperCase()}</span>
                          <span className="text-[10px] text-slate-500 block mt-0.5">{new Date(o.createdAt).toLocaleDateString()}</span>
                          {o.pickupSlot && (
                            <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 block mt-1.5 bg-amber-500/10 px-2 py-0.5 rounded-md w-fit">
                              🕒 {formatSlotLabel(o.pickupSlot)}
                            </span>
                          )}
                        </td>

                        {/* Customer Info */}
                        <td className="p-3.5 align-top">
                          <span className="font-extrabold text-slate-900 dark:text-slate-100 text-xs block">{o.user?.name || 'Guest'}</span>
                          <span className="text-[10px] text-slate-500 block mt-0.5 font-mono">{o.user?.email}</span>
                          {o.user?.phone && (
                            <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 block mt-0.5 font-bold">📱 {o.user.phone}</span>
                          )}
                        </td>

                        {/* Items breakdown per person */}
                        <td className="p-3.5 align-top">
                          <div className="space-y-1.5">
                            {o.items?.map((item) => {
                              const checkKey = `${selectedCalculationBatchId}-order-${o.id}-${item.id}`;
                              const isChecked = !!kitchenChecklist[checkKey];
                              return (
                                <div
                                  key={item.id}
                                  onClick={() => toggleChecklist(checkKey)}
                                  className={`flex items-center gap-2 py-1.5 px-2.5 rounded-xl cursor-pointer select-none transition ${
                                    isChecked
                                      ? 'bg-emerald-500/10 text-slate-400 dark:text-slate-500 line-through opacity-70 border border-emerald-500/20'
                                      : 'bg-slate-50 dark:bg-slate-900/60 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200/50 dark:border-slate-800/50'
                                  }`}
                                >
                                  <div className={`w-4 h-4 rounded-md border flex items-center justify-center text-[10px] transition flex-shrink-0 ${
                                    isChecked ? 'bg-emerald-500 border-emerald-500 text-white font-black' : 'border-slate-300 dark:border-slate-700 text-transparent'
                                  }`}>
                                    ✓
                                  </div>
                                  <span className="text-xs font-bold">
                                    {item.productVariant?.product?.name || 'Product'} ({item.productVariant?.size || 'Standard'}) x <strong className="text-bakery-600 dark:text-bakery-400 font-black text-sm">{item.quantity}</strong>
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </td>

                        {/* Actions */}
                        <td className="p-3.5 align-top text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => {
                                setRescheduleOrder(o);
                                setRescheduleDate(o.pickupSlot);
                                setShowRescheduleModal(true);
                              }}
                              className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-400 hover:text-bakery-500 transition"
                              title={t('reschedule', { defaultValue: 'Reschedule Order' })}
                            >
                              <Settings size={14} />
                            </button>
                            <button
                              onClick={() => handleUnbatchOrder(o.id)}
                              className="px-2 py-1 text-[10px] font-bold text-red-600 hover:text-red-700 dark:text-red-400 bg-red-500/10 hover:bg-red-500/20 rounded-lg transition"
                              title={t('unbatchOrder', { defaultValue: 'Unbatch Order' })}
                            >
                              Unbatch
                            </button>
                            <button
                              onClick={() => handleDeleteOrder(o.id)}
                              className="px-2 py-1 text-[10px] font-bold text-rose-600 hover:text-rose-700 dark:text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 rounded-lg transition"
                              title={t('cancelOrder', { defaultValue: 'Cancel Order' })}
                            >
                              Cancel
                            </button>
                            <button
                              onClick={() => setWhatsappOrder(o)}
                              className="p-1.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg transition flex items-center justify-center shadow-sm shadow-emerald-500/20"
                              title="WhatsApp Notify"
                            >
                              <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                                <path d="M17.472 14.382c-.022-.08-.124-.184-.245-.244-.12-.06-1.08-.534-1.246-.593-.166-.06-.286-.09-.406.09-.12.18-.46.593-.564.712-.1.12-.2.13-.36.07-.16-.06-.68-.25-1.29-.8-1.15-1.02-1.92-2.28-2.15-2.67-.22-.39-.02-.6.18-.79.18-.18.4-.41.56-.62.16-.2.22-.34.33-.56.11-.22.06-.41-.03-.56-.08-.15-.71-1.72-1.03-2.48-.3-.72-.6-1.11-.8-1.11H8.08c-.24 0-.45.09-.62.27-.18.18-.68.66-.68 1.62s.48 1.88.55 2c.07.08 1.52 2.33 3.69 3.3.52.23.93.37 1.25.48.52.16 1 .14 1.37.08.41-.06 1.24-.5 1.42-1 .18-.5.18-.93.13-1-.05-.07-.18-.11-.36-.17zm2.14-11.75C17.15 1.01 14.21 0 11.18 0 5.03 0 .03 5.03.03 11.18c0 1.97.51 3.9 1.5 5.6L0 24l7.4-1.94c1.64.9 3.47 1.37 5.34 1.37 6.15 0 11.15-5.03 11.15-11.18 0-2.98-1.16-5.79-3.28-7.82zM12.4 21.64c-1.68 0-3.32-.45-4.75-1.3 l-.34-.2-4.4 1.15 1.18-4.28-.22-.35c-.93-1.48-1.42-3.2-1.42-4.98 0-5.1 4.14-9.24 9.25-9.24 2.48 0 4.8.97 6.55 2.73 1.76 1.76 2.73 4.1 2.73 6.55-.02 5.1-4.16 9.23-9.27 9.23z" />
                              </svg>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );
      })()}
      </>
    )}
    </div>
  );
}
