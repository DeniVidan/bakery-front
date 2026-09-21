import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../../context/AuthContext';
import { 
  Search, 
  Plus, 
  RotateCw, 
  Settings, 
  Check, 
  ChevronDown, 
  ChevronUp, 
  Grid, 
  List, 
  LayoutGrid,
  Calendar, 
  User, 
  Smartphone, 
  Mail, 
  Trash2, 
  X, 
  ExternalLink, 
  CheckCircle2, 
  Clock, 
  CheckSquare, 
  Square,
  AlertCircle,
  Edit3,
  Tag
} from 'lucide-react';

export default function OrdersTab({
  t,
  orders = [],
  batches = [],
  updatingOrderIds = [],
  selectedOrdersForBatch = [],
  setSelectedOrdersForBatch,
  batchActionType,
  setBatchActionType,
  bakeDate,
  setBakeDate,
  selectedExistingBatchId,
  setSelectedExistingBatchId,
  toggleOrderSelection,
  generateBatch,
  formatSlotLabel,
  setRescheduleOrder,
  setRescheduleDate,
  setShowRescheduleModal,
  handleUnbatchOrder,
  handleDeleteOrder,
  setWhatsappOrder,
  handleOrderStatus,
  showInternalOrderModal,
  setShowInternalOrderModal,
  starters = [],
  handleUpdateOrderItems,
  loadData
}) {
  const { authFetch } = useAuth();

  // Local States
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  
  // Edit Order States
  const [editingOrder, setEditingOrder] = useState(null);
  const [editItemsList, setEditItemsList] = useState([]);
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [editError, setEditError] = useState('');

  // Helper to calculate total order price
  const getOrderTotal = (order) => {
    return (order.items || []).reduce((acc, item) => {
      const price = (item.priceOverride !== null && item.priceOverride !== undefined) ? item.priceOverride : (item.productVariant?.price || 0);
      const qty = item.quantity || 0;
      const coupon = item.couponApplied || 0;
      return acc + price * Math.max(0, qty - coupon);
    }, 0);
  };
  const [viewMode, setViewMode] = useState(() => {
    return localStorage.getItem('bakery_orders_view_mode') || 'list';
  });
  const [expandedOrderIds, setExpandedOrderIds] = useState([]);
  const [activeStatusDropdownId, setActiveStatusDropdownId] = useState(null);
  
  // Track checked-off items locally per order card to help bakers operate
  const [cardCheckedItems, setCardCheckedItems] = useState(() => {
    try {
      const saved = localStorage.getItem('bakery_orders_checked_items');
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      return {};
    }
  });

  // Save checked items local state
  useEffect(() => {
    localStorage.setItem('bakery_orders_checked_items', JSON.stringify(cardCheckedItems));
  }, [cardCheckedItems]);

  // Handle view mode persistence
  const toggleViewMode = (mode) => {
    setViewMode(mode);
    localStorage.setItem('bakery_orders_view_mode', mode);
  };

  // Toggle order expanded in List View
  const toggleRowExpansion = (orderId) => {
    setExpandedOrderIds(prev => 
      prev.includes(orderId) 
        ? prev.filter(id => id !== orderId) 
        : [...prev, orderId]
    );
  };

  // Toggle individual item checklist on a card
  const toggleCardItemCheck = (orderId, itemId) => {
    setCardCheckedItems(prev => {
      const orderChecks = prev[orderId] || [];
      const updatedChecks = orderChecks.includes(itemId)
        ? orderChecks.filter(id => id !== itemId)
        : [...orderChecks, itemId];
      return {
        ...prev,
        [orderId]: updatedChecks
      };
    });
  };

  // Local state for instant optimistic payment status updates
  const [localPaidOverrides, setLocalPaidOverrides] = useState({});

  useEffect(() => {
    setLocalPaidOverrides({});
  }, [orders]);

  const getOrderIsPaid = (order) => {
    if (order && localPaidOverrides[order.id] !== undefined) {
      return localPaidOverrides[order.id];
    }
    return order ? order.isPaid : false;
  };

  // Local payment helper functions
  const handleToggleOrderPayment = async (orderId, currentPaidState) => {
    const isPaidCurrent = localPaidOverrides[orderId] !== undefined ? localPaidOverrides[orderId] : currentPaidState;
    const nextPaid = !isPaidCurrent;

    // ⚡ INSTANT OPTIMISTIC UPDATE (0ms delay)
    setLocalPaidOverrides(prev => ({
      ...prev,
      [orderId]: nextPaid
    }));

    try {
      const res = await authFetch(`/api/orders/${orderId}/payment`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ isPaid: nextPaid })
      });
      if (res.ok) {
        if (loadData) loadData();
      } else {
        console.error('Error toggling payment status:', await res.text());
        setLocalPaidOverrides(prev => ({ ...prev, [orderId]: isPaidCurrent }));
      }
    } catch (err) {
      console.error('Error toggling order payment:', err);
      setLocalPaidOverrides(prev => ({ ...prev, [orderId]: isPaidCurrent }));
    }
  };

  const handleBulkPayment = async (isPaid) => {
    if (!selectedOrdersForBatch || selectedOrdersForBatch.length === 0) return;
    const targetIds = [...selectedOrdersForBatch];

    // ⚡ INSTANT OPTIMISTIC UPDATE (0ms delay)
    setLocalPaidOverrides(prev => {
      const next = { ...prev };
      targetIds.forEach(id => { next[id] = isPaid; });
      return next;
    });

    if (setSelectedOrdersForBatch) setSelectedOrdersForBatch([]);

    try {
      const res = await authFetch('/api/orders/bulk-payment', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ orderIds: targetIds, isPaid })
      });
      if (res.ok) {
        if (loadData) loadData();
      } else {
        console.error('Error in bulk payment:', await res.text());
      }
    } catch (err) {
      console.error('Error bulk payment:', err);
    }
  };

  // Calculate live statistics
  const pendingCount = orders.filter(o => o.status === 'PENDING').length;
  const confirmedCount = orders.filter(o => o.status === 'CONFIRMED').length;
  const inProductionCount = orders.filter(o => o.status === 'IN_PRODUCTION').length;
  const bakedCount = orders.filter(o => o.status === 'BAKED').length;
  const completedCount = orders.filter(o => o.status === 'COMPLETED').length;
  const totalCount = orders.length;

  const totalRevenue = orders.reduce((sum, o) => sum + getOrderTotal(o), 0);
  const totalPaidRevenue = orders.filter(o => getOrderIsPaid(o)).reduce((sum, o) => sum + getOrderTotal(o), 0);
  const totalUnpaidRevenue = orders.filter(o => !getOrderIsPaid(o)).reduce((sum, o) => sum + getOrderTotal(o), 0);

  // Filter orders based on status tab and search query
  const filteredOrders = orders.filter((o) => {
    // 1. Filter by pipeline status
    if (statusFilter !== 'ALL' && o.status !== statusFilter) return false;

    // 2. Filter by Search Query
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    const orderIdShort = `#${o.id.slice(0, 8).toUpperCase()}`;
    const name = o.user?.name?.toLowerCase() || '';
    const email = o.user?.email?.toLowerCase() || '';
    const phone = o.user?.phone || '';
    const itemsStr = o.items?.map(it => it.productVariant?.product?.name?.toLowerCase() || '').join(' ') || '';
    const dateStr = new Date(o.createdAt).toLocaleDateString();

    return name.includes(query) || 
           email.includes(query) || 
           phone.includes(query) || 
           o.id.toLowerCase().includes(query) || 
           orderIdShort.toLowerCase().includes(query) ||
           itemsStr.includes(query) ||
           dateStr.includes(query);
  });

  // Get status color configuration for badges and steppers
  const getStatusConfig = (status) => {
    switch (status) {
      case 'PENDING':
        return {
          bg: 'bg-amber-100 dark:bg-amber-950/40',
          text: 'text-amber-800 dark:text-amber-400 border-amber-200/50 dark:border-amber-800/30',
          accent: 'bg-amber-500',
          label: t('statusPending', { defaultValue: 'Pending' }),
          stepIdx: 0
        };
      case 'CONFIRMED':
        return {
          bg: 'bg-blue-100 dark:bg-blue-950/40',
          text: 'text-blue-800 dark:text-blue-400 border-blue-200/50 dark:border-blue-800/30',
          accent: 'bg-blue-500',
          label: t('statusConfirmed', { defaultValue: 'Confirmed' }),
          stepIdx: 1
        };
      case 'IN_PRODUCTION':
        return {
          bg: 'bg-orange-100 dark:bg-orange-950/40',
          text: 'text-orange-800 dark:text-orange-400 border-orange-200/50 dark:border-orange-800/30',
          accent: 'bg-orange-500',
          label: t('statusInProduction', { defaultValue: 'In Production' }),
          stepIdx: 2
        };
      case 'BAKED':
        return {
          bg: 'bg-purple-100 dark:bg-purple-950/40',
          text: 'text-purple-800 dark:text-purple-400 border-purple-200/50 dark:border-purple-800/30',
          accent: 'bg-purple-500',
          label: t('statusBaked', { defaultValue: 'Baked' }),
          stepIdx: 3
        };
      case 'COMPLETED':
        return {
          bg: 'bg-emerald-100 dark:bg-emerald-950/40',
          text: 'text-emerald-800 dark:text-emerald-400 border-emerald-200/50 dark:border-emerald-800/30',
          accent: 'bg-emerald-500',
          label: t('statusCompleted', { defaultValue: 'Completed' }),
          stepIdx: 4
        };
      default:
        return {
          bg: 'bg-slate-100 dark:bg-slate-850',
          text: 'text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800',
          accent: 'bg-slate-500',
          label: status,
          stepIdx: 0
        };
    }
  };

  const statuses = ['PENDING', 'CONFIRMED', 'IN_PRODUCTION', 'BAKED', 'COMPLETED'];
  const statusRailOptions = [
    { id: 'PENDING', short: 'P' },
    { id: 'CONFIRMED', short: 'C' },
    { id: 'IN_PRODUCTION', short: 'P' },
    { id: 'BAKED', short: 'B' },
    { id: 'COMPLETED', short: 'D' }
  ];

  return (
    <div className="space-y-7 no-print animate-fade-in">
      <header className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <div className="mb-2 flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.18em] text-amber-600 dark:text-amber-400">
            <span className="h-2 w-2 rounded-full bg-emerald-500" /> Production queue
          </div>
          <h2 className="text-3xl font-black tracking-tight text-slate-950 dark:text-white">Baking orders</h2>
          <p className="mt-2 max-w-xl text-sm text-slate-500 dark:text-slate-400">Keep every customer order moving from confirmation to a finished bake.</p>
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
          <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 dark:border-slate-800 dark:bg-slate-900">{totalCount} total orders</span>
          {selectedOrdersForBatch.length > 0 && <span className="rounded-full bg-amber-500 px-3 py-1.5 font-bold text-white">{selectedOrdersForBatch.length} selected</span>}
        </div>
      </header>
      
      {/* SECTION 1: TOP KPI STATS SUMMARY */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {[
          { id: 'PENDING', label: t('statusPending', { defaultValue: 'Pending' }), count: pendingCount, icon: '🕒', color: 'text-amber-500' },
          { id: 'CONFIRMED', label: t('statusConfirmed', { defaultValue: 'Confirmed' }), count: confirmedCount, icon: '👍', color: 'text-blue-500' },
          { id: 'IN_PRODUCTION', label: t('statusInProduction', { defaultValue: 'In Production' }), count: inProductionCount, icon: '🥣', color: 'text-amber-500' },
          { id: 'BAKED', label: t('statusBaked', { defaultValue: 'Baked' }), count: bakedCount, icon: '🥯', color: 'text-violet-500' },
          { id: 'COMPLETED', label: t('statusCompleted', { defaultValue: 'Completed' }), count: completedCount, icon: '✅', color: 'text-emerald-500' },
        ].map((card) => (
          <button
            key={card.id}
            onClick={() => setStatusFilter(statusFilter === card.id ? 'ALL' : card.id)}
            className={`rounded-2xl p-4 border text-left flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 active:scale-95 shadow-sm bg-white dark:bg-slate-900 ${
              statusFilter === card.id ? 'ring-2 ring-amber-500 border-amber-500' : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
            }`}
          >
            <div className="flex items-center justify-between w-full">
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">{card.label}</span>
              <span className="text-base">{card.icon}</span>
            </div>
            <span className="text-2xl md:text-3xl font-black mt-2 font-mono text-slate-900 dark:text-white tracking-tight">{card.count}</span>
          </button>
        ))}
      </div>

      {/* SECTION 2: SEARCH, FILTERS & VIEW MODE CONTROL PANEL */}
      <div className="rounded-3xl p-4 md:p-5 border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm flex flex-col gap-4">
        
        {/* Status filter rail */}
        <div className="flex flex-col gap-2">
          <span className="text-[10px] font-black uppercase tracking-[0.16em] text-slate-400">Order view</span>
          <div className="flex max-w-full flex-wrap items-center gap-1.5 rounded-2xl border border-slate-200 bg-slate-50 p-1.5 dark:border-slate-800 dark:bg-slate-950">
            {[
              { id: 'ALL', label: t('all', { defaultValue: 'All orders' }), short: 'All', count: totalCount },
              { id: 'PENDING', label: t('statusPending', { defaultValue: 'Pending' }), short: 'P', count: pendingCount },
              { id: 'CONFIRMED', label: t('statusConfirmed', { defaultValue: 'Confirmed' }), short: 'C', count: confirmedCount },
              { id: 'IN_PRODUCTION', label: t('statusInProduction', { defaultValue: 'In production' }), short: 'Prod', count: inProductionCount },
              { id: 'BAKED', label: t('statusBaked', { defaultValue: 'Baked' }), short: 'B', count: bakedCount },
              { id: 'COMPLETED', label: t('statusCompleted', { defaultValue: 'Completed' }), short: 'Done', count: completedCount }
            ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setStatusFilter(tab.id);
                setActiveStatusDropdownId(null);
              }}
              className={`group relative flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[10px] font-black transition active:scale-95 ${
                statusFilter === tab.id
                  ? 'bg-amber-500 text-white shadow-sm'
                  : 'bg-white text-slate-500 hover:border-amber-300 hover:text-amber-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:text-amber-300'
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${statusFilter === tab.id ? 'bg-white' : 'bg-slate-300 dark:bg-slate-600'}`} />
              <span className="hidden sm:inline">{tab.label}</span>
              <span className="sm:hidden">{tab.short}</span>
              <span className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] ${statusFilter === tab.id ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>
                {tab.count}
              </span>
            </button>
            ))}
          </div>
        </div>

        {/* Search, Add order & View Switcher Column */}
        <div className="flex items-center justify-end gap-2.5 flex-wrap sm:flex-nowrap shrink-0">
          
          {/* Revenue & Payment Summary Badge */}
          <div className="hidden lg:flex items-center gap-2 text-xs font-black px-3 py-2 bg-slate-100 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 font-mono">
            <span className="text-emerald-600 dark:text-emerald-400">💵 €{totalPaidRevenue.toFixed(2)}</span>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <span className="text-rose-600 dark:text-rose-400">⏳ €{totalUnpaidRevenue.toFixed(2)}</span>
          </div>

          {/* Dynamic Search Box */}
          <div className="relative w-full sm:w-56">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder={t('searchPlaceholder', { defaultValue: 'Search orders...' })}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs pl-8 pr-3 py-2 border rounded-xl bg-slate-100 dark:bg-slate-950 border-slate-200 dark:border-slate-800 font-bold text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-amber-500 transition"
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-900 dark:hover:text-white text-[10px] bg-slate-200 dark:bg-slate-800 w-4 h-4 rounded-full flex items-center justify-center transition"
              >
                ✕
              </button>
            )}
          </div>

          {/* List vs Card vs Kanban Toggle Buttons */}
          <div className="flex p-1 bg-slate-100 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800">
            <button
              onClick={() => toggleViewMode('kanban')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all duration-150 flex items-center gap-1 cursor-pointer ${
                viewMode === 'kanban'
                  ? 'bg-amber-500 text-white shadow-sm font-black'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
              title="Kanban Board View"
            >
              <LayoutGrid size={14} />
              <span className="hidden sm:inline text-[10px] uppercase font-mono font-black">Kanban</span>
            </button>
            <button
              onClick={() => toggleViewMode('list')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all duration-150 flex items-center gap-1 cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-amber-500 text-white shadow-sm font-black'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
              title="List view"
            >
              <List size={14} />
              <span className="hidden sm:inline text-[10px] uppercase font-mono font-black">List</span>
            </button>
            <button
              onClick={() => toggleViewMode('card')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all duration-150 flex items-center gap-1 cursor-pointer ${
                viewMode === 'card'
                  ? 'bg-amber-500 text-white shadow-sm font-black'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
              title="Grid view"
            >
              <Grid size={14} />
              <span className="hidden sm:inline text-[10px] uppercase font-mono font-black">Grid</span>
            </button>
          </div>

          {/* Create Order Trigger */}
          <button
            type="button"
            onClick={() => setShowInternalOrderModal(true)}
            className="px-3.5 py-2 bg-amber-500 hover:bg-amber-600 text-white font-black rounded-xl shadow-sm flex items-center gap-1.5 text-xs transition-all duration-150 active:scale-95 whitespace-nowrap cursor-pointer"
          >
            <Plus size={14} />
            {t('addInternalOrderBtn')}
          </button>
        </div>
      </div>

      {/* SECTION 3: BATCH COMPILER FLOATING DOCK */}
      {selectedOrdersForBatch.length > 0 && (
        <div className="glass-panel rounded-3xl p-5 border border-amber-500/30 bg-amber-500/5 shadow-xl shadow-amber-500/5 flex flex-col md:flex-row items-start md:items-center justify-between gap-5 animate-rise no-print relative overflow-hidden">
          {/* Visual abstract glow backer */}
          <div className="absolute right-0 top-0 -translate-y-12 translate-x-12 w-32 h-32 rounded-full bg-amber-500/10 blur-xl pointer-events-none" />

          <div className="space-y-3 w-full max-w-xl z-10">
            <div className="flex items-center gap-2">
              <span className="text-xl">🛠️</span>
              <div>
                <span className="font-black uppercase tracking-wider text-amber-800 dark:text-amber-400 text-[11px] block">
                  {t('batchCompiler', { defaultValue: 'Production Batch Compiler' })}
                </span>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  Grouping <strong className="text-slate-700 dark:text-slate-300 font-bold">{selectedOrdersForBatch.length} selected orders</strong> into a scheduled production run.
                </p>
              </div>
            </div>
            
            {/* Pill Selector for Action Type */}
            <div className="flex gap-1.5 p-1 bg-slate-900/10 dark:bg-slate-950/80 rounded-xl max-w-xs border border-slate-200/20">
              <button
                type="button"
                onClick={() => setBatchActionType('new')}
                className={`flex-1 py-1.5 px-3 rounded-lg font-black text-[10px] uppercase tracking-wide transition duration-150 ${
                  batchActionType === 'new'
                    ? 'bg-amber-500 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                🆕 {t('createNewBatch', { defaultValue: 'New Run' })}
              </button>
              <button
                type="button"
                onClick={() => setBatchActionType('existing')}
                className={`flex-1 py-1.5 px-3 rounded-lg font-black text-[10px] uppercase tracking-wide transition duration-150 ${
                  batchActionType === 'existing'
                    ? 'bg-amber-500 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                📥 {t('addToExistingBatch', { defaultValue: 'Add to Draft' })}
              </button>
            </div>

            {batchActionType === 'new' ? (
              <div className="space-y-1.5 animate-fade-in">
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">
                  📅 {t('chooseBakeDate', { defaultValue: 'Select Bake Target Date' })}
                </label>
                <input
                  type="date"
                  value={bakeDate}
                  onChange={(e) => setBakeDate(e.target.value)}
                  className="text-[11px] p-2.5 border border-slate-200 dark:border-slate-850 rounded-xl bg-white dark:bg-slate-950 font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500/25 transition shadow-inner"
                />
              </div>
            ) : (
              <div className="space-y-1.5 animate-fade-in w-full">
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">
                  ⚡ {t('chooseExistingBatch', { defaultValue: 'Select Draft Production Run' })}
                </label>
                {batches.filter(b => b.status === 'DRAFT').length === 0 ? (
                  <span className="text-[10px] text-amber-700 dark:text-amber-400 font-bold italic block mt-1">
                    ⚠️ {t('noDraftBatches', { defaultValue: 'No active Draft production runs available. Create a new batch first.' })}
                  </span>
                ) : (
                  <select
                    value={selectedExistingBatchId}
                    onChange={(e) => setSelectedExistingBatchId(e.target.value)}
                    className="text-[11px] p-2.5 border border-slate-200 dark:border-slate-850 rounded-xl bg-white dark:bg-slate-950 font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-amber-500 transition w-full sm:max-w-xs shadow-inner"
                  >
                    <option value="">-- {t('selectBatchOption', { defaultValue: 'Select a Draft Run' })} --</option>
                    {batches
                      .filter(b => b.status === 'DRAFT')
                      .map(b => {
                        const formattedDate = new Date(b.date).toLocaleDateString(undefined, {
                          weekday: 'short',
                          month: 'short',
                          day: 'numeric'
                        });
                        const ordersCount = b.orders?.length || 0;
                        return (
                          <option key={b.id} value={b.id}>
                            Run on {formattedDate} ({ordersCount} {ordersCount === 1 ? 'order' : 'orders'})
                          </option>
                        );
                      })}
                  </select>
                )}
              </div>
            )}
          </div>

          <div className="flex gap-2 items-center shrink-0 w-full md:w-auto justify-end z-10 flex-wrap">
            <button
              type="button"
              onClick={() => handleBulkPayment(true)}
              className="py-3 px-3 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-black text-[11px] transition shadow-md hover:scale-[1.02] active:scale-95"
            >
              💵 Mark Selected as Paid
            </button>
            <button
              onClick={() => setSelectedOrdersForBatch([])}
              className="py-3 px-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-bold text-[11px] text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-850 transition-all active:scale-95"
            >
              Cancel
            </button>
            <button
              onClick={generateBatch}
              disabled={batchActionType === 'existing' && !selectedExistingBatchId}
              className={`px-5 py-3 text-white font-black rounded-2xl shadow-lg transition-all duration-200 hover:scale-[1.03] active:scale-95 text-[11px] uppercase tracking-wider flex items-center gap-1.5 ${
                batchActionType === 'existing' && !selectedExistingBatchId
                  ? 'bg-amber-500/40 cursor-not-allowed text-white/60'
                  : 'bg-amber-500 hover:bg-amber-600 shadow-amber-500/20'
              }`}
            >
              <span>🚀</span>
              {batchActionType === 'existing' ? t('compileToExisting', { defaultValue: 'Add to Batch' }) : t('compileLockedBatch')}
            </button>
          </div>
        </div>
      )}

      {/* SECTION 4: ORDERS DISPLAY CONTROLLER (LIST VS CARD VIEWS) */}
      {filteredOrders.length === 0 ? (
        <div className="glass-card rounded-3xl p-16 border border-slate-200 dark:border-slate-800 text-center shadow-md bg-white/30 dark:bg-slate-900/30">
          <div className="max-w-xs mx-auto flex flex-col items-center">
            <AlertCircle size={36} className="text-slate-400 mb-3 animate-bounce" />
            <h4 className="text-sm font-black text-slate-700 dark:text-slate-300 uppercase tracking-wide">
              {t('noMatchingOrders', { defaultValue: 'No Matching Orders' })}
            </h4>
            <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
              No orders matched your active filters or search criteria. Try modifying your filters or typing a different search query.
            </p>
          </div>
        </div>
      ) : viewMode === 'kanban' ? (
        /* NEXT-GEN INTERACTIVE KANBAN PIPELINE BOARD */
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 overflow-x-auto pb-4 items-start">
          {[
            { id: 'PENDING', label: 'Pending', icon: '🕒', headerBg: 'bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400' },
            { id: 'CONFIRMED', label: 'Confirmed', icon: '👍', headerBg: 'bg-blue-500/10 border-blue-500/30 text-blue-600 dark:text-blue-400' },
            { id: 'IN_PRODUCTION', label: 'Production', icon: '🥣', headerBg: 'bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400' },
            { id: 'BAKED', label: 'Baked', icon: '🥯', headerBg: 'bg-purple-500/10 border-purple-500/30 text-purple-600 dark:text-purple-400' },
            { id: 'COMPLETED', label: 'Completed', icon: '✅', headerBg: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400' }
          ].map((col) => {
            const colOrders = filteredOrders.filter(o => o.status === col.id);
            const colRevenue = colOrders.reduce((sum, o) => sum + getOrderTotal(o), 0);

            return (
              <div key={col.id} className="flex flex-col gap-3 bg-slate-100/60 dark:bg-slate-950/60 p-3 rounded-2xl border border-slate-200 dark:border-slate-850 min-w-[260px]">
                {/* Column Header */}
                <div className={`p-3 rounded-xl border flex items-center justify-between ${col.headerBg}`}>
                  <div className="flex items-center gap-2">
                    <span className="text-base">{col.icon}</span>
                    <span className="text-xs font-black uppercase tracking-wider">{col.label}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-mono font-black bg-white/40 dark:bg-slate-900/40 px-2 py-0.5 rounded-md">
                      {colOrders.length}
                    </span>
                    <span className="text-[10px] font-mono font-black opacity-80">
                      €{colRevenue.toFixed(0)}
                    </span>
                  </div>
                </div>

                {/* Column Cards Container */}
                <div className="space-y-3 min-h-[200px]">
                  {colOrders.length === 0 ? (
                    <div className="p-6 text-center border border-dashed border-slate-300 dark:border-slate-800 rounded-xl text-[10px] font-bold text-slate-400 uppercase">
                      No orders
                    </div>
                  ) : (
                    colOrders.map((o) => {
                      const isSelected = selectedOrdersForBatch.includes(o.id);
                      const isPaid = getOrderIsPaid(o);
                      const initials = o.user?.name
                        ? o.user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
                        : 'G';

                      const nextStatus = (() => {
                        if (col.id === 'PENDING') return 'CONFIRMED';
                        if (col.id === 'CONFIRMED') return 'IN_PRODUCTION';
                        if (col.id === 'IN_PRODUCTION') return 'BAKED';
                        if (col.id === 'BAKED') return 'COMPLETED';
                        return null;
                      })();

                      return (
                        <div 
                          key={o.id}
                          className={`rounded-xl border p-3.5 bg-white dark:bg-slate-900 shadow-sm transition space-y-2.5 ${
                            isSelected ? 'border-amber-500 ring-1 ring-amber-500' : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                          }`}
                        >
                          {/* Card Header: Avatar, Name & Checkbox */}
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                disabled={o.batchId !== null}
                                onChange={() => toggleOrderSelection(o.id)}
                                className="w-3.5 h-3.5 rounded text-amber-500 cursor-pointer"
                              />
                              <div className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-300 font-black flex items-center justify-center text-[10px] shrink-0 font-mono">
                                {initials}
                              </div>
                              <span className="text-xs font-black text-slate-900 dark:text-white truncate">
                                {o.user.name}
                              </span>
                            </div>
                            <span className="text-[10px] font-mono font-black text-amber-600 dark:text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20 shrink-0">
                              #{o.id.slice(0, 6)}
                            </span>
                          </div>

                          {/* Scheduled Baking Day / Pickup Slot & Reschedule Trigger */}
                          <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-950/80 px-2 py-1 rounded-lg border border-slate-200/60 dark:border-slate-800">
                            <span className="font-mono font-bold text-amber-600 dark:text-amber-400 truncate max-w-[130px]" title={o.pickupSlot ? formatSlotLabel(o.pickupSlot) : 'No date set'}>
                              🕒 {o.pickupSlot ? (formatSlotLabel(o.pickupSlot).split(' - ')[0] || formatSlotLabel(o.pickupSlot)) : 'Unscheduled'}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setRescheduleOrder(o);
                                setRescheduleDate(o.pickupSlot || '');
                                setShowRescheduleModal(true);
                              }}
                              className="px-1.5 py-0.5 rounded bg-amber-500/10 hover:bg-amber-500 hover:text-white text-amber-600 dark:text-amber-400 border border-amber-500/20 text-[9px] font-black uppercase transition cursor-pointer flex items-center gap-1 shrink-0"
                              title={t('changeBakingDay', { defaultValue: 'Reschedule Baking Day' })}
                            >
                              <Calendar size={10} />
                              <span>Reschedule</span>
                            </button>
                          </div>

                          {/* Order Items Summary Pills */}
                          <div className="flex flex-wrap gap-1">
                            {o.items.map((item) => (
                              <span 
                                key={item.id}
                                className="text-[10px] bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-2 py-0.5 rounded-lg font-bold text-slate-700 dark:text-slate-300"
                              >
                                {item.productVariant.product.name} ×{item.quantity}
                              </span>
                            ))}
                          </div>

                          {/* Price & Paid Status */}
                          <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-800">
                            <span className="text-xs font-black font-mono text-emerald-600 dark:text-emerald-400">
                              €{getOrderTotal(o).toFixed(2)}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleToggleOrderPayment(o.id, isPaid);
                              }}
                              className={`px-2 py-0.5 rounded-lg text-[9px] font-black uppercase tracking-wider transition border ${
                                isPaid
                                  ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30'
                                  : 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/30'
                              }`}
                            >
                              {isPaid ? '💵 Paid' : '⏳ Unpaid'}
                            </button>
                          </div>

                          {/* Quick Stage Advance Action */}
                          {nextStatus && (
                            <button
                              type="button"
                              onClick={() => handleUpdateOrderStatus(o.id, nextStatus)}
                              className="w-full py-1.5 rounded-lg bg-slate-100 hover:bg-amber-500 dark:bg-slate-800 dark:hover:bg-amber-500 text-slate-700 hover:text-white dark:text-slate-200 dark:hover:text-white text-[10px] font-black uppercase tracking-wider transition duration-150 flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <span>Advance Stage ➔</span>
                            </button>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : viewMode === 'list' ? (
        /* SLEEK MINIMALIST LIST VIEW (NO UGLY SPREADSHEET TABLE) */
        <div className="space-y-3">
          {filteredOrders.map((o) => {
            const isSelected = selectedOrdersForBatch.includes(o.id);
            const isExpanded = expandedOrderIds.includes(o.id);
            const statusConfig = getStatusConfig(o.status);
            const isUpdating = updatingOrderIds.includes(o.id);
            const initials = o.user?.name
              ? o.user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
              : 'G';

            return (
              <div 
                key={o.id}
                className={`rounded-3xl border p-5 transition-all duration-200 bg-white dark:bg-slate-900 shadow-sm ${
                  isSelected ? 'border-amber-500 ring-2 ring-amber-500/10' : 'border-slate-200/80 dark:border-slate-800 hover:border-amber-300 dark:hover:border-slate-700'
                } ${isUpdating ? 'animate-pulse opacity-60 pointer-events-none' : ''}`}
              >
                <div className="flex min-w-0 flex-col gap-5">
                  {/* Left: Checkbox, ID & Customer Avatar */}
                  <div className="flex min-w-0 items-start gap-3">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      disabled={o.batchId !== null}
                      onChange={() => toggleOrderSelection(o.id)}
                      className={`w-4 h-4 rounded text-amber-500 bg-slate-100 dark:bg-slate-950 border-slate-300 dark:border-slate-700 cursor-pointer ${
                        o.batchId !== null ? 'opacity-30 cursor-not-allowed' : ''
                      }`}
                    />

                    <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-300 font-black flex items-center justify-center text-xs font-mono shrink-0 shadow-sm">
                      {initials}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-black text-xs text-amber-600 dark:text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                          #{o.id.slice(0, 8).toUpperCase()}
                        </span>
                        <span className="text-sm font-black text-slate-900 dark:text-white">
                          {o.user.name}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                        <span className="max-w-full break-all">{o.user.email}</span>
                        <span>{new Date(o.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                        {o.pickupSlot && (
                          <button
                            type="button"
                            onClick={() => {
                              setRescheduleOrder(o);
                              setRescheduleDate(o.pickupSlot);
                              setShowRescheduleModal(true);
                            }}
                            className="text-amber-600 dark:text-amber-400 font-mono font-black hover:underline cursor-pointer inline-flex items-center gap-1 bg-amber-500/10 px-2 py-0.5 rounded-lg border border-amber-500/20"
                            title={t('changeBakingDay', { defaultValue: 'Reschedule Order' })}
                          >
                            <span>• 🕒 {formatSlotLabel(o.pickupSlot).split(' - ')[0] || formatSlotLabel(o.pickupSlot)}</span>
                            <Calendar size={11} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Middle: Products Baking Badges */}
                  <div className="flex w-full flex-wrap gap-2 rounded-2xl bg-slate-50 p-3 dark:bg-slate-950/60">
                    {o.items.map((item) => (
                      <div 
                        key={item.id} 
                        className="flex max-w-full items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                      >
                        <span>{item.productVariant.product.name} ({item.productVariant.size})</span>
                        <span className="bg-amber-500/10 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-[10px] font-black px-1.5 py-0.2 rounded-md font-mono">
                          ×{item.quantity}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Right: Revenue, Paid Toggle, Pipeline Badge & Actions */}
                  <div className="flex w-full flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-black font-mono text-emerald-600 dark:text-emerald-400">
                        €{getOrderTotal(o).toFixed(2)}
                      </span>

                      {(() => {
                        const isPaid = getOrderIsPaid(o);
                        return (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleOrderPayment(o.id, isPaid);
                            }}
                            className={`px-2.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider transition border shadow-sm ${
                              isPaid
                                ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20'
                                : 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/30 hover:bg-rose-500/20'
                            }`}
                          >
                            {isPaid ? '💵 Paid' : '⏳ Unpaid'}
                          </button>
                        );
                      })()}
                    </div>

                    <span className={`rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wider ${statusConfig.bg} ${statusConfig.text}`}>{statusConfig.label}</span>
                    <div className="flex max-w-full flex-wrap items-center gap-1.5 rounded-2xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-slate-950" title="Change order status">
                      {statusRailOptions.map((stage) => {
                        const st = stage.id;
                        const optConfig = getStatusConfig(st);
                        const isActive = o.status === st;
                        return (
                          <button
                            key={st}
                            type="button"
                            disabled={isUpdating}
                            onClick={() => handleOrderStatus(o.id, st)}
                            className={`group relative flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[10px] font-black transition ${isActive ? `${optConfig.accent} text-white shadow-sm` : 'bg-white text-slate-500 hover:border-amber-300 hover:text-amber-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:text-amber-300'}`}
                            aria-label={`Mark as ${optConfig.label}`}
                          >
                            <span className={`h-2 w-2 rounded-full ${isActive ? 'bg-white' : 'bg-slate-300 dark:bg-slate-600'}`} />
                            <span className="hidden sm:inline">{optConfig.label}</span>
                            <span className="sm:hidden">{stage.short}</span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setRescheduleOrder(o);
                          setRescheduleDate(o.pickupSlot || '');
                          setShowRescheduleModal(true);
                        }}
                        className="p-1.5 text-slate-400 hover:text-amber-500 hover:bg-amber-500/10 rounded-xl transition cursor-pointer flex items-center gap-1 text-[11px] font-bold"
                        title={t('changeBakingDay', { defaultValue: 'Reschedule Order' })}
                      >
                        <Calendar size={13} />
                        <span className="hidden xl:inline text-[10px] font-black uppercase">Reschedule</span>
                      </button>
                      <button
                        onClick={() => {
                          setEditingOrder(o);
                          setEditItemsList(o.items.map(item => ({
                            id: item.id,
                            productVariantId: item.productVariantId,
                            productVariant: item.productVariant,
                            quantity: item.quantity,
                            priceOverride: item.priceOverride !== null && item.priceOverride !== undefined ? item.priceOverride : '',
                            couponApplied: item.couponApplied || 0
                          })));
                          setEditError('');
                        }}
                        className="p-1.5 text-slate-400 hover:text-amber-400 hover:bg-slate-800 rounded-xl transition"
                        title="Edit order"
                      >
                        <Edit3 size={13} />
                      </button>
                      <button
                        onClick={() => handleDeleteOrder(o.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-xl transition"
                        title="Delete order"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        
        /* HIGH-FIDELITY GRID / CARD VIEW */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredOrders.map((o) => {
            const statusConfig = getStatusConfig(o.status);
            const isUpdating = updatingOrderIds.includes(o.id);
            const isSelected = selectedOrdersForBatch.includes(o.id);
            const initials = o.user?.name
              ? o.user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
              : 'G';

            // Get lists of checked off item IDs for this card
            const checkedItemIds = cardCheckedItems[o.id] || [];

            return (
              <div 
                key={o.id}
                className={`glass-panel rounded-3xl border p-5 bg-white/40 dark:bg-slate-900/40 backdrop-blur-md hover:shadow-xl transition-all duration-300 hover:scale-[1.01] flex flex-col justify-between h-full relative ${
                  isSelected ? 'border-amber-500/30 ring-1 ring-amber-500/10' : 'border-slate-200 dark:border-slate-800/80'
                } ${isUpdating ? 'animate-pulse bg-amber-500/5 pointer-events-none' : ''}`}
              >
                {/* Visual Glow Header Edge */}
                <div className={`absolute top-0 left-0 right-0 h-1 rounded-t-3xl ${statusConfig.accent}`} />

                <div className="space-y-4">
                  
                  {/* Card Header: Order Short ID + Batch Checkbox */}
                  <div className="flex items-center justify-between pb-3 border-b border-slate-150 dark:border-slate-850">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-black text-slate-800 dark:text-slate-100 font-mono">
                        #{o.id.slice(0, 8).toUpperCase()}
                      </span>
                      <span className="text-[10px] bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 px-1.5 py-0.5 rounded-lg font-black font-mono shadow-sm">
                        €{getOrderTotal(o).toFixed(2)}
                      </span>
                      {(() => {
                        const isPaid = getOrderIsPaid(o);
                        return (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleOrderPayment(o.id, isPaid);
                            }}
                            className={`px-1.5 py-0.5 rounded-lg text-[9px] font-black tracking-wider transition border shadow-sm ${
                              isPaid
                                ? 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300 hover:bg-emerald-200'
                                : 'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950 dark:text-rose-300 hover:bg-rose-200'
                            }`}
                            title={isPaid ? "Payment received. Click to toggle unpaid." : "Unpaid cash on pickup. Click to mark paid."}
                          >
                            {isPaid ? '💵 Paid' : '⏳ Unpaid'}
                          </button>
                        );
                      })()}
                      {o.pickupSlot && (
                        <span className="text-[8px] uppercase tracking-wider font-extrabold bg-amber-500/10 text-amber-700 dark:text-amber-400 py-0.5 px-2 rounded-md border border-amber-500/20">
                          🕒 {formatSlotLabel(o.pickupSlot).split(' - ')[0] || formatSlotLabel(o.pickupSlot)}
                        </span>
                      )}
                    </div>
                    
                    <div className="flex items-center gap-2">
                      {o.batchId && (
                        <span className="text-[8px] uppercase tracking-wider font-black bg-blue-100 dark:bg-blue-950/40 text-blue-800 dark:text-blue-400 py-0.5 px-2 rounded-md">
                          Batched
                        </span>
                      )}
                      
                      <input
                        type="checkbox"
                        checked={isSelected}
                        disabled={o.batchId !== null}
                        onChange={() => toggleOrderSelection(o.id)}
                        className={`w-4 h-4 rounded text-bakery-500 border-slate-300 dark:border-slate-800 cursor-pointer ${
                          o.batchId !== null ? 'opacity-30 cursor-not-allowed' : ''
                        }`}
                        title="Select for production run batch"
                      />
                    </div>
                  </div>

                  {/* Customer Block info */}
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-8.5 rounded-full bg-gradient-to-br from-bakery-400 to-bakery-600 text-white font-extrabold flex items-center justify-center text-[11px] shadow-sm font-mono shrink-0">
                      {initials}
                    </div>
                    <div className="min-w-0">
                      <span className="font-extrabold text-slate-800 dark:text-slate-100 text-xs block truncate leading-tight">
                        {o.user.name}
                      </span>
                      <span className="text-[9px] text-slate-400 block truncate mt-0.5">{o.user.email}</span>
                    </div>
                  </div>

                  {/* Collapsible Operational Baking Checklist items */}
                  <div className="space-y-1.5 py-1">
                    <span className="text-[8px] uppercase font-black tracking-widest text-slate-400 block mb-1">Items Checklist</span>
                    <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                      {o.items.map((item) => {
                        const isChecked = checkedItemIds.includes(item.id);
                        return (
                          <button
                            key={item.id}
                            onClick={() => toggleCardItemCheck(o.id, item.id)}
                            className={`w-full text-left p-2.5 rounded-xl border flex items-center justify-between transition-all duration-150 ${
                              isChecked 
                                ? 'bg-slate-100/50 dark:bg-slate-950/20 border-slate-200/50 dark:border-slate-850 opacity-65 line-through' 
                                : 'bg-white dark:bg-slate-950/30 border-slate-150 dark:border-slate-850 hover:border-slate-300 dark:hover:border-slate-700'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <div className="shrink-0 text-slate-400 hover:text-bakery-500">
                                {isChecked 
                                  ? <CheckSquare size={13} className="text-bakery-500" /> 
                                  : <Square size={13} />
                                }
                              </div>
                              <span className="text-[10px] font-bold text-slate-700 dark:text-slate-200 truncate">
                                {item.productVariant.product.name} ({item.productVariant.size})
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {item.couponApplied > 0 && <span className="text-[8px]">🎁</span>}
                              <span className={`text-[10px] font-black px-2 py-0.5 rounded-full font-mono ${
                                isChecked ? 'bg-slate-200 text-slate-500' : 'bg-bakery-100 dark:bg-bakery-950/60 text-bakery-600 dark:text-bakery-400'
                              }`}>
                                x{item.quantity}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                    <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">Pipeline status</span>
                    <div className="flex flex-wrap gap-1.5">
                      {statusRailOptions.map((stage) => {
                        const optConfig = getStatusConfig(stage.id);
                        const isActive = o.status === stage.id;
                        return <button key={stage.id} type="button" disabled={isUpdating} onClick={() => handleOrderStatus(o.id, stage.id)} className={`rounded-xl px-2.5 py-1.5 text-[10px] font-black transition ${isActive ? `${optConfig.accent} text-white shadow-sm` : 'border border-slate-200 bg-white text-slate-500 hover:border-amber-300 hover:text-amber-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400'}`}><span className="hidden sm:inline">{optConfig.label}</span><span className="sm:hidden">{stage.short}</span></button>;
                      })}
                    </div>
                  </div>

                </div>

                {/* Footer grouped buttons */}
                <div className="flex items-center gap-1.5 pt-4 mt-4 border-t border-slate-150 dark:border-slate-850 justify-between">
                  <div className="flex gap-1">
                    {o.user.phone && (
                      <button
                        onClick={() => setWhatsappOrder(o)}
                        className="p-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl shadow transition duration-200 hover:scale-[1.05] active:scale-95"
                        title="Contact Customer via WhatsApp"
                      >
                        <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                          <path d="M17.472 14.382c-.022-.08-.124-.184-.245-.244-.12-.06-1.08-.534-1.246-.593-.166-.06-.286-.09-.406.09-.12.18-.46.593-.564.712-.1.12-.2.13-.36.07-.16-.06-.68-.25-1.29-.8-1.15-1.02-1.92-2.28-2.15-2.67-.22-.39-.02-.6.18-.79.18-.18.4-.41.56-.62.16-.2.22-.34.33-.56.11-.22.06-.41-.03-.56-.08-.15-.71-1.72-1.03-2.48-.3-.72-.6-1.11-.8-1.11H8.08c-.24 0-.45.09-.62.27-.18.18-.68.66-.68 1.62s.48 1.88.55 2c.07.08 1.52 2.33 3.69 3.3.52.23.93.37 1.25.48.52.16 1 .14 1.37.08.41-.06 1.24-.5 1.42-1 .18-.5.18-.93.13-1-.05-.07-.18-.11-.36-.17zm2.14-11.75C17.15 1.01 14.21 0 11.18 0 5.03 0 .03 5.03.03 11.18c0 1.97.51 3.9 1.5 5.6L0 24l7.4-1.94c1.64.9 3.47 1.37 5.34 1.37 6.15 0 11.15-5.03 11.15-11.18 0-2.98-1.16-5.79-3.28-7.82zM12.4 21.64c-1.68 0-3.32-.45-4.75-1.3 l-.34-.2-4.4 1.15 1.18-4.28-.22-.35c-.93-1.48-1.42-3.2-1.42-4.98 0-5.1 4.14-9.24 9.25-9.24 2.48 0 4.8.97 6.55 2.73 1.76 1.76 2.73 4.1 2.73 6.55-.02 5.1-4.16 9.23-9.27 9.23z" />
                        </svg>
                      </button>
                    )}
                    <button
                      onClick={() => {
                        setRescheduleOrder(o);
                        setRescheduleDate(o.pickupSlot);
                        setShowRescheduleModal(true);
                      }}
                      className="p-2 text-amber-600 dark:text-amber-400 bg-amber-500/10 border border-amber-200/50 dark:border-amber-800/30 rounded-xl hover:bg-amber-500 hover:text-white transition duration-200 hover:scale-[1.05] active:scale-95 flex items-center gap-1 cursor-pointer"
                      title={t('changeBakingDay', { defaultValue: 'Reschedule Baking Day' })}
                    >
                      <Calendar size={13} />
                    </button>
                    <button
                      onClick={() => {
                        setEditingOrder(o);
                        setEditItemsList(o.items.map(item => ({
                          id: item.id,
                          productVariantId: item.productVariantId,
                          productVariant: item.productVariant,
                          quantity: item.quantity,
                          priceOverride: item.priceOverride !== null && item.priceOverride !== undefined ? item.priceOverride : '',
                          couponApplied: item.couponApplied || 0
                        })));
                        setEditError('');
                      }}
                      className="p-2 text-amber-600 dark:text-amber-400 bg-amber-500/10 border border-amber-200/50 dark:border-amber-800/30 rounded-xl hover:bg-amber-500 hover:text-white transition duration-200 hover:scale-[1.05] active:scale-95"
                      title="Edit Order Items & Prices"
                    >
                      <Edit3 size={13} />
                    </button>
                  </div>

                  <div className="flex gap-1">
                    {o.batchId ? (
                      <button
                        onClick={() => handleUnbatchOrder(o.id)}
                        className="py-1.5 px-3 text-[10px] font-extrabold text-red-600 hover:text-white hover:bg-red-500 rounded-xl border border-red-200/40 dark:border-red-900/30 transition-all active:scale-95 flex items-center gap-0.5"
                        title={t('unbatchOrder', { defaultValue: 'Remove from production run' })}
                      >
                        ✕ Unbatch
                      </button>
                    ) : null}
                    <button
                      onClick={() => handleDeleteOrder(o.id)}
                      className="py-1.5 px-3 text-[10px] font-extrabold text-rose-600 hover:text-white hover:bg-rose-500 rounded-xl border border-rose-200/40 dark:border-rose-900/30 transition-all active:scale-95 flex items-center gap-0.5"
                      title={t('deleteOrder', { defaultValue: 'Permanently delete order' })}
                    >
                      🗑️ Delete
                    </button>
                  </div>
                </div>

              </div>
            );
          })}
        </div>
      )}

      {/* SECTION 5: EDIT ITEMS & PRICES MODAL OVERLAY */}
      {editingOrder && createPortal(
        <div className="fixed inset-0 z-[99999] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          {/* Backdrop click dismiss */}
          <div className="absolute inset-0" onClick={() => setEditingOrder(null)} />

          <div className="relative bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl z-10 animate-scale-in">
            {/* Modal Header */}
            <div className="shrink-0 bg-slate-900 dark:bg-slate-950 p-6 text-white flex items-center justify-between">
              <div>
                <h3 className="text-base font-black uppercase tracking-wide flex items-center gap-2">
                  <Edit3 size={18} className="text-bakery-400" />
                  Edit Order #{editingOrder.id.slice(0, 8).toUpperCase()}
                </h3>
                <p className="text-[11px] text-slate-400 mt-1 font-medium">
                  Modify order item quantities or override prices for {editingOrder.user?.name}.
                </p>
              </div>
              <button
                onClick={() => setEditingOrder(null)}
                className="p-2 hover:bg-white/10 text-white/70 hover:text-white rounded-xl transition cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-4 overflow-y-auto flex-1">
              {editError && (
                <div className="p-3 bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/30 rounded-2xl flex items-center gap-2 text-rose-700 dark:text-rose-400 text-xs font-semibold">
                  <AlertCircle size={14} className="shrink-0" />
                  {editError}
                </div>
              )}

              <div className="space-y-3">
                {editItemsList.map((item, index) => {
                  const basePrice = item.productVariant?.price || 0;
                  const qty = parseInt(item.quantity, 10) || 0;
                  const overrideVal = item.priceOverride !== '' ? parseFloat(item.priceOverride) : null;
                  const finalPrice = overrideVal !== null ? overrideVal : basePrice;
                  const coupon = item.couponApplied || 0;
                  const subtotal = finalPrice * Math.max(0, qty - coupon);

                  return (
                    <div
                      key={item.id}
                      className="p-4 bg-slate-50 dark:bg-slate-950/30 border border-slate-200/60 dark:border-slate-850 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="min-w-0 flex-1">
                        <span className="font-extrabold text-slate-800 dark:text-slate-100 text-xs block truncate">
                          {item.productVariant?.product?.name}
                        </span>
                        <span className="text-[10px] text-slate-400 font-bold block mt-0.5">
                          Size: {item.productVariant?.size} | Base Price: €{basePrice.toFixed(2)}
                        </span>
                        {coupon > 0 && (
                          <span className="text-[9px] font-black text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded-md mt-1 inline-block">
                            🎁 Stamp Coupon Applied: {coupon} free item{coupon > 1 ? 's' : ''}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-3 shrink-0 flex-wrap sm:flex-nowrap">
                        {/* Quantity Field */}
                        <div className="flex flex-col gap-1 w-20">
                          <label className="text-[9px] uppercase font-black text-slate-400 tracking-wider">Qty</label>
                          <input
                            type="number"
                            min="1"
                            max="99"
                            value={item.quantity}
                            onChange={(e) => {
                              const newQty = e.target.value;
                              setEditItemsList(prev => prev.map((it, idx) => idx === index ? { ...it, quantity: newQty } : it));
                            }}
                            className="w-full text-xs p-2 border rounded-xl bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-bakery-500 shadow-inner"
                          />
                        </div>

                        {/* Price Override Field */}
                        <div className="flex flex-col gap-1 w-28">
                          <label className="text-[9px] uppercase font-black text-slate-400 tracking-wider flex items-center gap-0.5">
                            <Tag size={9} /> Override Price (€)
                          </label>
                          <input
                            type="text"
                            placeholder={`€${basePrice.toFixed(2)}`}
                            value={item.priceOverride}
                            onChange={(e) => {
                              const inputVal = e.target.value;
                              // Allow decimals and clear
                              if (inputVal === '' || /^\d*\.?\d*$/.test(inputVal)) {
                                setEditItemsList(prev => prev.map((it, idx) => idx === index ? { ...it, priceOverride: inputVal } : it));
                              }
                            }}
                            className="w-full text-xs p-2 border rounded-xl bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-bakery-500 shadow-inner"
                          />
                        </div>

                        {/* Subtotal */}
                        <div className="flex flex-col gap-1 w-20 text-right">
                          <label className="text-[9px] uppercase font-black text-slate-400 tracking-wider">Subtotal</label>
                          <span className="text-xs font-black text-slate-800 dark:text-slate-100 font-mono py-2">
                            €{subtotal.toFixed(2)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="shrink-0 bg-slate-50 dark:bg-slate-950/60 p-6 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between flex-wrap gap-4">
              <div className="text-left">
                <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Live Calculated Total</span>
                <span className="text-xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
                  €{editItemsList.reduce((acc, item) => {
                    const basePrice = item.productVariant?.price || 0;
                    const qty = parseInt(item.quantity, 10) || 0;
                    const overrideVal = item.priceOverride !== '' ? parseFloat(item.priceOverride) : null;
                    const finalPrice = overrideVal !== null ? overrideVal : basePrice;
                    const coupon = item.couponApplied || 0;
                    return acc + finalPrice * Math.max(0, qty - coupon);
                  }, 0).toFixed(2)}
                </span>
              </div>

              <div className="flex gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setEditingOrder(null)}
                  disabled={isSavingEdit}
                  className="py-2.5 px-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-extrabold text-[11px] text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-850 transition"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isSavingEdit}
                  onClick={async () => {
                    // Validation
                    const hasInvalidQty = editItemsList.some(item => {
                      const q = parseInt(item.quantity, 10);
                      return isNaN(q) || q < 1;
                    });
                    if (hasInvalidQty) {
                      setEditError('All quantities must be positive numbers of at least 1.');
                      return;
                    }

                    setIsSavingEdit(true);
                    setEditError('');
                    try {
                      const mappedItems = editItemsList.map(item => ({
                        id: item.id,
                        quantity: parseInt(item.quantity, 10),
                        priceOverride: item.priceOverride !== '' ? parseFloat(item.priceOverride) : null
                      }));

                      const res = await handleUpdateOrderItems(editingOrder.id, mappedItems);
                      if (res && res.error) {
                        setEditError(res.error);
                      } else {
                        setEditingOrder(null);
                      }
                    } catch (err) {
                      console.error(err);
                      setEditError(err.message || 'Failed to update order items and prices.');
                    } finally {
                      setIsSavingEdit(false);
                    }
                  }}
                  className="py-2.5 px-5 rounded-xl bg-gradient-to-r from-bakery-500 to-bakery-600 text-white font-black text-[11px] uppercase tracking-wider shadow shadow-bakery-500/20 hover:scale-[1.02] active:scale-95 transition disabled:opacity-50 flex items-center gap-1.5"
                >
                  {isSavingEdit ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Check size={12} />
                      Save Changes
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

    </div>
  );
}
