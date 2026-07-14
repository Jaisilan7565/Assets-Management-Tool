import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import { useToast } from '../context/ToastContext';
import Topbar from '../components/Topbar';
import {
  Wrench,
  CheckCircle,
  Clock,
  IndianRupee,
  Loader2,
  AlertCircle,
  RefreshCw,
  Pencil,
  Trash2,
  Plus,
  X,
  Calendar,
  Settings,
} from 'lucide-react';

const Maintenance = () => {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  // Modals state
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedLog, setSelectedLog] = useState(null);

  const [editForm, setEditForm] = useState({
    actionType: 'Repair',
    details: '',
    cost: '',
    status: 'Pending',
    date: '',
  });

  const [formError, setFormError] = useState(null);

  // Fetch Maintenance Logs
  const { data: logs, isLoading, isError } = useQuery({
    queryKey: ['maintenanceLogs'],
    queryFn: async () => {
      const response = await api.get('/assets/maintenance/all');
      return response.data;
    },
  });

  // Mutation: Complete Repair (Quick Action)
  const completeMutation = useMutation({
    mutationFn: async (logId) => {
      const response = await api.put(`/assets/maintenance/${logId}/complete`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['maintenanceLogs']);
      queryClient.invalidateQueries(['assets']);
      queryClient.invalidateQueries(['dashboardStats']);
      showToast('Activity Completed', 'The maintenance activity has been resolved.', 'success');
    },
    onError: (err) => {
      showToast('Action Failed', err.response?.data?.message || 'Error completing activity.', 'error');
    },
  });

  // Mutation: Update Maintenance Log
  const updateLogMutation = useMutation({
    mutationFn: async (data) => {
      const response = await api.put(`/assets/maintenance/${selectedLog.id}`, data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['maintenanceLogs']);
      queryClient.invalidateQueries(['assets']);
      queryClient.invalidateQueries(['dashboardStats']);
      setShowEditModal(false);
      setSelectedLog(null);
      showToast('Activity Updated', 'Successfully saved maintenance details.', 'success');
    },
    onError: (err) => {
      setFormError(err.response?.data?.message || 'Error updating activity.');
      showToast('Update Failed', err.response?.data?.message || 'Error updating activity.', 'error');
    },
  });

  // Mutation: Delete Maintenance Log
  const deleteLogMutation = useMutation({
    mutationFn: async () => {
      const response = await api.delete(`/assets/maintenance/${selectedLog.id}`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['maintenanceLogs']);
      queryClient.invalidateQueries(['assets']);
      queryClient.invalidateQueries(['dashboardStats']);
      setShowDeleteModal(false);
      setSelectedLog(null);
      showToast('Activity Deleted', 'Successfully removed the maintenance record.', 'success');
    },
    onError: (err) => {
      showToast('Delete Failed', err.response?.data?.message || 'Error deleting record.', 'error');
    },
  });

  const handleEditClick = (log) => {
    setSelectedLog(log);
    setEditForm({
      actionType: log.actionType,
      details: log.details,
      cost: log.cost !== null && log.cost !== undefined ? log.cost : '',
      status: log.status,
      date: log.date ? log.date.split('T')[0] : '',
    });
    setFormError(null);
    setShowEditModal(true);
  };

  const handleEditSubmit = (e) => {
    e.preventDefault();
    setFormError(null);
    updateLogMutation.mutate(editForm);
  };

  // Calculate metrics
  const totalCost = logs
    ? logs.reduce((sum, log) => sum + parseFloat(log.cost || 0), 0)
    : 0;
  const pendingCount = logs
    ? logs.filter((log) => log.status === 'Pending').length
    : 0;

  // Filter logs locally
  const filteredLogs = logs?.filter((log) => {
    // Search filter (Serial, Brand, Model, Details)
    const matchesSearch =
      searchQuery === '' ||
      log.asset?.serialNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.asset?.brand.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.asset?.model.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.details.toLowerCase().includes(searchQuery.toLowerCase());

    // Status filter
    const matchesStatus =
      statusFilter === 'All' || log.status === statusFilter;

    return matchesSearch && matchesStatus;
  }) || [];

  return (
    <div className="flex-1 flex flex-col pb-8">
      <Topbar title="Maintenance & Upgrades" searchQuery={searchQuery} setSearchQuery={setSearchQuery} />

      <div className="px-8 mt-6 space-y-6">

        {/* KPI Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div className="bg-white border border-border-main p-5 rounded-xl shadow-sm flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-text-muted">Total Spend</span>
              <p className="text-2xl font-bold text-text-main">₹{totalCost.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
            </div>
            <div className="p-2.5 rounded-lg bg-success-light text-success">
              <IndianRupee size={20} />
            </div>
          </div>

          <div className="bg-white border border-border-main p-5 rounded-xl shadow-sm flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-text-muted">Pending Repairs</span>
              <p className="text-2xl font-bold text-text-main">{pendingCount} units</p>
            </div>
            <div className="p-2.5 rounded-lg bg-warning-light text-warning">
              <Clock size={20} />
            </div>
          </div>

          <div className="bg-white border border-border-main p-5 rounded-xl shadow-sm flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-text-muted">Filter Status</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="block text-xs font-bold text-text-main focus:outline-none cursor-pointer mt-1"
              >
                <option value="All">All Activities</option>
                <option value="Completed">Completed Only</option>
                <option value="Pending">Pending Only</option>
              </select>
            </div>
            <div className="p-2.5 rounded-lg bg-primary-light text-primary">
              <Wrench size={20} />
            </div>
          </div>
        </div>

        {/* Logs Table */}
        <div className="bg-white border border-border-main rounded-xl shadow-sm flex flex-col">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-neutral-bg border-b border-border-main">
                  <th className="px-6 py-3 text-xs font-semibold text-text-muted">Device / Serial</th>
                  <th className="px-6 py-3 text-xs font-semibold text-text-muted">Date</th>
                  <th className="px-6 py-3 text-xs font-semibold text-text-muted">Action Type</th>
                  <th className="px-6 py-3 text-xs font-semibold text-text-muted">Activity Details</th>
                  <th className="px-6 py-3 text-xs font-semibold text-text-muted">Cost</th>
                  <th className="px-6 py-3 text-xs font-semibold text-text-muted">Status</th>
                  <th className="px-6 py-3 text-xs font-semibold text-text-muted text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-main">
                {isLoading ? (
                  <tr>
                    <td colSpan="7" className="px-6 py-12 text-center text-xs text-text-muted">
                      <div className="flex justify-center items-center gap-2">
                        <Loader2 size={16} className="animate-spin text-primary" />
                        <span>Loading maintenance history...</span>
                      </div>
                    </td>
                  </tr>
                ) : filteredLogs.length > 0 ? (
                  filteredLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-neutral-bg transition-colors duration-150 text-xs">
                      <td className="px-6 py-3">
                        <div className="flex items-center gap-3">
                          {/* Image Box */}
                          <div className="w-10 h-10 rounded-lg border border-border-main bg-neutral-bg overflow-hidden flex items-center justify-center shrink-0">
                            {(() => {
                              const img = log.asset?.images?.find((i) => i.isPrimary) || log.asset?.images?.[0];
                              if (img?.imagePath) {
                                return (
                                  <img
                                    src={img.imagePath}
                                    alt="Asset"
                                    className="w-full h-full object-cover"
                                  />
                                );
                              }
                              return <Wrench size={16} className="text-text-muted opacity-60" />;
                            })()}
                          </div>
                          <div className="min-w-0">
                            {log.asset ? (
                              <>
                                <Link to={`/assets/${log.asset.id}`} className="font-bold text-primary hover:underline leading-tight block truncate">
                                  {log.asset.brand} {log.asset.model}
                                </Link>
                                <p className="text-[10px] text-text-muted font-mono mt-0.5">S/N: {log.asset.serialNumber}</p>
                              </>
                            ) : (
                              <span className="text-text-muted italic">Asset Deleted</span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-3 text-text-muted">
                        {new Date(log.date).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-3 font-semibold text-text-main">
                        {log.actionType}
                      </td>
                      <td className="px-6 py-3 text-text-main max-w-xs truncate" title={log.details}>
                        {log.details}
                      </td>
                      <td className="px-6 py-3 text-text-muted font-medium">
                        ₹{parseFloat(log.cost || 0).toFixed(2)}
                      </td>
                      <td className="px-6 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border border-opacity-20 ${
                          log.status === 'Completed' ? 'bg-success-light text-success border-success' : 'bg-warning-light text-warning border-warning'
                        }`}>
                          {log.status}
                        </span>
                      </td>
                      <td className="px-6 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Edit Log */}
                          <button
                            onClick={() => handleEditClick(log)}
                            title="Edit Activity"
                            className="p-1.5 text-text-muted hover:text-primary hover:bg-primary-light rounded-lg transition-colors cursor-pointer"
                          >
                            <Pencil size={13} />
                          </button>

                          {/* Delete Log */}
                          <button
                            onClick={() => { setSelectedLog(log); setShowDeleteModal(true); }}
                            title="Delete Activity Log"
                            className="p-1.5 text-text-muted hover:text-danger hover:bg-danger-light rounded-lg transition-colors cursor-pointer"
                          >
                            <Trash2 size={13} />
                          </button>

                          {/* Complete Task (Quick Resolve) */}
                          {log.status === 'Pending' ? (
                            <button
                              onClick={() => completeMutation.mutate(log.id)}
                              className="px-2.5 py-1 bg-success-light hover:bg-opacity-80 text-success border border-success border-opacity-20 rounded-md text-[10px] font-bold transition-colors cursor-pointer"
                            >
                              Resolve
                            </button>
                          ) : (
                            <span className="text-[10px] text-text-muted px-2.5 py-1 select-none">Resolved</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="7" className="px-6 py-12 text-center text-xs text-text-muted">
                      No maintenance logs found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Modal: Edit Activity Log */}
      {showEditModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white border border-border-main rounded-2xl w-full max-w-md shadow-2xl flex flex-col">
            <div className="p-6 border-b border-border-main flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg border border-border-main bg-neutral-bg overflow-hidden flex items-center justify-center shrink-0">
                  {(() => {
                    const img = selectedLog?.asset?.images?.find((i) => i.isPrimary) || selectedLog?.asset?.images?.[0];
                    if (img?.imagePath) {
                      return <img src={img.imagePath} alt="Asset" className="w-full h-full object-cover" />;
                    }
                    return <Wrench size={16} className="text-text-muted opacity-60" />;
                  })()}
                </div>
                <div>
                  <h2 className="text-sm font-bold text-text-main">Edit Maintenance Activity</h2>
                  <p className="text-[10px] text-text-muted mt-0.5">
                    Device: <strong className="text-text-main">{selectedLog?.asset?.brand} {selectedLog?.asset?.model}</strong> | S/N: <strong className="text-text-main font-mono">{selectedLog?.asset?.serialNumber}</strong>
                  </p>
                </div>
              </div>
              <button
                onClick={() => { setShowEditModal(false); setSelectedLog(null); setFormError(null); }}
                className="p-1.5 text-text-muted hover:bg-neutral-bg rounded-lg transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              {formError && (
                <div className="p-3 bg-danger-light border border-danger border-opacity-20 rounded-xl text-xs font-semibold text-danger flex items-center gap-2">
                  <AlertCircle size={14} />
                  <span>{formError}</span>
                </div>
              )}

              {/* Grid: Type & Status */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-text-muted mb-1">Action Type <span className="text-danger">*</span></label>
                  <select
                    value={editForm.actionType}
                    onChange={(e) => setEditForm({ ...editForm, actionType: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                  >
                    <option value="Repair">Repair</option>
                    <option value="Upgrade">Upgrade</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-text-muted mb-1">Status <span className="text-danger">*</span></label>
                  <select
                    value={editForm.status}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                  >
                    <option value="Pending">Pending (Keeps Asset In Repair)</option>
                    <option value="Completed">Completed (Releases Asset to Available)</option>
                  </select>
                </div>
              </div>

              {/* Grid: Cost & Date */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-text-muted mb-1 flex items-center gap-0.5">
                    <IndianRupee size={11} />
                    <span>Cost Spent</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    value={editForm.cost}
                    onChange={(e) => setEditForm({ ...editForm, cost: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-text-muted mb-1 flex items-center gap-0.5">
                    <Calendar size={11} />
                    <span>Activity Date</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={editForm.date}
                    onChange={(e) => setEditForm({ ...editForm, date: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              {/* Activity Details */}
              <div>
                <label className="block text-xs font-semibold text-text-muted mb-1">Activity Details <span className="text-danger">*</span></label>
                <textarea
                  required
                  placeholder="Describe repair logs, upgraded specs, issues found..."
                  value={editForm.details}
                  onChange={(e) => setEditForm({ ...editForm, details: e.target.value })}
                  rows="3"
                  className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary resize-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => { setShowEditModal(false); setSelectedLog(null); setFormError(null); }}
                  className="px-4 py-2 border border-border-main hover:bg-neutral-bg text-text-main rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updateLogMutation.isLoading}
                  className="px-4 py-2 bg-primary hover:bg-primary-hover text-white rounded-lg text-xs font-semibold shadow-sm flex items-center gap-1.5 disabled:opacity-75 cursor-pointer"
                >
                  {updateLogMutation.isLoading ? (
                    <><Loader2 size={12} className="animate-spin" /><span>Saving...</span></>
                  ) : (
                    <span>Save Changes</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Confirm Delete */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white border border-border-main rounded-2xl w-full max-w-sm shadow-2xl flex flex-col">
            <div className="p-6 border-b border-border-main flex items-center justify-between">
              <h2 className="text-sm font-bold text-text-main">Delete Activity Log</h2>
              <button
                onClick={() => { setShowDeleteModal(false); setSelectedLog(null); }}
                className="p-1.5 text-text-muted hover:bg-neutral-bg rounded-lg transition-colors"
              >
                <X size={16} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="p-4 bg-danger-light border border-danger border-opacity-20 rounded-xl">
                <p className="text-xs font-semibold text-danger">This action cannot be undone.</p>
                <p className="text-[11px] text-text-muted mt-1">
                  You are about to permanently delete the maintenance log for{' '}
                  <strong className="text-text-main">{selectedLog?.asset?.brand} {selectedLog?.asset?.model}</strong> (S/N: {selectedLog?.asset?.serialNumber}).
                  {selectedLog?.status === 'Pending' && (
                    <span className="block mt-1 text-warning font-semibold">⚠ This is a pending repair log. If deleted, and there are no other pending logs, the asset status will automatically revert to Available.</span>
                  )}
                </p>
              </div>
              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => { setShowDeleteModal(false); setSelectedLog(null); }}
                  className="px-4 py-2 border border-border-main hover:bg-neutral-bg text-text-main rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => deleteLogMutation.mutate()}
                  disabled={deleteLogMutation.isLoading}
                  className="px-4 py-2 bg-danger hover:opacity-90 text-white rounded-lg text-xs font-semibold shadow-sm focus:outline-none transition-colors duration-200 flex items-center gap-1.5 disabled:opacity-75 cursor-pointer"
                >
                  {deleteLogMutation.isLoading ? (
                    <><Loader2 size={12} className="animate-spin" /><span>Deleting...</span></>
                  ) : (
                    <span>Delete Record</span>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Maintenance;
