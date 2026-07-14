import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import { useToast } from '../context/ToastContext';
import Topbar from '../components/Topbar';
import { Plus, Users, Mail, Phone, MapPin, X, Loader2, AlertCircle, Pencil, Trash2, Eye, ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';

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

const Clients = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [showAddModal, setShowAddModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  const [newClient, setNewClient] = useState({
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

  const [specFields, setSpecFields] = useState({
    gstin: '',
    website: '',
    industry: '',
    nationalId: '',
    alternatePhone: '',
    designation: '',
  });

  const [formError, setFormError] = useState(null);

  // Sorting state
  const [sortBy, setSortBy] = useState("name");
  const [sortOrder, setSortOrder] = useState("ASC");

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);

  // Type filter state
  const [typeFilter, setTypeFilter] = useState("All");

  const handleSort = (columnKey) => {
    if (sortBy === columnKey) {
      setSortOrder(sortOrder === "ASC" ? "DESC" : "ASC");
    } else {
      setSortBy(columnKey);
      setSortOrder("ASC");
    }
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, sortBy, sortOrder, typeFilter]);

  // Edit Client States
  const [showEditModal, setShowEditModal] = useState(false);
  const [editClientId, setEditClientId] = useState(null);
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

  // Fetch Clients
  const { data: clientsData, isLoading } = useQuery({
    queryKey: ['clients', searchQuery, sortBy, sortOrder, currentPage, typeFilter],
    queryFn: async () => {
      const response = await api.get('/clients', {
        params: {
          search: searchQuery,
          sortBy,
          sortOrder,
          page: currentPage,
          limit: 8,
          clientType: typeFilter === 'All' ? undefined : typeFilter,
        },
      });
      return response.data;
    },
  });

  const clients = clientsData?.data || [];

  // Mutation
  const createClientMutation = useMutation({
    mutationFn: async (data) => {
      const response = await api.post('/clients', data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['clients']);
      setShowAddModal(false);
      resetForm();
      showToast("Client Registered", "A new client profile was successfully created.", "success");
    },
    onError: (err) => {
      setFormError(err.response?.data?.message || 'Error creating client.');
      showToast("Registration Failed", err.response?.data?.message || 'Error creating client.', "error");
    },
  });

  const updateClientMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      const response = await api.put(`/clients/${id}`, data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['clients']);
      setShowEditModal(false);
      resetEditForm();
      showToast("Client Updated", "Changes to client profile were successfully saved.", "success");
    },
    onError: (err) => {
      setFormError(err.response?.data?.message || 'Error updating client.');
      showToast("Update Failed", err.response?.data?.message || 'Error updating client.', "error");
    },
  });

  const deleteClientMutation = useMutation({
    mutationFn: async (id) => {
      const response = await api.delete(`/clients/${id}`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['clients']);
      showToast("Client Deleted", "Client profile was permanently removed from the system.", "success");
    },
    onError: (err) => {
      showToast("Delete Failed", err.response?.data?.message || 'Error deleting client.', "error");
    },
  });

  const resetEditForm = () => {
    setEditClientId(null);
    setEditClient({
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
    setEditSpecFields({
      gstin: '',
      website: '',
      industry: '',
      nationalId: '',
      alternatePhone: '',
      designation: '',
    });
    setFormError(null);
  };

  const handleEditClick = (client) => {
    setEditClientId(client.id);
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
      id: editClientId,
      data: {
        ...editClient,
        specifications: editSpecFields,
      },
    });
  };

  const resetForm = () => {
    setNewClient({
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
    setSpecFields({
      gstin: '',
      website: '',
      industry: '',
      nationalId: '',
      alternatePhone: '',
      designation: '',
    });
    setFormError(null);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setFormError(null);

    if (!newClient.name || !newClient.email || !newClient.phone || !newClient.streetAddress || !newClient.city || !newClient.state || !newClient.zipCode) {
      setFormError('Please fill in all required fields.');
      return;
    }

    createClientMutation.mutate({
      ...newClient,
      specifications: specFields,
    });
  };

  return (
    <div className="flex-1 flex flex-col pb-8">
      <Topbar 
        title="Client Directory" 
        searchQuery={searchQuery} 
        setSearchQuery={setSearchQuery} 
        searchPlaceholder="Search clients by name, contact SPOC, email, phone..."
      />

      <div className="px-8 mt-6 space-y-6">
        {/* Directory Controls Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            {/* Profile Type Filter */}
            <div className="flex items-center gap-1.5 bg-white border border-border-main rounded-lg px-3 py-1.5 shadow-sm text-xs font-semibold text-text-main">
              <span className="text-text-muted">Profile Type:</span>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="focus:outline-none cursor-pointer font-bold bg-transparent"
              >
                <option value="All">All Types</option>
                <option value="Company">Company</option>
                <option value="Person">Person</option>
              </select>
            </div>
          </div>

          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-primary hover:bg-primary-hover text-white rounded-lg text-xs font-semibold shadow-sm focus:outline-none transition-colors duration-200 cursor-pointer"
          >
            <Plus size={16} />
            <span>Add Client</span>
          </button>
        </div>

        {/* Clients Table */}
        <div className="bg-white border border-border-main rounded-xl shadow-sm flex flex-col">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-neutral-bg border-b border-border-main">
                  <th 
                    onClick={() => handleSort("name")}
                    className="px-6 py-3 text-xs font-semibold text-text-muted cursor-pointer hover:bg-neutral-bg select-none transition-colors duration-150"
                  >
                    <div className="flex items-center gap-1">
                      <span>Client Name</span>
                      <span className={`transition-opacity duration-150 ${sortBy === 'name' ? 'opacity-100 text-primary' : 'opacity-30 hover:opacity-100'}`}>
                        {sortBy === 'name' ? (
                          sortOrder === 'ASC' ? <ArrowUp size={10} /> : <ArrowDown size={10} />
                        ) : (
                          <ArrowUpDown size={10} />
                        )}
                      </span>
                    </div>
                  </th>
                  <th 
                    onClick={() => handleSort("clientType")}
                    className="px-6 py-3 text-xs font-semibold text-text-muted cursor-pointer hover:bg-neutral-bg select-none transition-colors duration-150"
                  >
                    <div className="flex items-center gap-1">
                      <span>Client Type</span>
                      <span className={`transition-opacity duration-150 ${sortBy === 'clientType' ? 'opacity-100 text-primary' : 'opacity-30 hover:opacity-100'}`}>
                        {sortBy === 'clientType' ? (
                          sortOrder === 'ASC' ? <ArrowUp size={10} /> : <ArrowDown size={10} />
                        ) : (
                          <ArrowUpDown size={10} />
                        )}
                      </span>
                    </div>
                  </th>
                  <th 
                    onClick={() => handleSort("contactName")}
                    className="px-6 py-3 text-xs font-semibold text-text-muted cursor-pointer hover:bg-neutral-bg select-none transition-colors duration-150"
                  >
                    <div className="flex items-center gap-1">
                      <span>Contact / Email</span>
                      <span className={`transition-opacity duration-150 ${sortBy === 'contactName' ? 'opacity-100 text-primary' : 'opacity-30 hover:opacity-100'}`}>
                        {sortBy === 'contactName' ? (
                          sortOrder === 'ASC' ? <ArrowUp size={10} /> : <ArrowDown size={10} />
                        ) : (
                          <ArrowUpDown size={10} />
                        )}
                      </span>
                    </div>
                  </th>
                  <th 
                    onClick={() => handleSort("phone")}
                    className="px-6 py-3 text-xs font-semibold text-text-muted cursor-pointer hover:bg-neutral-bg select-none transition-colors duration-150"
                  >
                    <div className="flex items-center gap-1">
                      <span>Phone</span>
                      <span className={`transition-opacity duration-150 ${sortBy === 'phone' ? 'opacity-100 text-primary' : 'opacity-30 hover:opacity-100'}`}>
                        {sortBy === 'phone' ? (
                          sortOrder === 'ASC' ? <ArrowUp size={10} /> : <ArrowDown size={10} />
                        ) : (
                          <ArrowUpDown size={10} />
                        )}
                      </span>
                    </div>
                  </th>
                  <th className="px-6 py-3 text-xs font-semibold text-text-muted">Address / Location</th>
                  <th className="px-6 py-3 text-xs font-semibold text-text-muted text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-main">
                {isLoading ? (
                  <tr>
                    <td colSpan="6" className="px-6 py-12 text-center text-xs text-text-muted">
                      <div className="flex justify-center items-center gap-2">
                        <Loader2 size={16} className="animate-spin text-primary" />
                        <span>Loading clients list...</span>
                      </div>
                    </td>
                  </tr>
                ) : clients && clients.length > 0 ? (
                  clients.map((client) => (
                    <tr key={client.id} className="hover:bg-neutral-bg transition-colors duration-150 text-xs">
                      <td className="px-6 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-primary-light text-primary font-bold flex items-center justify-center">
                            {client.name.slice(0, 2).toUpperCase()}
                          </div>
                          <span className="font-semibold text-text-main">{client.name}</span>
                        </div>
                      </td>
                      <td className="px-6 py-3 text-text-muted">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border border-opacity-10 ${
                          client.clientType === 'Company' ? 'bg-primary-light text-primary border-primary' : 'bg-slate-100 text-slate-700 border-slate-300'
                        }`}>
                          {client.clientType}
                        </span>
                      </td>
                      <td className="px-6 py-3 text-xs">
                        <p className="font-semibold text-text-main">{client.contactName || 'N/A'}</p>
                        <div className="flex items-center gap-1 mt-0.5 text-text-muted">
                          <Mail size={10} className="shrink-0" />
                          <span className="text-[10px] truncate max-w-[150px]">{client.email}</span>
                        </div>
                      </td>
                      <td className="px-6 py-3 text-text-main">
                        <div className="flex items-center gap-1">
                          <Phone size={12} className="text-text-muted" />
                          <span>{client.phone}</span>
                        </div>
                      </td>
                      <td className="px-6 py-3 text-text-muted">
                        <div className="flex items-start gap-1">
                          <MapPin size={12} className="text-text-muted mt-0.5 shrink-0" />
                          <div>
                            <p className="text-text-main font-medium leading-none">{client.streetAddress}</p>
                            <p className="text-[10px] text-text-muted mt-0.5">{client.city}, {client.state} {client.zipCode}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-3 text-right">
                        <div className="flex items-center justify-end gap-3">
                          <button
                            onClick={() => navigate(`/clients/${client.id}`)}
                            title="View details"
                            className="p-1.5 text-text-muted hover:bg-neutral-bg rounded-lg hover:text-text-main transition-colors cursor-pointer"
                          >
                            <Eye size={14} />
                          </button>
                          <button
                            onClick={() => handleEditClick(client)}
                            title="Edit profile"
                            className="p-1.5 text-text-muted hover:bg-neutral-bg rounded-lg hover:text-text-main transition-colors cursor-pointer"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            onClick={() => {
                              if (confirm('Are you sure you want to delete this client?')) {
                                deleteClientMutation.mutate(client.id);
                              }
                            }}
                            title="Delete profile"
                            className="p-1.5 text-danger hover:bg-danger-light rounded-lg transition-colors cursor-pointer"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="px-6 py-12 text-center text-xs text-text-muted">
                      No clients found in directory. Click 'Add Client' to register one.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          {clientsData?.pagination && (
            <div className="px-6 py-4 border-t border-border-main flex items-center justify-between bg-neutral-bg/35 text-xs font-semibold text-text-muted">
              <div>
                Showing Page{" "}
                <span className="text-text-main font-bold">
                  {clientsData.pagination.currentPage}
                </span>{" "}
                of{" "}
                <span className="text-text-main font-bold">
                  {clientsData.pagination.totalPages || 1}
                </span>{" "}
                ({" "}
                <span className="text-text-main font-bold">
                  {clientsData.pagination.totalItems}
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
                  { length: clientsData.pagination.totalPages || 1 },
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
                    currentPage === clientsData.pagination.totalPages ||
                    clientsData.pagination.totalPages === 0
                  }
                  onClick={() =>
                    setCurrentPage((prev) =>
                      Math.min(prev + 1, clientsData.pagination.totalPages)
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

      {/* Modal: Add Client */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white border border-border-main rounded-2xl w-full max-w-md shadow-2xl flex flex-col">
            <div className="p-6 border-b border-border-main flex items-center justify-between">
              <h2 className="text-sm font-bold text-text-main">Register Client Profile</h2>
              <button
                onClick={() => {
                  setShowAddModal(false);
                  resetForm();
                }}
                className="p-1.5 text-text-muted hover:bg-neutral-bg rounded-lg hover:text-text-main transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[85vh] overflow-y-auto">
              {formError && (
                <div className="p-3 bg-danger-light border border-danger border-opacity-20 rounded-xl text-xs font-semibold text-danger flex items-center gap-2">
                  <AlertCircle size={14} />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-semibold text-text-muted mb-0.5">
                    Client / Company Name <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Acme Corporation"
                    value={newClient.name}
                    onChange={(e) => setNewClient({ ...newClient, name: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-text-muted mb-0.5">
                    Client Type <span className="text-danger">*</span>
                  </label>
                  <select
                    value={newClient.clientType}
                    onChange={(e) => {
                      const newType = e.target.value;
                      setNewClient({ ...newClient, clientType: newType });
                      const emptySpecs = {};
                      (CLIENT_TYPE_SPECS[newType] || []).forEach(spec => {
                        emptySpecs[spec.key] = '';
                      });
                      setSpecFields(emptySpecs);
                    }}
                    className="w-full px-2.5 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                  >
                    <option value="Company">Company</option>
                    <option value="Person">Person</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-semibold text-text-muted mb-0.5">
                    Contact Person (SPOC)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. John Doe"
                    value={newClient.contactName}
                    onChange={(e) => setNewClient({ ...newClient, contactName: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-text-muted mb-0.5">
                    Email Address <span className="text-danger">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="john@company.com"
                    value={newClient.email}
                    onChange={(e) => setNewClient({ ...newClient, email: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-semibold text-text-muted mb-0.5">
                    Phone Number <span className="text-danger">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="+1 (555) 012-3456"
                    value={newClient.phone}
                    onChange={(e) => setNewClient({ ...newClient, phone: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  {newClient.clientType === 'Company' ? (
                    <>
                      <label className="block text-[10px] font-semibold text-text-muted mb-0.5">GSTIN / Tax ID</label>
                      <input
                        type="text"
                        value={specFields.gstin || ''}
                        onChange={(e) => setSpecFields({ ...specFields, gstin: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                      />
                    </>
                  ) : (
                    <>
                      <label className="block text-[10px] font-semibold text-text-muted mb-0.5">PAN / National ID</label>
                      <input
                        type="text"
                        value={specFields.nationalId || ''}
                        onChange={(e) => setSpecFields({ ...specFields, nationalId: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                      />
                    </>
                  )}
                </div>
              </div>

              {newClient.clientType === 'Company' ? (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-semibold text-text-muted mb-0.5">Company Website</label>
                    <input
                      type="text"
                      placeholder="e.g. www.acme.com"
                      value={specFields.website || ''}
                      onChange={(e) => setSpecFields({ ...specFields, website: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-text-muted mb-0.5">Industry Sector</label>
                    <input
                      type="text"
                      placeholder="e.g. Logistics"
                      value={specFields.industry || ''}
                      onChange={(e) => setSpecFields({ ...specFields, industry: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                    />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-semibold text-text-muted mb-0.5">Alternate Phone</label>
                    <input
                      type="text"
                      value={specFields.alternatePhone || ''}
                      onChange={(e) => setSpecFields({ ...specFields, alternatePhone: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-text-muted mb-0.5">Designation</label>
                    <input
                      type="text"
                      placeholder="e.g. Consultant"
                      value={specFields.designation || ''}
                      onChange={(e) => setSpecFields({ ...specFields, designation: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                    />
                  </div>
                </div>
              )}

              <div className="border-t border-border-main pt-3">
                <h4 className="text-[10px] font-bold text-text-muted mb-1.5">Client Location Address</h4>
                <div className="space-y-2">
                  <div>
                    <label className="block text-[9px] font-semibold text-text-muted mb-0.5">Street Address <span className="text-danger">*</span></label>
                    <input
                      type="text"
                      required
                      placeholder="123 Corporate Way, Suite 100"
                      value={newClient.streetAddress}
                      onChange={(e) => setNewClient({ ...newClient, streetAddress: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[9px] font-semibold text-text-muted mb-0.5">City <span className="text-danger">*</span></label>
                      <input
                        type="text"
                        required
                        placeholder="San Francisco"
                        value={newClient.city}
                        onChange={(e) => setNewClient({ ...newClient, city: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] font-semibold text-text-muted mb-0.5">State <span className="text-danger">*</span></label>
                      <input
                        type="text"
                        required
                        placeholder="California"
                        value={newClient.state}
                        onChange={(e) => setNewClient({ ...newClient, state: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] font-semibold text-text-muted mb-0.5">Zip Code <span className="text-danger">*</span></label>
                      <input
                        type="text"
                        required
                        placeholder="94105"
                        value={newClient.zipCode}
                        onChange={(e) => setNewClient({ ...newClient, zipCode: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-border-main flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddModal(false);
                    resetForm();
                  }}
                  className="px-4 py-2 border border-border-main hover:bg-neutral-bg text-text-main rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createClientMutation.isLoading}
                  className="px-4 py-2 bg-primary hover:bg-primary-hover text-white rounded-lg text-xs font-semibold shadow-sm focus:outline-none transition-colors duration-200 flex items-center gap-1.5 disabled:opacity-75 cursor-pointer"
                >
                  {createClientMutation.isLoading ? (
                    <>
                      <Loader2 size={12} className="animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>Register Profile</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Client */}
      {showEditModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white border border-border-main rounded-2xl w-full max-w-md shadow-2xl flex flex-col">
            <div className="p-6 border-b border-border-main flex items-center justify-between">
              <h2 className="text-sm font-bold text-text-main">Edit Client Profile</h2>
              <button
                onClick={() => {
                  setShowEditModal(false);
                  resetEditForm();
                }}
                className="p-1.5 text-text-muted hover:bg-neutral-bg rounded-lg hover:text-text-main transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="p-6 space-y-4 max-h-[85vh] overflow-y-auto">
              {formError && (
                <div className="p-3 bg-danger-light border border-danger border-opacity-20 rounded-xl text-xs font-semibold text-danger flex items-center gap-2">
                  <AlertCircle size={14} />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-semibold text-text-muted mb-0.5">
                    Client / Company Name <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Acme Corporation"
                    value={editClient.name}
                    onChange={(e) => setEditClient({ ...editClient, name: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-text-muted mb-0.5">
                    Client Type <span className="text-danger">*</span>
                  </label>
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
                    className="w-full px-2.5 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                  >
                    <option value="Company">Company</option>
                    <option value="Person">Person</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-semibold text-text-muted mb-0.5">
                    Contact Person (SPOC)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. John Doe"
                    value={editClient.contactName}
                    onChange={(e) => setEditClient({ ...editClient, contactName: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-text-muted mb-0.5">
                    Email Address <span className="text-danger">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="john@company.com"
                    value={editClient.email}
                    onChange={(e) => setEditClient({ ...editClient, email: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-semibold text-text-muted mb-0.5">
                    Phone Number <span className="text-danger">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="+1 (555) 012-3456"
                    value={editClient.phone}
                    onChange={(e) => setEditClient({ ...editClient, phone: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  {editClient.clientType === 'Company' ? (
                    <>
                      <label className="block text-[10px] font-semibold text-text-muted mb-0.5">GSTIN / Tax ID</label>
                      <input
                        type="text"
                        value={editSpecFields.gstin || ''}
                        onChange={(e) => setEditSpecFields({ ...editSpecFields, gstin: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                      />
                    </>
                  ) : (
                    <>
                      <label className="block text-[10px] font-semibold text-text-muted mb-0.5">PAN / National ID</label>
                      <input
                        type="text"
                        value={editSpecFields.nationalId || ''}
                        onChange={(e) => setEditSpecFields({ ...editSpecFields, nationalId: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                      />
                    </>
                  )}
                </div>
              </div>

              {editClient.clientType === 'Company' ? (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-semibold text-text-muted mb-0.5">Company Website</label>
                    <input
                      type="text"
                      placeholder="e.g. www.acme.com"
                      value={editSpecFields.website || ''}
                      onChange={(e) => setEditSpecFields({ ...editSpecFields, website: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-text-muted mb-0.5">Industry Sector</label>
                    <input
                      type="text"
                      placeholder="e.g. Logistics"
                      value={editSpecFields.industry || ''}
                      onChange={(e) => setEditSpecFields({ ...editSpecFields, industry: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                    />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-semibold text-text-muted mb-0.5">Alternate Phone</label>
                    <input
                      type="text"
                      value={editSpecFields.alternatePhone || ''}
                      onChange={(e) => setEditSpecFields({ ...editSpecFields, alternatePhone: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-text-muted mb-0.5">Designation</label>
                    <input
                      type="text"
                      placeholder="e.g. Consultant"
                      value={editSpecFields.designation || ''}
                      onChange={(e) => setEditSpecFields({ ...editSpecFields, designation: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                    />
                  </div>
                </div>
              )}

              <div className="border-t border-border-main pt-3">
                <h4 className="text-[10px] font-bold text-text-muted mb-1.5">Client Location Address</h4>
                <div className="space-y-2">
                  <div>
                    <label className="block text-[9px] font-semibold text-text-muted mb-0.5">Street Address <span className="text-danger">*</span></label>
                    <input
                      type="text"
                      required
                      placeholder="123 Corporate Way, Suite 100"
                      value={editClient.streetAddress}
                      onChange={(e) => setEditClient({ ...editClient, streetAddress: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[9px] font-semibold text-text-muted mb-0.5">City <span className="text-danger">*</span></label>
                      <input
                        type="text"
                        required
                        placeholder="San Francisco"
                        value={editClient.city}
                        onChange={(e) => setEditClient({ ...editClient, city: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] font-semibold text-text-muted mb-0.5">State <span className="text-danger">*</span></label>
                      <input
                        type="text"
                        required
                        placeholder="California"
                        value={editClient.state}
                        onChange={(e) => setEditClient({ ...editClient, state: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] font-semibold text-text-muted mb-0.5">Zip Code <span className="text-danger">*</span></label>
                      <input
                        type="text"
                        required
                        placeholder="94105"
                        value={editClient.zipCode}
                        onChange={(e) => setEditClient({ ...editClient, zipCode: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-border-main flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowEditModal(false);
                    resetEditForm();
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
    </div>
  );
};

export default Clients;
