import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import { useToast } from '../context/ToastContext';
import Topbar from '../components/Topbar';
import {
  Key,
  Calendar,
  CheckCircle,
  X,
  Loader2,
  AlertCircle,
  ChevronRight,
  Pencil,
  Trash2,
  IndianRupee,
  CreditCard,
  AlertTriangle,
  BadgeCheck,
  Plus,
} from 'lucide-react';

// ─── Payment helper ──────────────────────────────────────────────────────────
// Returns how many billing months have elapsed since the lease started.
// Month 1 starts on handoverDate. Each subsequent calendar month adds 1.
const getPaymentInfo = (alloc) => {
  const start = new Date(alloc.handoverDate);
  const end = alloc.actualReturnDate ? new Date(alloc.actualReturnDate) : new Date();
  // Full calendar months elapsed (counting the start month itself as month 1)
  const monthsElapsed =
    (end.getFullYear() - start.getFullYear()) * 12 +
    (end.getMonth() - start.getMonth()) +
    1;
  const monthsPaid = alloc.monthsPaid || 0;
  const monthsPending = Math.max(0, monthsElapsed - monthsPaid);
  return { monthsElapsed, monthsPaid, monthsPending, isPaymentDue: monthsPending > 0 };
};
// ─────────────────────────────────────────────────────────────────────────────

const Leases = () => {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [stateFilter, setStateFilter] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);

  // Reset page on filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, statusFilter, stateFilter]);

  // Fetch Clients (for location/state filtering)
  const { data: clients } = useQuery({
    queryKey: ['clients', 'all'],
    queryFn: async () => {
      const response = await api.get('/clients', {
        params: { all: 'true' },
      });
      return response.data;
    },
  });

  // Modals
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedAllocation, setSelectedAllocation] = useState(null);

  const [returnDetails, setReturnDetails] = useState({ returnCondition: 'Excellent', notes: '' });
  const [editForm, setEditForm] = useState({
    expectedReturnDate: '',
    rentalPrice: '',
    safetyDeposit: '',
    monthsPaid: 0,
    notes: '',
  });
  const [formError, setFormError] = useState(null);

  // ── Queries ────────────────────────────────────────────────────────────────
  const { data: allocationsData, isLoading } = useQuery({
    queryKey: ['allocations', searchQuery, statusFilter, stateFilter, currentPage],
    queryFn: async () => {
      const response = await api.get('/allocations', {
        params: {
          search: searchQuery,
          status: statusFilter,
          state: stateFilter === 'All' ? undefined : stateFilter,
          page: currentPage,
          limit: 8,
        },
      });
      return response.data;
    },
  });

  const allocations = allocationsData?.data || [];

  // ── Mutations ──────────────────────────────────────────────────────────────
  const returnMutation = useMutation({
    mutationFn: async (data) => {
      const response = await api.post(`/allocations/${selectedAllocation.id}/return`, data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['allocations']);
      queryClient.invalidateQueries(['dashboardStats']);
      setShowReturnModal(false);
      setSelectedAllocation(null);
      setReturnDetails({ returnCondition: 'Excellent', notes: '' });
      setFormError(null);
      showToast('Asset Returned', 'The lease has been closed and the asset is back in inventory.', 'success');
    },
    onError: (err) => {
      setFormError(err.response?.data?.message || 'Error processing return.');
      showToast('Return Failed', err.response?.data?.message || 'Error processing return.', 'error');
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data) => {
      const response = await api.put(`/allocations/${selectedAllocation.id}`, data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['allocations']);
      setShowEditModal(false);
      setSelectedAllocation(null);
      setFormError(null);
      showToast('Lease Updated', 'Lease details were successfully saved.', 'success');
    },
    onError: (err) => {
      setFormError(err.response?.data?.message || 'Error updating lease.');
      showToast('Update Failed', err.response?.data?.message || 'Error updating lease.', 'error');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      const response = await api.delete(`/allocations/${selectedAllocation.id}`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['allocations']);
      queryClient.invalidateQueries(['dashboardStats']);
      setShowDeleteModal(false);
      setSelectedAllocation(null);
      showToast('Lease Deleted', 'The lease record has been permanently removed.', 'success');
    },
    onError: (err) => {
      showToast('Delete Failed', err.response?.data?.message || 'Error deleting lease.', 'error');
    },
  });

  // Quick "+1 Month Paid" mutation — no modal needed
  const markPaidMutation = useMutation({
    mutationFn: async ({ alloc }) => {
      const response = await api.put(`/allocations/${alloc.id}`, {
        monthsPaid: (alloc.monthsPaid || 0) + 1,
      });
      return response.data;
    },
    onSuccess: (_, { alloc }) => {
      queryClient.invalidateQueries(['allocations']);
      showToast(
        'Payment Recorded',
        `Month ${(alloc.monthsPaid || 0) + 1} marked as paid for ${alloc.client?.name}.`,
        'success'
      );
    },
    onError: (err) => {
      showToast('Update Failed', err.response?.data?.message || 'Error updating payment.', 'error');
    },
  });

  // ── Handlers ───────────────────────────────────────────────────────────────
  const handleReturnSubmit = (e) => {
    e.preventDefault();
    setFormError(null);
    returnMutation.mutate(returnDetails);
  };

  const handleEditClick = (alloc) => {
    setSelectedAllocation(alloc);
    setEditForm({
      expectedReturnDate: alloc.expectedReturnDate ? alloc.expectedReturnDate.split('T')[0] : '',
      rentalPrice: alloc.rentalPrice !== null && alloc.rentalPrice !== undefined ? alloc.rentalPrice : '',
      safetyDeposit: alloc.safetyDeposit !== null && alloc.safetyDeposit !== undefined ? alloc.safetyDeposit : '',
      monthsPaid: alloc.monthsPaid || 0,
      notes: alloc.notes || '',
    });
    setFormError(null);
    setShowEditModal(true);
  };

  const handleEditSubmit = (e) => {
    e.preventDefault();
    setFormError(null);
    updateMutation.mutate(editForm);
  };

  const handleDeleteClick = (alloc) => {
    setSelectedAllocation(alloc);
    setShowDeleteModal(true);
  };

  // ── Derived data ───────────────────────────────────────────────────────────
  const allStates = clients
    ? ['All', ...new Set(clients.map((c) => c.state).filter(Boolean))]
    : ['All'];

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="flex-1 flex flex-col pb-8">
      <Topbar title="Leases & Allocations" searchQuery={searchQuery} setSearchQuery={setSearchQuery} />

      <div className="px-8 mt-6 space-y-6">
        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 bg-white border border-border-main rounded-lg px-3 py-1.5 shadow-sm text-xs font-semibold text-text-main">
            <span className="text-text-muted">Lease Status:</span>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="focus:outline-none cursor-pointer font-bold">
              <option value="All">All Leases</option>
              <option value="Active">Active Leases</option>
              <option value="Returned">Returned Leases</option>
              <option value="Overdue">Overdue Leases</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 bg-white border border-border-main rounded-lg px-3 py-1.5 shadow-sm text-xs font-semibold text-text-main">
            <span className="text-text-muted">Location / State:</span>
            <select value={stateFilter} onChange={(e) => setStateFilter(e.target.value)} className="focus:outline-none cursor-pointer font-bold">
              {allStates.map((st) => <option key={st} value={st}>{st}</option>)}
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white border border-border-main rounded-xl shadow-sm flex flex-col">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-neutral-bg border-b border-border-main">
                  <th className="px-6 py-3 text-xs font-semibold text-text-muted">Client / Tenant</th>
                  <th className="px-6 py-3 text-xs font-semibold text-text-muted">Asset Details</th>
                  <th className="px-6 py-3 text-xs font-semibold text-text-muted">Lease Period</th>
                  <th className="px-6 py-3 text-xs font-semibold text-text-muted">Payment Status</th>
                  <th className="px-6 py-3 text-xs font-semibold text-text-muted">Status</th>
                  <th className="px-6 py-3 text-xs font-semibold text-text-muted text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-main">
                {isLoading ? (
                  <tr>
                    <td colSpan="6" className="px-6 py-12 text-center text-xs text-text-muted">
                      <div className="flex justify-center items-center gap-2">
                        <Loader2 size={16} className="animate-spin text-primary" />
                        <span>Loading lease transactions...</span>
                      </div>
                    </td>
                  </tr>
                ) : allocations.length > 0 ? (
                  allocations.map((alloc) => {
                    const isOverdue = !alloc.actualReturnDate && alloc.expectedReturnDate && new Date(alloc.expectedReturnDate) < new Date();
                    const statusText = alloc.actualReturnDate ? 'Returned' : isOverdue ? 'Overdue' : 'Active';
                    const payInfo = getPaymentInfo(alloc);

                    const leaseBadgeColors = {
                      Returned: 'bg-success-light text-success border-success',
                      Overdue: 'bg-danger-light text-danger border-danger',
                      Active: 'bg-primary-light text-primary border-primary',
                    };

                    return (
                      <tr key={alloc.id} className="hover:bg-neutral-bg transition-colors duration-150 text-xs">
                        {/* Client */}
                        <td className="px-6 py-3">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full bg-primary-light text-primary font-bold flex items-center justify-center shrink-0">
                              {alloc.client?.name.slice(0, 2).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <Link to={`/clients/${alloc.client?.id}`} className="font-semibold text-primary hover:underline leading-tight block truncate">
                                {alloc.client?.name}
                              </Link>
                              <span className="text-[10px] text-text-muted block">{alloc.client?.city}, {alloc.client?.state}</span>
                              {alloc.client?.email && (
                                <a href={`mailto:${alloc.client.email}`} className="text-[10px] text-text-muted hover:text-primary truncate block max-w-[160px]" title={alloc.client.email}>
                                  {alloc.client.email}
                                </a>
                              )}
                              {alloc.client?.phone && (
                                <a href={`tel:${alloc.client.phone}`} className="text-[10px] text-text-muted hover:text-primary block font-mono">
                                  {alloc.client.phone}
                                </a>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Asset */}
                        <td className="px-6 py-3">
                          <div className="min-w-0">
                            <Link to={`/assets/${alloc.asset?.id}`} className="font-bold text-primary hover:underline leading-tight block">
                              {alloc.asset?.brand} {alloc.asset?.model}
                            </Link>
                            {alloc.asset?.category?.name && (
                              <span className="inline-block mt-0.5 mb-0.5 px-1.5 py-0.5 text-[9px] font-bold rounded bg-neutral-bg text-text-muted border border-border-main">
                                {alloc.asset.category.name}
                              </span>
                            )}
                            <p className="text-[10px] text-text-muted font-mono">S/N: {alloc.asset?.serialNumber}</p>
                            {alloc.asset?.macAddress && (
                              <p className="text-[10px] text-text-muted font-mono">MAC: {alloc.asset.macAddress}</p>
                            )}
                          </div>
                        </td>

                        {/* Lease Period */}
                        <td className="px-6 py-3 text-text-main">
                          <div className="flex flex-col gap-0.5">
                            <div className="flex items-center gap-1.5 font-medium">
                              <Calendar size={12} className="text-text-muted shrink-0" />
                              <span>
                                {new Date(alloc.handoverDate).toLocaleDateString()} -{' '}
                                {alloc.expectedReturnDate
                                  ? new Date(alloc.expectedReturnDate).toLocaleDateString()
                                  : <span className="italic text-text-muted">Indefinite</span>}
                              </span>
                            </div>
                            <span className="text-[10px] text-text-muted font-semibold pl-4">
                              {(() => {
                                const start = new Date(alloc.handoverDate);
                                const end = alloc.actualReturnDate
                                  ? new Date(alloc.actualReturnDate)
                                  : alloc.expectedReturnDate ? new Date(alloc.expectedReturnDate) : null;
                                if (!end) {
                                  const days = Math.ceil((new Date() - start) / 86400000);
                                  return `Ongoing (${Math.max(0, days)} days active)`;
                                }
                                const days = Math.ceil((end - start) / 86400000);
                                if (days < 0) return '0 days';
                                return days >= 30
                                  ? `${(days / 30).toFixed(1)} months (${days} days)`
                                  : `${days} days`;
                              })()}
                            </span>
                          </div>
                        </td>

                        {/* Payment Status */}
                        <td className="px-6 py-3">
                          {payInfo ? (
                            <div className="flex flex-col gap-1">
                              {/* Months Paid */}
                              <div className="flex items-center gap-1.5">
                                <BadgeCheck size={12} className="text-success shrink-0" />
                                <span className="text-[11px] font-semibold text-text-main">
                                  {payInfo.monthsPaid} month{payInfo.monthsPaid !== 1 ? 's' : ''} paid
                                </span>
                              </div>
                              {/* Months Pending */}
                              {payInfo.monthsPending > 0 ? (
                                <div className="flex items-center gap-1.5">
                                  <AlertTriangle size={12} className="text-warning shrink-0" />
                                  <span className="text-[11px] font-semibold text-warning">
                                    {payInfo.monthsPending} month{payInfo.monthsPending !== 1 ? 's' : ''} pending
                                  </span>
                                </div>
                              ) : (
                                <div className="flex items-center gap-1.5">
                                  <CheckCircle size={12} className="text-success shrink-0" />
                                  <span className="text-[11px] font-semibold text-success">Paid up to date</span>
                                </div>
                              )}
                              {/* MRC */}
                              {alloc.rentalPrice && (
                                <div className="flex items-center gap-1 text-[10px] text-text-muted">
                                  <IndianRupee size={9} />
                                  <span>{parseFloat(alloc.rentalPrice).toLocaleString()} / month</span>
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-[10px] text-text-muted italic">—</span>
                          )}
                        </td>

                        {/* Lease Status */}
                        <td className="px-6 py-3">
                          <div className="flex flex-col gap-1.5">
                            <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full border border-opacity-20 self-start ${leaseBadgeColors[statusText]}`}>
                              {statusText}
                            </span>
                            {payInfo?.isPaymentDue && (
                              <span className="px-2 py-0.5 text-[10px] font-bold rounded-full border border-opacity-20 bg-warning-light text-warning border-warning self-start whitespace-nowrap">
                                Payment Due
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Actions */}
                        <td className="px-6 py-3">
                          <div className="flex items-center justify-end gap-1.5 flex-wrap">
                            {/* Quick: Mark 1 Month Paid */}
                            {payInfo?.isPaymentDue && (
                              <button
                                onClick={() => markPaidMutation.mutate({ alloc })}
                                disabled={markPaidMutation.isLoading}
                                title={`Mark month ${payInfo.monthsPaid + 1} as paid`}
                                className="flex items-center gap-1 px-2 py-1 bg-success-light hover:bg-opacity-80 text-success border border-success border-opacity-30 rounded-md text-[10px] font-bold transition-colors cursor-pointer disabled:opacity-60"
                              >
                                <Plus size={10} />
                                <span>Mark Paid</span>
                              </button>
                            )}

                            {/* Edit */}
                            <button
                              onClick={() => handleEditClick(alloc)}
                              title="Edit Lease"
                              className="p-1.5 text-text-muted hover:text-primary hover:bg-primary-light rounded-lg transition-colors cursor-pointer"
                            >
                              <Pencil size={13} />
                            </button>

                            {/* Delete */}
                            <button
                              onClick={() => handleDeleteClick(alloc)}
                              title="Delete Lease"
                              className="p-1.5 text-text-muted hover:text-danger hover:bg-danger-light rounded-lg transition-colors cursor-pointer"
                            >
                              <Trash2 size={13} />
                            </button>

                            {/* Log Return / Details */}
                            {statusText !== 'Returned' ? (
                              <button
                                onClick={() => { setSelectedAllocation(alloc); setShowReturnModal(true); }}
                                className="px-2.5 py-1 bg-danger-light hover:bg-opacity-80 text-danger border border-danger border-opacity-20 rounded-md text-[10px] font-bold transition-colors cursor-pointer"
                              >
                                Log Return
                              </button>
                            ) : (
                              <Link
                                to={`/assets/${alloc.asset?.id}`}
                                className="inline-flex items-center gap-0.5 text-[10px] text-primary font-bold hover:underline"
                              >
                                <span>Details</span>
                                <ChevronRight size={10} />
                              </Link>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="6" className="px-6 py-12 text-center text-xs text-text-muted">
                      No lease transactions found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          {allocationsData?.pagination && (
            <div className="px-6 py-4 border-t border-border-main flex items-center justify-between bg-neutral-bg/35 text-xs font-semibold text-text-muted">
              <div>
                Showing Page{" "}
                <span className="text-text-main font-bold">
                  {allocationsData.pagination.currentPage}
                </span>{" "}
                of{" "}
                <span className="text-text-main font-bold">
                  {allocationsData.pagination.totalPages || 1}
                </span>{" "}
                ({" "}
                <span className="text-text-main font-bold">
                  {allocationsData.pagination.totalItems}
                </span>{" "}
                items total)
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                  className="px-2.5 py-1.5 border border-border-main rounded-lg bg-white text-text-main hover:bg-neutral-bg disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  Previous
                </button>
                {Array.from(
                  { length: allocationsData.pagination.totalPages || 1 },
                  (_, idx) => {
                    const pNum = idx + 1;
                    return (
                      <button
                        key={pNum}
                        type="button"
                        onClick={() => setCurrentPage(pNum)}
                        className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors cursor-pointer ${
                          currentPage === pNum
                            ? "bg-primary border-primary text-white"
                            : "bg-white border-border-main text-text-main hover:bg-neutral-bg"
                        }`}
                      >
                        {pNum}
                      </button>
                    );
                  }
                )}
                <button
                  type="button"
                  disabled={
                    currentPage === allocationsData.pagination.totalPages ||
                    allocationsData.pagination.totalPages === 0
                  }
                  onClick={() =>
                    setCurrentPage((prev) =>
                      Math.min(prev + 1, allocationsData.pagination.totalPages)
                    )
                  }
                  className="px-2.5 py-1.5 border border-border-main rounded-lg bg-white text-text-main hover:bg-neutral-bg disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Modal: Process Return ──────────────────────────────────────────── */}
      {showReturnModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white border border-border-main rounded-2xl w-full max-w-md shadow-2xl flex flex-col">
            <div className="p-6 border-b border-border-main flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-text-main">Log Return Checkout</h2>
                <p className="text-[10px] text-text-muted mt-0.5">
                  Client: <strong className="text-text-main">{selectedAllocation?.client?.name}</strong> | Asset:{' '}
                  <strong className="text-text-main">{selectedAllocation?.asset?.brand} {selectedAllocation?.asset?.model}</strong>
                </p>
              </div>
              <button
                onClick={() => { setShowReturnModal(false); setSelectedAllocation(null); setReturnDetails({ returnCondition: 'Excellent', notes: '' }); }}
                className="p-1.5 text-text-muted hover:bg-neutral-bg rounded-lg transition-colors"
              >
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleReturnSubmit} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 bg-danger-light border border-danger border-opacity-20 rounded-xl text-xs font-semibold text-danger flex items-center gap-2">
                  <AlertCircle size={14} /><span>{formError}</span>
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-text-muted mb-1">Return Condition <span className="text-danger">*</span></label>
                <select
                  value={returnDetails.returnCondition}
                  onChange={(e) => setReturnDetails({ ...returnDetails, returnCondition: e.target.value })}
                  className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                >
                  <option value="Excellent">Excellent (Same as handover)</option>
                  <option value="Good">Good (Minor normal wear)</option>
                  <option value="Fair">Fair (Scratch, battery degraded)</option>
                  <option value="Damaged">Damaged (Requires maintenance / repair)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-text-muted mb-1">Return Notes / Comments</label>
                <textarea
                  placeholder="Notes on return condition, check list details..."
                  value={returnDetails.notes}
                  onChange={(e) => setReturnDetails({ ...returnDetails, notes: e.target.value })}
                  rows="3"
                  className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                />
              </div>
              <div className="pt-2 flex items-center justify-end gap-3">
                <button type="button" onClick={() => { setShowReturnModal(false); setSelectedAllocation(null); setReturnDetails({ returnCondition: 'Excellent', notes: '' }); }} className="px-4 py-2 border border-border-main hover:bg-neutral-bg text-text-main rounded-lg text-xs font-semibold transition-colors cursor-pointer">Cancel</button>
                <button type="submit" disabled={returnMutation.isLoading} className="px-4 py-2 bg-primary hover:bg-primary-hover text-white rounded-lg text-xs font-semibold shadow-sm flex items-center gap-1.5 disabled:opacity-75 cursor-pointer">
                  {returnMutation.isLoading ? <><Loader2 size={12} className="animate-spin" /><span>Saving...</span></> : <span>Process Return</span>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Modal: Edit Lease ─────────────────────────────────────────────── */}
      {showEditModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white border border-border-main rounded-2xl w-full max-w-md shadow-2xl flex flex-col">
            <div className="p-6 border-b border-border-main flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-text-main">Edit Lease Details</h2>
                <p className="text-[10px] text-text-muted mt-0.5">
                  <strong className="text-text-main">{selectedAllocation?.client?.name}</strong> — {selectedAllocation?.asset?.brand} {selectedAllocation?.asset?.model}
                </p>
                {/* Payment summary inside the edit modal */}
                {selectedAllocation && (() => {
                  const p = getPaymentInfo(selectedAllocation);
                  if (!p) return null;
                  return (
                    <div className="mt-2 p-2 bg-neutral-bg rounded-lg flex items-center gap-4 text-[10px]">
                      <span className="text-text-muted">Months elapsed: <strong className="text-text-main">{p.monthsElapsed}</strong></span>
                      <span className="text-success font-semibold">{p.monthsPaid} paid</span>
                      {p.monthsPending > 0 && <span className="text-warning font-semibold">{p.monthsPending} pending</span>}
                    </div>
                  );
                })()}
              </div>
              <button onClick={() => { setShowEditModal(false); setSelectedAllocation(null); setFormError(null); }} className="p-1.5 text-text-muted hover:bg-neutral-bg rounded-lg transition-colors">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 bg-danger-light border border-danger border-opacity-20 rounded-xl text-xs font-semibold text-danger flex items-center gap-2">
                  <AlertCircle size={14} /><span>{formError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-text-muted mb-1">Expected Return Date</label>
                <input
                  type="date"
                  value={editForm.expectedReturnDate}
                  onChange={(e) => setEditForm({ ...editForm, expectedReturnDate: e.target.value })}
                  className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                />
                <p className="text-[10px] text-text-muted mt-1">Leave blank for an indefinite / open-ended lease.</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-text-muted mb-1 flex items-center gap-1"><IndianRupee size={10} />Negotiated MRC</label>
                  <input type="number" min="0" step="0.01" placeholder="Monthly rental" value={editForm.rentalPrice} onChange={(e) => setEditForm({ ...editForm, rentalPrice: e.target.value })} className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-text-muted mb-1 flex items-center gap-1"><IndianRupee size={10} />Safety Deposit</label>
                  <input type="number" min="0" step="0.01" placeholder="Deposit amount" value={editForm.safetyDeposit} onChange={(e) => setEditForm({ ...editForm, safetyDeposit: e.target.value })} className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-text-muted mb-1 flex items-center gap-1"><CreditCard size={10} />Months Paid</label>
                <input
                  type="number"
                  min="0"
                  value={editForm.monthsPaid}
                  onChange={(e) => setEditForm({ ...editForm, monthsPaid: e.target.value })}
                  className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                />
                {selectedAllocation && (() => {
                  const p = getPaymentInfo(selectedAllocation);
                  if (!p) return null;
                  const pending = Math.max(0, p.monthsElapsed - parseInt(editForm.monthsPaid || 0));
                  return (
                    <p className={`text-[10px] mt-1 font-semibold ${pending > 0 ? 'text-warning' : 'text-success'}`}>
                      {pending > 0 ? `${pending} month${pending !== 1 ? 's' : ''} will still be pending after save.` : '✓ Fully paid up to date.'}
                    </p>
                  );
                })()}
              </div>

              <div>
                <label className="block text-xs font-semibold text-text-muted mb-1">Lease Notes</label>
                <textarea placeholder="Any notes about this lease agreement..." value={editForm.notes} onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })} rows="3" className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary resize-none" />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button type="button" onClick={() => { setShowEditModal(false); setSelectedAllocation(null); setFormError(null); }} className="px-4 py-2 border border-border-main hover:bg-neutral-bg text-text-main rounded-lg text-xs font-semibold transition-colors cursor-pointer">Cancel</button>
                <button type="submit" disabled={updateMutation.isLoading} className="px-4 py-2 bg-primary hover:bg-primary-hover text-white rounded-lg text-xs font-semibold shadow-sm flex items-center gap-1.5 disabled:opacity-75 cursor-pointer">
                  {updateMutation.isLoading ? <><Loader2 size={12} className="animate-spin" /><span>Saving...</span></> : <span>Save Changes</span>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Modal: Confirm Delete ─────────────────────────────────────────── */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white border border-border-main rounded-2xl w-full max-w-sm shadow-2xl flex flex-col">
            <div className="p-6 border-b border-border-main flex items-center justify-between">
              <h2 className="text-sm font-bold text-text-main">Delete Lease Record</h2>
              <button onClick={() => { setShowDeleteModal(false); setSelectedAllocation(null); }} className="p-1.5 text-text-muted hover:bg-neutral-bg rounded-lg transition-colors"><X size={16} /></button>
            </div>
            <div className="p-6 space-y-4">
              <div className="p-4 bg-danger-light border border-danger border-opacity-20 rounded-xl">
                <p className="text-xs font-semibold text-danger">This action cannot be undone.</p>
                <p className="text-[11px] text-text-muted mt-1">
                  You are about to permanently delete the lease record for{' '}
                  <strong className="text-text-main">{selectedAllocation?.client?.name}</strong> — {selectedAllocation?.asset?.brand} {selectedAllocation?.asset?.model}.
                  {!selectedAllocation?.actualReturnDate && (
                    <span className="block mt-1 text-warning font-semibold">⚠ This is an active lease. The asset will be set back to Available.</span>
                  )}
                </p>
              </div>
              <div className="flex items-center justify-end gap-3">
                <button type="button" onClick={() => { setShowDeleteModal(false); setSelectedAllocation(null); }} className="px-4 py-2 border border-border-main hover:bg-neutral-bg text-text-main rounded-lg text-xs font-semibold transition-colors cursor-pointer">Cancel</button>
                <button type="button" onClick={() => deleteMutation.mutate()} disabled={deleteMutation.isLoading} className="px-4 py-2 bg-danger hover:opacity-90 text-white rounded-lg text-xs font-semibold shadow-sm flex items-center gap-1.5 disabled:opacity-75 cursor-pointer">
                  {deleteMutation.isLoading ? <><Loader2 size={12} className="animate-spin" /><span>Deleting...</span></> : <span>Delete Lease</span>}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Leases;
