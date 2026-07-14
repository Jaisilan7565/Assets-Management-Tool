import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../utils/api';
import { useToast } from '../context/ToastContext';
import Topbar from '../components/Topbar';
import {
  Users,
  Mail,
  Phone,
  MapPin,
  ArrowLeft,
  Loader2,
  AlertCircle,
  Building,
  User,
  Globe,
  Tag,
  FileText,
  Calendar,
  Layers,
  IndianRupee,
  ShieldAlert,
  Pencil,
  X
} from 'lucide-react';

const CLIENT_TYPE_SPECS = {
  Company: [
    { key: 'gstin', label: 'GSTIN / Tax ID', placeholder: 'e.g. 22AAAAA0000A1Z5' },
    { key: 'website', label: 'Company Website', placeholder: 'e.g. www.acme.com' },
    { key: 'industry', label: 'Industry Sector', placeholder: 'e.g. Software, Finance, Logistics' }
  ],
  Person: [
    { key: 'nationalId', label: 'PAN / National ID Number', placeholder: 'e.g. ABCDE1234F' },
    { key: 'alternatePhone', label: 'Alternate Phone Number', placeholder: 'e.g. +91 9876543210' },
    { key: 'designation', label: 'Designation / Profession', placeholder: 'e.g. Consultant, Freelancer' }
  ]
};

const ClientDetail = () => {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [formError, setFormError] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editClient, setEditClient] = useState({
    name: '',
    clientType: 'Company',
    contactName: '',
    email: '',
    phone: '',
    streetAddress: '',
    city: '',
    state: '',
    zipCode: '',
  });
  const [editSpecFields, setEditSpecFields] = useState({
    gstin: '',
    website: '',
    industry: '',
    nationalId: '',
    alternatePhone: '',
    designation: '',
  });

  const { data: client, isLoading, isError } = useQuery({
    queryKey: ['clientDetail', id],
    queryFn: async () => {
      const response = await api.get(`/clients/${id}`);
      return response.data;
    },
  });

  const updateClientMutation = useMutation({
    mutationFn: async (data) => {
      const response = await api.put(`/clients/${id}`, data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['clientDetail', id]);
      queryClient.invalidateQueries(['clients']);
      setShowEditModal(false);
      showToast("Profile Updated", "Changes to client profile were successfully saved.", "success");
    },
    onError: (err) => {
      setFormError(err.response?.data?.message || 'Error updating client.');
      showToast("Update Failed", err.response?.data?.message || 'Error updating client.', "error");
    },
  });

  // Allocation Edit States
  const [showEditAllocModal, setShowEditAllocModal] = useState(false);
  const [selectedAlloc, setSelectedAlloc] = useState(null);
  const [editAllocForm, setEditAllocForm] = useState({
    expectedReturnDate: "",
    rentalPrice: "",
    safetyDeposit: "",
    monthsPaid: 0,
    notes: "",
  });

  const updateAllocMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      const response = await api.put(`/allocations/${id}`, data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['clientDetail', id]);
      setShowEditAllocModal(false);
      setSelectedAlloc(null);
      showToast("Lease Updated", "Pricing and payment milestones updated successfully.", "success");
    },
    onError: (err) => {
      showToast("Update Failed", err.response?.data?.message || 'Error updating lease details.', "error");
    },
  });

  const handleEditAllocClick = (alloc) => {
    setSelectedAlloc(alloc);
    setEditAllocForm({
      expectedReturnDate: alloc.expectedReturnDate ? alloc.expectedReturnDate.split('T')[0] : "",
      rentalPrice: alloc.rentalPrice !== null && alloc.rentalPrice !== undefined ? alloc.rentalPrice : (alloc.asset?.rentalPrice || ""),
      safetyDeposit: alloc.safetyDeposit !== null && alloc.safetyDeposit !== undefined ? alloc.safetyDeposit : (alloc.asset?.safetyDeposit || ""),
      monthsPaid: alloc.monthsPaid || 0,
      notes: alloc.notes || "",
    });
    setShowEditAllocModal(true);
  };

  const handleEditAllocSubmit = (e) => {
    e.preventDefault();
    updateAllocMutation.mutate({
      id: selectedAlloc.id,
      data: editAllocForm,
    });
  };

  const handleEditClick = (client) => {
    setEditClient({
      name: client.name || '',
      clientType: client.clientType || 'Company',
      contactName: client.contactName || '',
      email: client.email || '',
      phone: client.phone || '',
      streetAddress: client.streetAddress || '',
      city: client.city || '',
      state: client.state || '',
      zipCode: client.zipCode || '',
    });

    const specs = client.specifications || {};
    setEditSpecFields({
      gstin: specs.gstin || '',
      website: specs.website || '',
      industry: specs.industry || '',
      nationalId: specs.nationalId || '',
      alternatePhone: specs.alternatePhone || '',
      designation: specs.designation || '',
    });

    setFormError(null);
    setShowEditModal(true);
  };

  const handleEditSubmit = (e) => {
    e.preventDefault();
    setFormError(null);

    if (!editClient.name || !editClient.email || !editClient.phone || !editClient.streetAddress || !editClient.city || !editClient.state || !editClient.zipCode) {
      setFormError('Please fill in all required fields.');
      return;
    }

    updateClientMutation.mutate({
      ...editClient,
      specifications: editSpecFields,
    });
  };

  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col">
        <Topbar title="Loading Client details..." />
        <div className="flex-1 flex items-center justify-center">
          <Loader2 size={36} className="animate-spin text-primary" />
        </div>
      </div>
    );
  }

  if (isError || !client) {
    return (
      <div className="flex-1 flex flex-col">
        <Topbar title="Error" />
        <div className="flex-1 p-8 flex items-center justify-center">
          <div className="bg-danger-light border border-danger border-opacity-15 p-6 rounded-xl max-w-md flex flex-col items-center gap-3 text-center">
            <AlertCircle size={32} className="text-danger" />
            <h3 className="font-bold text-text-main">Client Profile Not Found</h3>
            <p className="text-xs text-text-muted">
              The client record you are trying to view does not exist or may have been deleted.
            </p>
            <Link
              to="/clients"
              className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
            >
              <ArrowLeft size={14} />
              <span>Back to Client Directory</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const allocations = client.allocations || [];
  const activeRentals = allocations.filter((a) => !a.actualReturnDate);
  const totalRented = allocations.length;
  
  // Calculate active Monthly Recurring Charges (MRC)
  const activeMrc = activeRentals.reduce((sum, a) => {
    const rate = a.rentalPrice !== null && a.rentalPrice !== undefined ? a.rentalPrice : (a.asset?.rentalPrice || 0);
    return sum + parseFloat(rate);
  }, 0);

  return (
    <div className="flex-1 flex flex-col pb-8">
      <Topbar
        title={`Client Detail: ${client.name}`}
        backPath="/clients"
        backLabel="Back to Client Directory"
      />

      <div className="px-8 mt-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          
          {/* Left / Main Details Column (2/3 width) */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* General Info Card */}
            <div className="bg-white border border-border-main rounded-xl p-6 shadow-sm">
              <div className="flex items-center justify-between border-b border-border-main pb-4 mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                    {client.clientType === 'Company' ? <Building size={20} /> : <User size={20} />}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-text-main">{client.name}</h3>
                    <span className="text-[9px] font-bold text-text-muted uppercase tracking-wider">
                      {client.clientType} Profile
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => handleEditClick(client)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-neutral-bg hover:bg-border-main text-text-main border border-border-main rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Pencil size={12} />
                  <span>Edit Profile</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="py-2 border-b border-neutral-bg text-xs flex flex-col">
                  <span className="text-text-muted font-medium mb-0.5">Contact Person</span>
                  <span className="text-text-main font-semibold">{client.contactName || 'N/A'}</span>
                </div>
                
                <div className="py-2 border-b border-neutral-bg text-xs flex flex-col">
                  <span className="text-text-muted font-medium mb-0.5">Email Address</span>
                  <div className="flex items-center gap-1.5 text-text-main font-semibold mt-0.5">
                    <Mail size={12} className="text-text-muted" />
                    <span>{client.email}</span>
                  </div>
                </div>

                <div className="py-2 border-b border-neutral-bg text-xs flex flex-col">
                  <span className="text-text-muted font-medium mb-0.5">Phone Number</span>
                  <div className="flex items-center gap-1.5 text-text-main font-semibold mt-0.5">
                    <Phone size={12} className="text-text-muted" />
                    <span>{client.phone}</span>
                  </div>
                </div>

                <div className="py-2 border-b border-neutral-bg text-xs flex flex-col sm:col-span-2">
                  <span className="text-text-muted font-medium mb-0.5">Registered Office Address</span>
                  <div className="flex items-start gap-1.5 text-text-main font-semibold mt-0.5">
                    <MapPin size={12} className="text-text-muted mt-0.5 shrink-0" />
                    <div>
                      <p>{client.streetAddress}</p>
                      <p className="text-[10px] text-text-muted font-medium mt-0.5">
                        {client.city}, {client.state} - {client.zipCode} ({client.country})
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Type Specific Info Card */}
            {client.specifications && Object.keys(client.specifications).length > 0 && (
              <div className="bg-white border border-border-main rounded-xl p-6 shadow-sm">
                <h4 className="text-xs font-bold text-text-main border-b border-border-main pb-3 mb-4 uppercase tracking-wider">
                  Type Specific Details
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {Object.entries(client.specifications).map(([key, value]) => {
                    if (!value) return null;

                    // Formats label
                    const label = key === 'gstin' ? 'GSTIN / Tax ID' 
                      : key === 'website' ? 'Company Website'
                      : key === 'industry' ? 'Industry Vertical'
                      : key === 'nationalId' ? 'PAN / National ID'
                      : key === 'alternatePhone' ? 'Alternate Phone'
                      : key === 'designation' ? 'Designation / Profession'
                      : key;

                    return (
                      <div key={key} className="py-2 border-b border-neutral-bg text-xs flex flex-col">
                        <span className="text-text-muted font-medium mb-0.5">{label}</span>
                        {key === 'website' ? (
                          <a
                            href={value.startsWith('http') ? value : `https://${value}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-primary hover:underline font-semibold flex items-center gap-1 mt-0.5"
                          >
                            <Globe size={12} />
                            <span>{value}</span>
                          </a>
                        ) : (
                          <span className="text-text-main font-semibold">{value}</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Hardware Leases Timeline */}
            <div className="bg-white border border-border-main rounded-xl p-6 shadow-sm">
              <h4 className="text-xs font-bold text-text-main border-b border-border-main pb-3 mb-4 uppercase tracking-wider">
                Rented Hardware Timeline & History
              </h4>

              {allocations.length === 0 ? (
                <div className="py-12 text-center text-xs text-text-muted flex flex-col items-center gap-2">
                  <Layers size={32} className="stroke-[1.2]" />
                  <span>No logistical hardware has been rented by this client yet.</span>
                </div>
              ) : (
                <div className="relative border-l border-border-main pl-6 ml-3 space-y-8 my-4">
                  {allocations.map((alloc) => {
                    const isActive = !alloc.actualReturnDate;
                    return (
                      <div key={alloc.id} className="relative">
                        {/* Timeline circle indicator */}
                        <span className={`absolute -left-[31px] top-0.5 w-4 h-4 rounded-full border-2 ${
                          isActive 
                            ? 'bg-primary-light border-primary animate-pulse' 
                            : 'bg-slate-100 border-slate-400'
                        } flex items-center justify-center z-10`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-primary' : 'bg-slate-400'}`} />
                        </span>

                        <div className="bg-neutral-bg/30 border border-border-main rounded-xl p-4 space-y-3">
                          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-border-main pb-2 border-dashed">
                            <div>
                              <Link 
                                to={`/assets/${alloc.asset?.id}`}
                                className="text-xs font-bold text-text-main hover:text-primary transition-colors hover:underline"
                              >
                                {alloc.asset?.brand} {alloc.asset?.model}
                              </Link>
                              <p className="text-[10px] text-text-muted mt-0.5">
                                Serial: <span className="font-mono">{alloc.asset?.serialNumber}</span> | MAC: <span className="font-mono">{alloc.asset?.macAddress}</span>
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold border ${
                                isActive 
                                  ? 'bg-primary-light text-primary border-primary border-opacity-20' 
                                  : 'bg-slate-100 text-text-muted border-slate-300'
                              }`}>
                                {isActive ? 'Active Rental' : 'Returned & Checked-in'}
                              </span>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 text-[11px]">
                            <div className="flex flex-col">
                              <span className="text-text-muted font-medium">Handover Date</span>
                              <span className="text-text-main font-semibold mt-0.5">
                                {new Date(alloc.handoverDate).toLocaleDateString(undefined, { dateStyle: 'medium' })}
                              </span>
                            </div>
                            <div className="flex flex-col">
                              <span className="text-text-muted font-medium">Expected Return</span>
                              <span className="text-text-main font-semibold mt-0.5">
                                {alloc.expectedReturnDate 
                                  ? new Date(alloc.expectedReturnDate).toLocaleDateString(undefined, { dateStyle: 'medium' })
                                  : <span className="text-text-muted italic">Indefinite</span>
                                }
                              </span>
                            </div>
                            <div className="flex flex-col">
                              <span className="text-text-muted font-medium">Actual Return</span>
                              <span className="text-text-main font-semibold mt-0.5">
                                {alloc.actualReturnDate 
                                  ? new Date(alloc.actualReturnDate).toLocaleDateString(undefined, { dateStyle: 'medium' }) 
                                  : <span className="text-primary font-bold">In Use</span>
                                }
                              </span>
                            </div>
                            <div className="flex flex-col">
                              <span className="text-text-muted font-medium">Rate (MRC)</span>
                              <span className="text-text-main font-semibold mt-0.5 flex items-center">
                                <IndianRupee size={10} className="mt-0.5" />
                                <span>{parseFloat(alloc.rentalPrice !== null && alloc.rentalPrice !== undefined ? alloc.rentalPrice : (alloc.asset?.rentalPrice || 0)).toFixed(2)}</span>
                              </span>
                            </div>
                            <div className="flex flex-col">
                              <span className="text-text-muted font-medium">Deposit</span>
                              <span className="text-text-main font-semibold mt-0.5 flex items-center">
                                <IndianRupee size={10} className="mt-0.5" />
                                <span>{parseFloat(alloc.safetyDeposit !== null && alloc.safetyDeposit !== undefined ? alloc.safetyDeposit : (alloc.asset?.safetyDeposit || 0)).toFixed(2)}</span>
                              </span>
                            </div>
                            <div className="flex flex-col">
                              <span className="text-text-muted font-medium">Months Paid</span>
                              <span className="text-text-main font-semibold mt-0.5">
                                {alloc.monthsPaid || 0}
                              </span>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 text-[10px] border-t border-neutral-bg">
                            <div>
                              <span className="text-text-muted font-medium block">Handover Condition</span>
                              <span className="text-text-main font-semibold">{alloc.handoverCondition}</span>
                            </div>
                            {!isActive && (
                              <div>
                                <span className="text-text-muted font-medium block">Return Condition</span>
                                <span className="text-text-main font-semibold">{alloc.returnCondition || 'N/A'}</span>
                              </div>
                            )}
                          </div>

                          {alloc.notes && (
                            <div className="text-[10px] text-text-muted bg-white border border-border-main p-2 rounded-lg leading-relaxed">
                              <strong>Lease Notes:</strong> {alloc.notes}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

          </div>

          {/* Right Statistics Summary Column (1/3 width) */}
          <div className="space-y-6">
            
            {/* Active MRC Card */}
            <div className="bg-white border border-border-main rounded-xl p-6 shadow-sm flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-text-muted uppercase tracking-wider block">Active Lease MRC</span>
                <span className="text-xl font-extrabold text-primary mt-1 flex items-center">
                  <IndianRupee size={18} className="mt-0.5 stroke-[2.5]" />
                  <span>{activeMrc.toFixed(2)}</span>
                </span>
                <span className="text-[9px] text-text-muted mt-1 block">Monthly recurring income</span>
              </div>
              <div className="w-12 h-12 bg-primary-light text-primary rounded-xl flex items-center justify-center font-bold">
                <IndianRupee size={22} className="stroke-[2]" />
              </div>
            </div>

            {/* Statistics details */}
            <div className="bg-white border border-border-main rounded-xl p-6 shadow-sm space-y-4">
              <h4 className="text-xs font-bold text-text-main border-b border-border-main pb-3 mb-2 uppercase tracking-wider">
                Rental Statistics
              </h4>

              <div className="flex items-center justify-between text-xs py-1 border-b border-neutral-bg">
                <span className="text-text-muted font-medium">Currently Leased Units</span>
                <span className="text-text-main font-bold text-sm">{activeRentals.length}</span>
              </div>

              <div className="flex items-center justify-between text-xs py-1 border-b border-neutral-bg">
                <span className="text-text-muted font-medium">Total Leases Signed</span>
                <span className="text-text-main font-bold text-sm">{totalRented}</span>
              </div>

              <div className="flex items-center justify-between text-xs py-1">
                <span className="text-text-muted font-medium">Client Status</span>
                <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold border ${
                  activeRentals.length > 0 
                    ? 'bg-success-light text-success border-success border-opacity-25' 
                    : 'bg-slate-100 text-text-muted border-slate-300'
                }`}>
                  {activeRentals.length > 0 ? 'Active Leaser' : 'Inactive'}
                </span>
              </div>
            </div>

          </div>

        </div>
      </div>


      {/* Modal: Edit Client */}
      {showEditModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white border border-border-main rounded-2xl w-full max-w-md shadow-2xl flex flex-col">
            <div className="p-6 border-b border-border-main flex items-center justify-between">
              <h2 className="text-sm font-bold text-text-main">Edit Client Profile</h2>
              <button
                onClick={() => {
                  setShowEditModal(false);
                  setShowEditModal(false);
                }}
                className="p-1.5 text-text-muted hover:bg-neutral-bg rounded-lg hover:text-text-main transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              {formError && (
                <div className="p-3 bg-danger-light border border-danger border-opacity-20 rounded-xl text-xs font-semibold text-danger flex items-center gap-2">
                  <AlertCircle size={14} />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-text-muted mb-1">Company / Client Name <span className="text-danger">*</span></label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Acme Corporation"
                    value={editClient.name}
                    onChange={(e) => setEditClient({ ...editClient, name: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-text-muted mb-1">Type <span className="text-danger">*</span></label>
                  <select
                    value={editClient.clientType}
                    onChange={(e) => {
                      const newType = e.target.value;
                      setEditClient({ ...editClient, clientType: newType });
                      const emptySpecs = {};
                      (CLIENT_TYPE_SPECS[newType] || []).forEach(spec => {
                        emptySpecs[spec.key] = '';
                      });
                      setEditSpecFields(emptySpecs);
                    }}
                    className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                  >
                    <option value="Company">Company</option>
                    <option value="Person">Person</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-text-muted mb-1">Contact Person's Name</label>
                <input
                  type="text"
                  placeholder="e.g. John Doe"
                  value={editClient.contactName}
                  onChange={(e) => setEditClient({ ...editClient, contactName: e.target.value })}
                  className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-text-muted mb-1">Email Address <span className="text-danger">*</span></label>
                  <input
                    type="email"
                    required
                    placeholder="john@company.com"
                    value={editClient.email}
                    onChange={(e) => setEditClient({ ...editClient, email: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-text-muted mb-1">Phone Number <span className="text-danger">*</span></label>
                  <input
                    type="tel"
                    required
                    placeholder="+1 (555) 012-3456"
                    value={editClient.phone}
                    onChange={(e) => setEditClient({ ...editClient, phone: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              {/* Dynamic Specs Block */}
              <div className="border-t border-border-main pt-3">
                <h4 className="text-[10px] font-bold text-text-main mb-2 uppercase tracking-wider">Additional Information ({editClient.clientType})</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(CLIENT_TYPE_SPECS[editClient.clientType] || []).map((spec) => (
                    <div key={spec.key} className={spec.key === 'website' ? 'sm:col-span-2' : ''}>
                      <label className="block text-xs font-semibold text-text-muted mb-1">{spec.label}</label>
                      <input
                        type="text"
                        placeholder={spec.placeholder}
                        value={editSpecFields[spec.key] || ''}
                        onChange={(e) => setEditSpecFields({ ...editSpecFields, [spec.key]: e.target.value })}
                        className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-border-main pt-3">
                <label className="block text-xs font-semibold text-text-muted mb-1">Street Address <span className="text-danger">*</span></label>
                <input
                  type="text"
                  required
                  placeholder="123 Corporate Way, Suite 100"
                  value={editClient.streetAddress}
                  onChange={(e) => setEditClient({ ...editClient, streetAddress: e.target.value })}
                  className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary mb-3"
                />

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-text-muted mb-1">City <span className="text-danger">*</span></label>
                    <input
                      type="text"
                      required
                      placeholder="San Francisco"
                      value={editClient.city}
                      onChange={(e) => setEditClient({ ...editClient, city: e.target.value })}
                      className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-text-muted mb-1">State <span className="text-danger">*</span></label>
                    <input
                      type="text"
                      required
                      placeholder="California"
                      value={editClient.state}
                      onChange={(e) => setEditClient({ ...editClient, state: e.target.value })}
                      className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-text-muted mb-1">Zip Code <span className="text-danger">*</span></label>
                    <input
                      type="text"
                      required
                      placeholder="94105"
                      value={editClient.zipCode}
                      onChange={(e) => setEditClient({ ...editClient, zipCode: e.target.value })}
                      className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-border-main flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowEditModal(false);
                  }}
                  className="px-4 py-2 border border-border-main hover:bg-neutral-bg text-text-main rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updateClientMutation.isLoading}
                  className="px-4 py-2 bg-primary hover:bg-primary-hover text-white rounded-lg text-xs font-semibold shadow-sm focus:outline-none transition-colors duration-200 flex items-center gap-1.5 disabled:opacity-75 cursor-pointer"
                >
                  {updateClientMutation.isLoading ? (
                    <>
                      <Loader2 size={12} className="animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>Save Changes</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Modal: Edit Lease/Allocation Details */}
      {showEditAllocModal && selectedAlloc && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white border border-border-main rounded-2xl w-full max-w-sm shadow-2xl flex flex-col">
            <div className="p-6 border-b border-border-main flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-text-main">Edit Lease Pricing & Payments</h2>
                <p className="text-[10px] text-text-muted mt-0.5">
                  Device: <strong className="text-text-main font-semibold">{selectedAlloc.asset?.brand} {selectedAlloc.asset?.model}</strong>
                </p>
              </div>
              <button
                onClick={() => {
                  setShowEditAllocModal(false);
                  setSelectedAlloc(null);
                }}
                className="p-1.5 text-text-muted hover:bg-neutral-bg rounded-lg hover:text-text-main transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleEditAllocSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-text-muted mb-1">
                    Negotiated MRC (₹)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={editAllocForm.rentalPrice}
                    onChange={(e) => setEditAllocForm({ ...editAllocForm, rentalPrice: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-text-muted mb-1">
                    Negotiated Deposit (₹)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={editAllocForm.safetyDeposit}
                    onChange={(e) => setEditAllocForm({ ...editAllocForm, safetyDeposit: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-text-muted mb-1">
                    Months Paid Tracker
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={editAllocForm.monthsPaid}
                    onChange={(e) => setEditAllocForm({ ...editAllocForm, monthsPaid: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-text-muted mb-1 flex items-center justify-between">
                    <span>Expected Return</span>
                    <span className="text-[10px] text-text-muted font-normal">(Optional)</span>
                  </label>
                  <input
                    type="date"
                    value={editAllocForm.expectedReturnDate}
                    onChange={(e) => setEditAllocForm({ ...editAllocForm, expectedReturnDate: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-text-muted mb-1">
                  Lease Notes / Comments
                </label>
                <textarea
                  placeholder="Payment logs, extension notes, return conditions..."
                  value={editAllocForm.notes}
                  onChange={(e) => setEditAllocForm({ ...editAllocForm, notes: e.target.value })}
                  rows="3"
                  className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3 border-t border-border-main pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowEditAllocModal(false);
                    setSelectedAlloc(null);
                  }}
                  className="px-4 py-2 border border-border-main hover:bg-neutral-bg text-text-main rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updateAllocMutation.isLoading}
                  className="px-4 py-2 bg-primary hover:bg-primary-hover text-white rounded-lg text-xs font-semibold shadow-sm focus:outline-none transition-colors duration-200 flex items-center gap-1.5 disabled:opacity-75 cursor-pointer"
                >
                  {updateAllocMutation.isLoading ? (
                    <>
                      <Loader2 size={12} className="animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>Save Changes</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ClientDetail;

