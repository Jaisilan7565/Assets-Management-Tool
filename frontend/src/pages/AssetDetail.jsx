import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../utils/api';
import { useToast } from '../context/ToastContext';
import Topbar from '../components/Topbar';
import {
  Wrench,
  Calendar,
  Shield,
  Clock,
  MapPin,
  Mail,
  Phone,
  ArrowLeft,
  Loader2,
  Plus,
  AlertCircle,
  X,
  Cpu,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Pencil,
  FileImage,
  Upload,
  User,
  Laptop
} from 'lucide-react';

const CATEGORY_SPECS = {
  Laptop: [
    { key: 'cpu', label: 'Processor (CPU)', placeholder: 'e.g. Intel Core i7-12700H / Apple M3' },
    { key: 'ram', label: 'System Memory (RAM)', placeholder: 'e.g. 16GB DDR5 / 32GB' },
    { key: 'storage', label: 'Storage Capacity', placeholder: 'e.g. 512GB NVMe SSD' },
    { key: 'os', label: 'Operating System', placeholder: 'e.g. Windows 11 Pro / macOS' },
    { key: 'display', label: 'Display Size & Resolution', placeholder: 'e.g. 14" WUXGA IPS' }
  ],
  CPU: [
    { key: 'cores', label: 'Cores / Threads', placeholder: 'e.g. 8 Cores, 16 Threads' },
    { key: 'frequency', label: 'Base Frequency', placeholder: 'e.g. 3.4 GHz' },
    { key: 'socket', label: 'Socket Type', placeholder: 'e.g. LGA1700 / AM5 / FCLGA4677' },
    { key: 'cache', label: 'Cache Size', placeholder: 'e.g. 32MB L3 Cache' },
    { key: 'tdp', label: 'Thermal Design Power (TDP)', placeholder: 'e.g. 65W / 125W' }
  ],
  Monitor: [
    { key: 'resolution', label: 'Resolution', placeholder: 'e.g. 3840x2160 (4K UHD)' },
    { key: 'refreshRate', label: 'Refresh Rate', placeholder: 'e.g. 60Hz / 144Hz / 240Hz' },
    { key: 'panelType', label: 'Panel Type', placeholder: 'e.g. IPS / OLED / VA' },
    { key: 'size', label: 'Screen Size (Inches)', placeholder: 'e.g. 27 inches / 34" Ultrawide' },
    { key: 'inputs', label: 'Port Inputs', placeholder: 'e.g. 2x HDMI 2.1, 1x DisplayPort 1.4' }
  ],
  'CPU with Monitor': [
    { key: 'cpu', label: 'Processor (CPU)', placeholder: 'e.g. Intel Core i7-12700H / Xeon' },
    { key: 'ram', label: 'System Memory (RAM)', placeholder: 'e.g. 16GB / 32GB / 64GB' },
    { key: 'storage', label: 'Storage Capacity', placeholder: 'e.g. 1TB NVMe SSD' },
    { key: 'monitorSize', label: 'Monitor Screen Size (Inches)', placeholder: 'e.g. 24 inches / 27"' },
    { key: 'monitorResolution', label: 'Monitor Resolution', placeholder: 'e.g. 1920x1080 / 2K / 4K' }
  ]
};

const AssetDetail = () => {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  // Modals state
  const [showLogModal, setShowLogModal] = useState(false);
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  // Edit form states
  const [showEditModal, setShowEditModal] = useState(false);
  const [editAsset, setEditAsset] = useState({
    brand: '',
    model: '',
    category: 'Laptop',
    serialNumber: '',
    macAddress: '',
    rentalPrice: '',
    safetyDeposit: '',
  });
  const [editWarrantyInfo, setEditWarrantyInfo] = useState({
    expiryDate: '',
    contactPerson: '',
    contactInfo: '',
    notes: '',
  });
  const [editSpecFields, setEditSpecFields] = useState({
    cpu: '',
    ram: '',
    storage: '',
    os: '',
    display: '',
    generalNotes: '',
  });
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [existingImages, setExistingImages] = useState([]);

  // Forms state
  const [logDetails, setLogDetails] = useState({
    actionType: 'Repair',
    details: '',
    cost: '',
    status: 'Completed',
  });
  const [returnDetails, setReturnDetails] = useState({
    returnCondition: 'Excellent',
    notes: '',
  });

  const [formError, setFormError] = useState(null);

  // Lease Checkout states
  const [showLeaseModal, setShowLeaseModal] = useState(false);
  const [leaseDetails, setLeaseDetails] = useState({
    clientId: "",
    handoverDate: new Date().toISOString().split('T')[0],
    expectedReturnDate: "",
    handoverCondition: "Excellent",
    notes: "",
    rentalPrice: "",
    safetyDeposit: "",
    monthsPaid: 1,
  });
  const [clientSearch, setClientSearch] = useState("");
  const [showClientDropdown, setShowClientDropdown] = useState(false);
  const [showQuickClientModal, setShowQuickClientModal] = useState(false);
  const [quickClient, setQuickClient] = useState({
    name: "",
    clientType: "Company",
    contactName: "",
    email: "",
    phone: "",
    streetAddress: "",
    city: "",
    state: "",
    zipCode: "",
  });

  // Fetch Clients (for leasing)
  const { data: clients } = useQuery({
    queryKey: ["clients", "all"],
    queryFn: async () => {
      const response = await api.get("/clients", {
        params: { all: 'true' }
      });
      return response.data;
    },
  });

  const resetLeaseForm = () => {
    setLeaseDetails({
      clientId: "",
      handoverDate: new Date().toISOString().split('T')[0],
      expectedReturnDate: "",
      handoverCondition: "Excellent",
      notes: "",
      rentalPrice: asset?.rentalPrice || "",
      safetyDeposit: asset?.safetyDeposit || "",
      monthsPaid: 1,
    });
    setClientSearch("");
    setShowClientDropdown(false);
    setFormError(null);
  };

  const handleLeaseClick = () => {
    resetLeaseForm();
    setShowLeaseModal(true);
  };

  const handleQuickClientSubmit = async (e) => {
    e.preventDefault();
    try {
      const specs = {};
      if (quickClient.clientType === 'Company') {
        specs.gstin = quickClient.gstin || '';
        specs.website = quickClient.website || '';
        specs.industry = quickClient.industry || '';
      } else {
        specs.nationalId = quickClient.nationalId || '';
        specs.alternatePhone = quickClient.alternatePhone || '';
        specs.designation = quickClient.designation || '';
      }

      const clientPayload = {
        name: quickClient.name,
        clientType: quickClient.clientType,
        contactName: quickClient.contactName,
        email: quickClient.email,
        phone: quickClient.phone,
        streetAddress: quickClient.streetAddress,
        city: quickClient.city,
        state: quickClient.state,
        zipCode: quickClient.zipCode,
        specifications: specs,
      };

      const response = await api.post('/clients', clientPayload);
      const newlyCreatedClient = response.data;
      queryClient.invalidateQueries(["clients", "all"]);
      setLeaseDetails(prev => ({ ...prev, clientId: newlyCreatedClient.id }));
      setClientSearch(newlyCreatedClient.name);
      setShowQuickClientModal(false);
      setQuickClient({
        name: "",
        clientType: "Company",
        contactName: "",
        email: "",
        phone: "",
        streetAddress: "",
        city: "",
        state: "",
        zipCode: "",
      });
      showToast("Client Registered", `Client "${newlyCreatedClient.name}" has been registered and selected.`, "success");
    } catch (err) {
      showToast("Registration Failed", err.response?.data?.message || 'Error registering client.', "error");
    }
  };

  // Fetch Asset details
  const { data: asset, isLoading, isError, error } = useQuery({
    queryKey: ['assetDetail', id],
    queryFn: async () => {
      const response = await api.get(`/assets/${id}`);
      return response.data;
    },
  });

  // Mutations
  const addLogMutation = useMutation({
    mutationFn: async (data) => {
      const response = await api.post(`/assets/${id}/maintenance`, data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['assetDetail', id]);
      queryClient.invalidateQueries(['dashboardStats']);
      setShowLogModal(false);
      setLogDetails({ actionType: 'Repair', details: '', cost: '', status: 'Completed' });
      setFormError(null);
      showToast("Log Added", "Maintenance activity has been successfully logged.", "success");
    },
    onError: (err) => {
      setFormError(err.response?.data?.message || 'Error logging maintenance.');
      showToast("Failed to Add Log", err.response?.data?.message || 'Error logging maintenance.', "error");
    },
  });

  const returnAssetMutation = useMutation({
    mutationFn: async (data) => {
      // Find the active allocation ID
      const activeAlloc = asset?.allocations?.find((a) => !a.actualReturnDate);
      if (!activeAlloc) throw new Error('No active allocation found');
      
      const response = await api.post(`/allocations/${activeAlloc.id}/return`, data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['assetDetail', id]);
      queryClient.invalidateQueries(['dashboardStats']);
      setShowReturnModal(false);
      setReturnDetails({ returnCondition: 'Excellent', notes: '' });
      setFormError(null);
      showToast("Asset Checked In", "The leased asset was successfully returned to inventory.", "success");
    },
    onError: (err) => {
      setFormError(err.response?.data?.message || 'Error processing return.');
      showToast("Return Failed", err.response?.data?.message || 'Error processing return.', "error");
    },
  });

  const leaseAssetMutation = useMutation({
    mutationFn: async (data) => {
      const response = await api.post("/allocations", data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['assetDetail', id]);
      queryClient.invalidateQueries(['dashboardStats']);
      setShowLeaseModal(false);
      resetLeaseForm();
      showToast("Asset Allocated", "Lease allocation has been generated and activated.", "success");
    },
    onError: (err) => {
      setFormError(err.response?.data?.message || "Error leasing asset.");
      showToast("Allocation Failed", err.response?.data?.message || "Error leasing asset.", "error");
    },
  });

  const handleLeaseSubmit = (e) => {
    e.preventDefault();
    setFormError(null);

    if (!leaseDetails.clientId) {
      setFormError("Please select a client.");
      return;
    }

    leaseAssetMutation.mutate({
      assetId: id,
      clientId: leaseDetails.clientId,
      handoverDate: leaseDetails.handoverDate || new Date().toISOString().split('T')[0],
      expectedReturnDate: leaseDetails.expectedReturnDate || null,
      handoverCondition: leaseDetails.handoverCondition,
      notes: leaseDetails.notes,
      rentalPrice: leaseDetails.rentalPrice,
      safetyDeposit: leaseDetails.safetyDeposit,
      monthsPaid: leaseDetails.monthsPaid,
    });
  };

  useEffect(() => {
    if (asset) {
      setLeaseDetails(prev => ({
        ...prev,
        rentalPrice: asset.rentalPrice || "",
        safetyDeposit: asset.safetyDeposit || "",
        monthsPaid: 0,
      }));
    }
  }, [asset]);

  const updateAssetMutation = useMutation({
    mutationFn: async (formData) => {
      const response = await api.put(`/assets/${id}`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['assetDetail', id]);
      setShowEditModal(false);
      resetEditForm();
      showToast("Asset Updated", "Changes to the hardware specifications were successfully saved.", "success");
    },
    onError: (err) => {
      setFormError(err.response?.data?.message || 'Error updating asset.');
      showToast("Update Failed", err.response?.data?.message || 'Error updating asset.', "error");
    },
  });

  const resetEditForm = () => {
    setEditAsset({
      brand: '',
      model: '',
      category: 'Laptop',
      serialNumber: '',
      macAddress: '',
      rentalPrice: '',
      safetyDeposit: '',
    });
    setEditWarrantyInfo({
      expiryDate: '',
      contactPerson: '',
      contactInfo: '',
      notes: '',
    });
    setEditSpecFields({
      cpu: '',
      ram: '',
      storage: '',
      os: '',
      display: '',
      generalNotes: '',
    });
    imagePreviews.forEach((url) => URL.revokeObjectURL(url));
    setImagePreviews([]);
    setSelectedFiles([]);
    setExistingImages([]);
    setFormError(null);
  };

  const handleEditClick = () => {
    setEditAsset({
      brand: asset.brand || '',
      model: asset.model || '',
      category: asset.category || 'Laptop',
      serialNumber: asset.serialNumber || '',
      macAddress: asset.macAddress || '',
      rentalPrice: asset.rentalPrice || '',
      safetyDeposit: asset.safetyDeposit || '',
    });

    const specs = asset.specifications || {};
    setEditSpecFields({
      cpu: specs.cpu || '',
      ram: specs.ram || '',
      storage: specs.storage || '',
      os: specs.os || '',
      display: specs.display || '',
      cores: specs.cores || '',
      frequency: specs.frequency || '',
      socket: specs.socket || '',
      cache: specs.cache || '',
      tdp: specs.tdp || '',
      resolution: specs.resolution || '',
      refreshRate: specs.refreshRate || '',
      panelType: specs.panelType || '',
      size: specs.size || '',
      inputs: specs.inputs || '',
      monitorSize: specs.monitorSize || '',
      monitorResolution: specs.monitorResolution || '',
      generalNotes: specs.generalNotes || '',
    });

    const w = specs.warranty || {};
    setEditWarrantyInfo({
      expiryDate: typeof w === 'object' ? w.expiryDate || '' : '',
      contactPerson: typeof w === 'object' ? w.contactPerson || '' : '',
      contactInfo: typeof w === 'object' ? w.contactInfo || '' : '',
      notes: typeof w === 'object' ? w.notes || '' : typeof w === 'string' ? w : '',
    });

    imagePreviews.forEach((url) => URL.revokeObjectURL(url));
    setImagePreviews([]);
    setSelectedFiles([]);
    setExistingImages(asset.images || []);
    setFormError(null);
    setShowEditModal(true);
  };

  const handleDeleteExistingImage = (imageId) => {
    setExistingImages(prev => prev.filter(img => img.id !== imageId));
  };

  const handleEditSubmit = (e) => {
    e.preventDefault();
    setFormError(null);

    if (!editAsset.brand || !editAsset.model || !editAsset.serialNumber || !editAsset.macAddress || !editAsset.rentalPrice || !editAsset.safetyDeposit) {
      setFormError('Please fill in all required fields.');
      return;
    }

    const formData = new FormData();
    formData.append('brand', editAsset.brand);
    formData.append('model', editAsset.model);
    formData.append('category', editAsset.category);
    formData.append('serialNumber', editAsset.serialNumber);
    formData.append('macAddress', editAsset.macAddress);
    formData.append('rentalPrice', editAsset.rentalPrice);
    formData.append('safetyDeposit', editAsset.safetyDeposit);

    const specifications = {
      ...editSpecFields,
      warranty: {
        expiryDate: editWarrantyInfo.expiryDate,
        contactPerson: editWarrantyInfo.contactPerson,
        contactInfo: editWarrantyInfo.contactInfo,
        notes: editWarrantyInfo.notes,
      },
    };
    formData.append('specifications', JSON.stringify(specifications));

    // Send remaining existing image IDs to retain
    const retainedImageIds = existingImages.map(img => img.id);
    formData.append('retainedImageIds', JSON.stringify(retainedImageIds));

    selectedFiles.forEach((file) => {
      formData.append('images', file);
    });

    updateAssetMutation.mutate(formData);
  };

  const handleFileChange = (e) => {
    if (e.target.files) {
      const filesArray = Array.from(e.target.files);
      imagePreviews.forEach((url) => URL.revokeObjectURL(url));
      setSelectedFiles(filesArray);
      setImagePreviews(filesArray.map(file => URL.createObjectURL(file)));
    }
  };

  const removeFile = (idx) => {
    URL.revokeObjectURL(imagePreviews[idx]);
    setSelectedFiles(prev => prev.filter((_, i) => i !== idx));
    setImagePreviews(prev => prev.filter((_, i) => i !== idx));
  };

  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col">
        <Topbar title="Loading Asset Details..." />
        <div className="flex-1 flex items-center justify-center">
          <Loader2 size={36} className="animate-spin text-primary" />
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex-1 flex flex-col">
        <Topbar title="Error" />
        <div className="flex-1 p-8 flex items-center justify-center">
          <div className="bg-danger-light border border-danger border-opacity-15 p-6 rounded-xl max-w-md flex flex-col items-center gap-3 text-center">
            <AlertCircle size={32} className="text-danger" />
            <h3 className="font-bold text-text-main">Asset Not Found</h3>
            <p className="text-xs text-text-muted">{error?.message || 'Verify the ID and database connection.'}</p>
            <Link to="/assets" className="mt-2 text-xs bg-primary text-white px-4 py-2 rounded-lg font-bold">
              Back to Inventory
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const primaryImage = asset.images?.find((img) => img.isPrimary) || asset.images?.[0];
  const activeAllocation = asset.allocations?.find((a) => !a.actualReturnDate);
  const leaseHistory = asset.allocations || [];

  const statusColors = {
    Available: 'bg-success-light text-success border-success',
    Leased: 'bg-primary-light text-primary border-primary',
    'In Repair': 'bg-warning-light text-warning border-warning',
    Retired: 'bg-danger-light text-danger border-danger',
  };

  const handleLogSubmit = (e) => {
    e.preventDefault();
    setFormError(null);

    if (!logDetails.details) {
      setFormError('Please enter log activity details.');
      return;
    }

    addLogMutation.mutate({
      actionType: logDetails.actionType,
      details: logDetails.details,
      cost: logDetails.cost ? parseFloat(logDetails.cost) : 0,
      status: logDetails.status,
    });
  };

  const handleReturnSubmit = (e) => {
    e.preventDefault();
    setFormError(null);
    returnAssetMutation.mutate(returnDetails);
  };

  return (
    <div className="flex-1 flex flex-col pb-8">
      <Topbar
        title={`Asset Detail: ${asset.brand} ${asset.model}`}
        backPath="/assets"
        backLabel="Back to Inventory"
      />

      {/* Detail Header metadata */}
      <div className="px-8 py-3 bg-white border-b border-border-main flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-text-muted">
        <span>Serial No: <strong className="text-text-main font-mono">{asset.serialNumber}</strong></span>
        <span className="w-px h-3 bg-border-main hidden sm:inline" />
        <span>MAC Address: <strong className="text-text-main font-mono">{asset.macAddress}</strong></span>
        <span className="w-px h-3 bg-border-main hidden sm:inline" />
        <span>Category: <strong className="text-text-main">{asset.category}</strong></span>
        <span className="w-px h-3 bg-border-main hidden sm:inline" />
        <span>Monthly Rate: <strong className="text-text-main">₹{parseFloat(asset.rentalPrice || 0).toFixed(2)}</strong></span>
        <span className="w-px h-3 bg-border-main hidden sm:inline" />
        <span>Safety Deposit: <strong className="text-text-main">₹{parseFloat(asset.safetyDeposit || 0).toFixed(2)}</strong></span>
        <span className="w-px h-3 bg-border-main hidden sm:inline" />
        <span className="flex items-center gap-1.5">
          Status: 
          <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full border border-opacity-20 ${statusColors[asset.currentStatus]}`}>
            {asset.currentStatus}
          </span>
        </span>
      </div>

      <div className="px-8 mt-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          
          {/* Left Column (2/3 width) - Specs and Maintenance */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* System Specs Card */}
            <div className="bg-white border border-border-main rounded-xl p-6 shadow-sm">
              <div className="flex items-center justify-between border-b border-border-main pb-3 mb-4">
                <h3 className="text-sm font-bold text-text-main">
                  System Specifications
                </h3>
                <button
                  onClick={handleEditClick}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-neutral-bg hover:bg-border-main border border-border-main text-text-main rounded-lg text-xs font-semibold focus:outline-none transition-colors cursor-pointer"
                >
                  <Pencil size={14} />
                  <span>Edit Details</span>
                </button>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Image Section (Carousel) */}
                <div className="md:col-span-1 flex flex-col gap-3">
                  {asset.images && asset.images.length > 0 ? (
                    <>
                      <div className="relative aspect-square border border-border-main bg-neutral-bg rounded-xl overflow-hidden group">
                        <img
                          src={asset.images[activeImageIdx]?.imagePath}
                          alt={`Device Image ${activeImageIdx + 1}`}
                          className="w-full h-full object-cover transition-all duration-300"
                        />
                        {asset.images.length > 1 && (
                          <>
                            {/* Left Navigation Arrow */}
                            <button
                              type="button"
                              onClick={() =>
                                setActiveImageIdx((prev) =>
                                  prev === 0 ? asset.images.length - 1 : prev - 1
                                )
                              }
                              className="absolute left-2 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white text-text-main hover:text-primary rounded-full p-1.5 shadow-md border border-border-main opacity-0 group-hover:opacity-100 transition-opacity duration-200 cursor-pointer"
                            >
                              <ChevronLeft size={16} />
                            </button>
                            {/* Right Navigation Arrow */}
                            <button
                              type="button"
                              onClick={() =>
                                setActiveImageIdx((prev) =>
                                  prev === asset.images.length - 1 ? 0 : prev + 1
                                )
                              }
                              className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white text-text-main hover:text-primary rounded-full p-1.5 shadow-md border border-border-main opacity-0 group-hover:opacity-100 transition-opacity duration-200 cursor-pointer"
                            >
                              <ChevronRight size={16} />
                            </button>
                            {/* Number Indicator badge */}
                            <span className="absolute bottom-2 right-2 bg-black/60 text-white text-[9px] px-2 py-0.5 rounded-full font-bold">
                              {activeImageIdx + 1} / {asset.images.length}
                            </span>
                          </>
                        )}
                      </div>
                      
                      {/* Carousel Mini-Thumbnails Row */}
                      {asset.images.length > 1 && (
                        <div className="flex flex-wrap gap-2 justify-center">
                          {asset.images.map((img, idx) => (
                            <button
                              key={img.id}
                              type="button"
                              onClick={() => setActiveImageIdx(idx)}
                              className={`w-10 h-10 rounded-lg overflow-hidden border transition-all cursor-pointer ${
                                activeImageIdx === idx
                                  ? 'ring-2 ring-primary border-transparent'
                                  : 'border-border-main hover:border-text-muted'
                              }`}
                            >
                              <img
                                src={img.imagePath}
                                alt="Thumbnail"
                                className="w-full h-full object-cover"
                              />
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="w-full aspect-square rounded-xl border border-border-main bg-neutral-bg flex flex-col items-center justify-center text-text-muted">
                      <Laptop size={48} className="stroke-[1.5]" />
                      <span className="text-[10px] mt-2 font-medium">No Image Uploaded</span>
                    </div>
                  )}
                </div>

                {/* Specs List */}
                <div className="md:col-span-2 space-y-2">
                  <div className="grid grid-cols-2 py-1.5 border-b border-neutral-bg text-xs">
                    <span className="text-text-muted font-medium">Brand / Manufacturer</span>
                    <span className="text-text-main font-semibold">{asset.brand}</span>
                  </div>
                  <div className="grid grid-cols-2 py-1.5 border-b border-neutral-bg text-xs">
                    <span className="text-text-muted font-medium">Model / Version</span>
                    <span className="text-text-main font-semibold">{asset.model}</span>
                  </div>
                  {/* Dynamic specs loop matching category */}
                  {(CATEGORY_SPECS[asset.category] || []).map((spec) => {
                    const value = asset.specifications?.[spec.key];
                    return (
                      <div key={spec.key} className="grid grid-cols-2 py-1.5 border-b border-neutral-bg text-xs">
                        <span className="text-text-muted font-medium">{spec.label}</span>
                        <span className="text-text-main font-semibold">{value || 'N/A'}</span>
                      </div>
                    );
                  })}
                  {/* Warranty display */}
                  <div className="border-t border-neutral-bg pt-3 mt-3">
                    <h5 className="text-[10px] font-bold text-text-muted uppercase tracking-wider mb-2">Warranty & Support Details</h5>
                    {typeof asset.specifications?.warranty === 'object' && asset.specifications.warranty ? (
                      <div className="grid grid-cols-2 gap-y-3 gap-x-4 text-xs">
                        <div className="flex flex-col">
                          <span className="text-[10px] text-text-muted mb-0.5">Expiry Date</span>
                          <span className="text-text-main font-semibold">
                            {asset.specifications.warranty.expiryDate ? new Date(asset.specifications.warranty.expiryDate).toLocaleDateString(undefined, { dateStyle: 'medium' }) : 'N/A'}
                          </span>
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[10px] text-text-muted mb-0.5">Support Contact / Partner</span>
                          <span className="text-text-main font-semibold">{asset.specifications.warranty.contactPerson || 'N/A'}</span>
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[10px] text-text-muted mb-0.5">Support Email / Phone</span>
                          <span className="text-text-main font-semibold">{asset.specifications.warranty.contactInfo || 'N/A'}</span>
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[10px] text-text-muted mb-0.5">Terms / Notes</span>
                          <span className="text-text-main font-semibold">{asset.specifications.warranty.notes || 'N/A'}</span>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 text-xs">
                        <span className="text-text-muted font-medium">Coverage Details</span>
                        <span className="text-text-main font-semibold">{asset.specifications?.warranty || 'No active warranty details'}</span>
                      </div>
                    )}
                  </div>

                  {/* General Notes display */}
                  {asset.specifications?.generalNotes && (
                    <div className="border-t border-neutral-bg pt-3 mt-3">
                      <h5 className="text-[10px] font-bold text-text-muted uppercase tracking-wider mb-1.5">Asset Notes</h5>
                      <p className="text-xs text-text-main leading-relaxed bg-neutral-bg p-2.5 rounded-lg border border-border-main">
                        {asset.specifications.generalNotes}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Maintenance Logs Card */}
            <div className="bg-white border border-border-main rounded-xl p-6 shadow-sm flex flex-col">
              <div className="flex items-center justify-between border-b border-border-main pb-3 mb-4">
                <h3 className="text-sm font-bold text-text-main">
                  Maintenance & Upgrade Logs
                </h3>
                <button
                  onClick={() => setShowLogModal(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-primary-light hover:bg-opacity-80 text-primary rounded-lg text-xs font-semibold focus:outline-none transition-colors cursor-pointer"
                >
                  <Plus size={14} />
                  <span>Log Activity</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-neutral-bg border-b border-border-main">
                      <th className="px-4 py-2 text-[10px] font-bold text-text-muted">Date</th>
                      <th className="px-4 py-2 text-[10px] font-bold text-text-muted">Type</th>
                      <th className="px-4 py-2 text-[10px] font-bold text-text-muted">Activity Details</th>
                      <th className="px-4 py-2 text-[10px] font-bold text-text-muted">Cost</th>
                      <th className="px-4 py-2 text-[10px] font-bold text-text-muted">Status</th>
                      <th className="px-4 py-2 text-[10px] font-bold text-text-muted">Logged By</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-main">
                    {asset.maintenanceLogs && asset.maintenanceLogs.length > 0 ? (
                      asset.maintenanceLogs.map((log) => (
                        <tr key={log.id} className="text-xs hover:bg-neutral-bg">
                          <td className="px-4 py-2.5 text-text-muted">
                            {new Date(log.date).toLocaleDateString()}
                          </td>
                          <td className="px-4 py-2.5 font-semibold text-text-main">
                            {log.actionType}
                          </td>
                          <td className="px-4 py-2.5 text-text-main">
                            {log.details}
                          </td>
                          <td className="px-4 py-2.5 text-text-muted">
                            ₹{parseFloat(log.cost).toFixed(2)}
                          </td>
                          <td className="px-4 py-2.5">
                            <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold border border-opacity-10 ${
                              log.status === 'Completed' ? 'bg-success-light text-success border-success' : 'bg-warning-light text-warning border-warning'
                            }`}>
                              {log.status}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 text-text-muted">
                            {log.logger?.name}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="6" className="px-4 py-8 text-center text-xs text-text-muted">
                          No maintenance or upgrades logged for this device.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

          </div>

          {/* Right Column (1/3 width) - Current Client & Timeline */}
          <div className="space-y-6">
            
            {/* Current Client Assignment Card */}
            <div className="bg-white border border-border-main rounded-xl p-6 shadow-sm">
              <h3 className="text-sm font-bold text-text-main border-b border-border-main pb-3 mb-4">
                Current Assignment
              </h3>

              {activeAllocation ? (
                <div className="space-y-4">
                  {/* Client name / type — clickable to Client Detail */}
                  <Link
                    to={`/clients/${activeAllocation.client?.id}`}
                    className="flex items-center gap-3 group hover:bg-primary-light rounded-xl p-2 -m-2 transition-colors"
                  >
                    <div className="w-10 h-10 rounded-full bg-primary-light text-primary text-sm font-bold flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-colors">
                      {activeAllocation.client?.name?.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-primary group-hover:underline">{activeAllocation.client?.name}</h4>
                      <p className="text-[10px] text-text-muted capitalize">{activeAllocation.client?.clientType}</p>
                    </div>
                  </Link>

                  {/* Location Info */}
                  <div className="space-y-2 border-t border-b border-neutral-bg py-3 text-xs">
                    <div className="flex items-start gap-2.5">
                      <MapPin size={14} className="text-text-muted shrink-0 mt-0.5" />
                      <div>
                        <p className="text-text-main font-medium">{activeAllocation.client?.streetAddress}</p>
                        <p className="text-[10px] text-text-muted">{activeAllocation.client?.city}, {activeAllocation.client?.state} {activeAllocation.client?.zipCode}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <Mail size={14} className="text-text-muted" />
                      <span className="text-text-main">{activeAllocation.client?.email}</span>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <Phone size={14} className="text-text-muted" />
                      <span className="text-text-main">{activeAllocation.client?.phone}</span>
                    </div>

                    {activeAllocation.client?.contactName && (
                      <div className="flex items-center gap-2.5">
                        <User size={14} className="text-text-muted" />
                        <span className="text-text-main font-medium">SPOC: {activeAllocation.client.contactName}</span>
                      </div>
                    )}
                  </div>

                  {/* Handover Details */}
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-text-muted">Handover Date</span>
                      <span className="text-text-main font-semibold">{new Date(activeAllocation.handoverDate).toLocaleDateString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-text-muted">Expected Return</span>
                      <span className="text-text-main font-semibold">
                        {activeAllocation.expectedReturnDate 
                          ? new Date(activeAllocation.expectedReturnDate).toLocaleDateString()
                          : <span className="text-text-muted italic">Indefinite</span>
                        }
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-text-muted">Condition Out</span>
                      <span className="text-text-main font-semibold">{activeAllocation.handoverCondition}</span>
                    </div>
                  </div>

                  {/* Return action trigger */}
                  <button
                    onClick={() => setShowReturnModal(true)}
                    className="w-full mt-3 bg-danger hover:bg-danger-hover text-white py-2 rounded-lg text-xs font-semibold transition-colors focus:outline-none flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw size={12} />
                    <span>Return / Checkout In</span>
                  </button>
                </div>
              ) : (
                <div className="py-6 flex flex-col items-center justify-center text-center text-text-muted space-y-2">
                  <Clock size={28} className="stroke-[1.5]" />
                  <p className="text-xs font-medium">
                    {asset.currentStatus === 'In Repair' ? 'In Repair' : asset.currentStatus === 'Retired' ? 'Retired' : 'In Stock / Available'}
                  </p>
                  <p className="text-[10px] max-w-[200px]">
                    {asset.currentStatus === 'Available'
                      ? 'This asset is currently in the warehouse inventory. You can allocate it to a client.'
                      : `This asset is currently ${asset.currentStatus.toLowerCase()} and cannot be leased.`}
                  </p>
                  {asset.currentStatus === 'Available' && (
                    <button
                      onClick={handleLeaseClick}
                      className="w-full mt-3 bg-primary hover:bg-primary-hover text-white py-2 rounded-lg text-xs font-semibold transition-colors focus:outline-none flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Plus size={12} />
                      <span>Allocate / Lease Out</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Rental Lifecycle Timeline Card */}
            <div className="bg-white border border-border-main rounded-xl p-6 shadow-sm">
              <h3 className="text-sm font-bold text-text-main border-b border-border-main pb-3 mb-4">
                Rental Lifecycle Timeline
              </h3>

              <div className="relative border-l border-border-main pl-4 space-y-6">
                {leaseHistory.length > 0 ? (
                  leaseHistory.map((history) => {
                    const isCurrent = !history.actualReturnDate;
                    return (
                      <div key={history.id} className="relative text-xs">
                        {/* Timeline bubble */}
                        <span className={`absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full ring-4 ring-white ${
                          isCurrent ? 'bg-primary' : 'bg-text-muted'
                        }`} />

                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-text-main">{history.client?.name}</span>
                            <span className="text-[9px] text-text-muted font-semibold">
                              {isCurrent ? 'Current' : 'Returned'}
                            </span>
                          </div>
                          <p className="text-[10px] text-text-muted leading-tight">
                            {new Date(history.handoverDate).toLocaleDateString()} - {
                              history.actualReturnDate ? new Date(history.actualReturnDate).toLocaleDateString() : 'Present'
                            }
                          </p>
                          <p className="text-[10px] text-text-muted leading-tight">
                            Location: {history.client?.city}, {history.client?.state}
                          </p>
                          {history.returnCondition && (
                            <p className="text-[10px] text-text-main leading-none mt-1">
                              Returned in: <strong className="font-semibold">{history.returnCondition}</strong>
                            </p>
                          )}
                          {history.notes && (
                            <p className="text-[9px] italic text-text-muted bg-neutral-bg p-1.5 rounded-md mt-1 border border-border-main leading-tight">
                              "{history.notes}"
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <p className="text-xs text-text-muted py-2">No lease history found.</p>
                )}
              </div>
            </div>

          </div>

        </div>
      </div>

      {/* Modal: Log Maintenance/Upgrade */}
      {showLogModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white border border-border-main rounded-2xl w-full max-w-md shadow-2xl flex flex-col">
            <div className="p-6 border-b border-border-main flex items-center justify-between">
              <h2 className="text-sm font-bold text-text-main">Log Maintenance / Upgrade Activity</h2>
              <button
                onClick={() => setShowLogModal(false)}
                className="p-1.5 text-text-muted hover:bg-neutral-bg rounded-lg hover:text-text-main transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleLogSubmit} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 bg-danger-light border border-danger border-opacity-20 rounded-xl text-xs font-semibold text-danger flex items-center gap-2">
                  <AlertCircle size={14} />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-text-muted mb-1">Action Type <span className="text-danger">*</span></label>
                  <select
                    value={logDetails.actionType}
                    onChange={(e) => setLogDetails({ ...logDetails, actionType: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                  >
                    <option value="Repair">Repair</option>
                    <option value="Upgrade">Upgrade</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-text-muted mb-1">Status</label>
                  <select
                    value={logDetails.status}
                    onChange={(e) => setLogDetails({ ...logDetails, status: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                  >
                    <option value="Completed">Completed</option>
                    <option value="Pending">Pending</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-text-muted mb-1">Cost (₹)</label>
                <input
                  type="number"
                  placeholder="0.00"
                  step="0.01"
                  value={logDetails.cost}
                  onChange={(e) => setLogDetails({ ...logDetails, cost: e.target.value })}
                  className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-text-muted mb-1">Details <span className="text-danger">*</span></label>
                <textarea
                  placeholder="e.g. SSD upgraded from 512GB to 1TB NVMe PCIe 4.0, screen hinge fixed, replaced broken keys..."
                  required
                  value={logDetails.details}
                  onChange={(e) => setLogDetails({ ...logDetails, details: e.target.value })}
                  rows="3"
                  className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowLogModal(false)}
                  className="px-4 py-2 border border-border-main hover:bg-neutral-bg text-text-main rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addLogMutation.isLoading}
                  className="px-4 py-2 bg-primary hover:bg-primary-hover text-white rounded-lg text-xs font-semibold shadow-sm focus:outline-none transition-colors duration-200 flex items-center gap-1.5 disabled:opacity-75 cursor-pointer"
                >
                  {addLogMutation.isLoading ? (
                    <>
                      <Loader2 size={12} className="animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>Save Log</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Process Return Checkout */}
      {showReturnModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white border border-border-main rounded-2xl w-full max-w-md shadow-2xl flex flex-col">
            <div className="p-6 border-b border-border-main flex items-center justify-between">
              <h2 className="text-sm font-bold text-text-main">Return Asset / Checkout In</h2>
              <button
                onClick={() => setShowReturnModal(false)}
                className="p-1.5 text-text-muted hover:bg-neutral-bg rounded-lg hover:text-text-main transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleReturnSubmit} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 bg-danger-light border border-danger border-opacity-20 rounded-xl text-xs font-semibold text-danger flex items-center gap-2">
                  <AlertCircle size={14} />
                  <span>{formError}</span>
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
                  <option value="Fair">Fair (Degraded battery, scratch, etc.)</option>
                  <option value="Damaged">Damaged (Requires maintenance repair)</option>
                </select>
                <p className="text-[10px] text-text-muted mt-1 leading-tight">
                  Note: Choosing **Damaged** will automatically mark the device status as **In Repair** and flag it for repair.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-text-muted mb-1">Return Notes / Comments</label>
                <textarea
                  placeholder="Notes on return condition, accessories check, etc..."
                  value={returnDetails.notes}
                  onChange={(e) => setReturnDetails({ ...returnDetails, notes: e.target.value })}
                  rows="3"
                  className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowReturnModal(false);
                    setReturnDetails({ returnCondition: 'Excellent', notes: '' });
                  }}
                  className="px-4 py-2 border border-border-main hover:bg-neutral-bg text-text-main rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={returnAssetMutation.isLoading}
                  className="px-4 py-2 bg-primary hover:bg-primary-hover text-white rounded-lg text-xs font-semibold shadow-sm focus:outline-none transition-colors duration-200 flex items-center gap-1.5 disabled:opacity-75 cursor-pointer"
                >
                  {returnAssetMutation.isLoading ? (
                    <>
                      <Loader2 size={12} className="animate-spin" />
                      <span>Processing...</span>
                    </>
                  ) : (
                    <span>Process Return</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Asset */}
      {showEditModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white border border-border-main rounded-2xl w-full max-w-2xl shadow-2xl flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-border-main flex items-center justify-between">
              <h2 className="text-sm font-bold text-text-main">Edit Hardware Asset</h2>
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

            <form onSubmit={handleEditSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
              {formError && (
                <div className="p-3 bg-danger-light border border-danger border-opacity-20 rounded-xl text-xs font-semibold text-danger flex items-center gap-2">
                  <AlertCircle size={14} />
                  <span>{formError}</span>
                </div>
              )}

              {/* Core fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-text-muted mb-1">Brand <span className="text-danger">*</span></label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Lenovo, Apple, Dell"
                    value={editAsset.brand}
                    onChange={(e) => setEditAsset({ ...editAsset, brand: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-text-muted mb-1">Model <span className="text-danger">*</span></label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. ThinkPad X1 Carbon"
                    value={editAsset.model}
                    onChange={(e) => setEditAsset({ ...editAsset, model: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-text-muted mb-1">Category <span className="text-danger">*</span></label>
                  <select
                    value={editAsset.category}
                    onChange={(e) => {
                      const newCat = e.target.value;
                      setEditAsset({ ...editAsset, category: newCat });
                      const emptySpecs = {};
                      (CATEGORY_SPECS[newCat] || []).forEach(spec => {
                        emptySpecs[spec.key] = '';
                      });
                      setEditSpecFields(emptySpecs);
                    }}
                    className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                  >
                    <option value="Laptop">Laptop</option>
                    <option value="CPU">CPU</option>
                    <option value="Monitor">Monitor</option>
                    <option value="CPU with Monitor">CPU with Monitor</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-text-muted mb-1">Serial Number <span className="text-danger">*</span></label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. LSN-987654-A"
                    value={editAsset.serialNumber}
                    onChange={(e) => setEditAsset({ ...editAsset, serialNumber: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-text-muted mb-1">MAC Address <span className="text-danger">*</span></label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 00:1A:2B:3C:4D:5E"
                    value={editAsset.macAddress}
                    onChange={(e) => setEditAsset({ ...editAsset, macAddress: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-text-muted mb-1">Rental Price (MRC) (₹ / month) <span className="text-danger">*</span></label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="e.g. 85.00"
                    value={editAsset.rentalPrice}
                    onChange={(e) => setEditAsset({ ...editAsset, rentalPrice: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-text-muted mb-1">Safety Deposit (₹) <span className="text-danger">*</span></label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="e.g. 200.00"
                    value={editAsset.safetyDeposit}
                    onChange={(e) => setEditAsset({ ...editAsset, safetyDeposit: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              {/* Specs block */}
              <div className="border-t border-border-main pt-4">
                <h4 className="text-xs font-bold text-text-main mb-2">Technical Specifications ({editAsset.category})</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {(CATEGORY_SPECS[editAsset.category] || []).map((spec) => (
                    <div key={spec.key}>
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
                  <div className="sm:col-span-2 border-t border-dashed border-border-main pt-3 mt-1">
                    <h5 className="text-[11px] font-bold text-text-main mb-3 uppercase tracking-wider">Warranty & Support Details</h5>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-text-muted mb-1">Warranty Expiry Date</label>
                        <input
                          type="date"
                          value={editWarrantyInfo.expiryDate}
                          onChange={(e) => setEditWarrantyInfo({ ...editWarrantyInfo, expiryDate: e.target.value })}
                          className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-text-muted mb-1">Warranty Provider / Contact</label>
                        <input
                          type="text"
                          placeholder="e.g. Dell India Support / Lenovo Support"
                          value={editWarrantyInfo.contactPerson}
                          onChange={(e) => setEditWarrantyInfo({ ...editWarrantyInfo, contactPerson: e.target.value })}
                          className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-text-muted mb-1">Contact Email / Phone</label>
                        <input
                          type="text"
                          placeholder="e.g. support@dell.com / 1800-123-456"
                          value={editWarrantyInfo.contactInfo}
                          onChange={(e) => setEditWarrantyInfo({ ...editWarrantyInfo, contactInfo: e.target.value })}
                          className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-text-muted mb-1">Warranty Details / Notes</label>
                        <input
                          type="text"
                          placeholder="e.g. Covers accidental damage / onsite support"
                          value={editWarrantyInfo.notes}
                          onChange={(e) => setEditWarrantyInfo({ ...editWarrantyInfo, notes: e.target.value })}
                          className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Existing images list */}
              {existingImages.length > 0 && (
                <div className="border-t border-border-main pt-4">
                  <label className="block text-xs font-semibold text-text-muted mb-2">Current Images (Saved)</label>
                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-3">
                    {existingImages.map((img) => (
                      <div key={img.id} className="relative aspect-square border border-border-main rounded-xl overflow-hidden group bg-neutral-bg">
                        <img
                          src={img.imagePath}
                          alt="Asset Device"
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => handleDeleteExistingImage(img.id)}
                          className="absolute top-1 right-1 bg-black/60 hover:bg-black/85 text-white rounded-full p-1 transition-colors cursor-pointer"
                          title="Delete saved image"
                        >
                          <X size={10} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* File upload */}
              <div className="border-t border-border-main pt-4">
                <label className="block text-xs font-semibold text-text-muted mb-1">Add More Images</label>
                <div className="border-2 border-dashed border-border-main rounded-lg p-5 flex flex-col items-center justify-center bg-neutral-bg hover:border-primary transition-colors cursor-pointer relative">
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handleFileChange}
                    className="absolute inset-0 opacity-0 cursor-pointer"
                  />
                  <Upload size={24} className="text-text-muted mb-1" />
                  <span className="text-xs text-text-main font-semibold">Click to select files</span>
                  <span className="text-[10px] text-text-muted mt-0.5">Supports PNG, JPG, JPEG, WEBP</span>
                </div>
                {imagePreviews.length > 0 && (
                  <div className="mt-3">
                    <p className="text-[10px] font-bold text-text-muted uppercase tracking-wider mb-2">New Images to Upload:</p>
                    <div className="grid grid-cols-4 sm:grid-cols-6 gap-3">
                      {selectedFiles.map((file, idx) => (
                        <div key={idx} className="relative aspect-square border border-border-main rounded-xl overflow-hidden group bg-neutral-bg">
                          <img
                            src={imagePreviews[idx]}
                            alt={file.name}
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => removeFile(idx)}
                            className="absolute top-1 right-1 bg-black/60 hover:bg-black/85 text-white rounded-full p-1 transition-colors cursor-pointer"
                            title="Remove image"
                          >
                            <X size={10} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* General Notes */}
              <div className="border-t border-border-main pt-4">
                <label className="block text-xs font-semibold text-text-muted mb-1">General Notes (Optional)</label>
                <textarea
                  placeholder="Enter any additional details, condition notes, or comments about this asset..."
                  value={editSpecFields.generalNotes || ''}
                  onChange={(e) => setEditSpecFields({ ...editSpecFields, generalNotes: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary resize-none"
                />
              </div>

              {/* Form submit */}
              <div className="border-t border-border-main pt-4 flex items-center justify-end gap-3">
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
                  disabled={updateAssetMutation.isLoading}
                  className="px-4 py-2 bg-primary hover:bg-primary-hover text-white rounded-lg text-xs font-semibold shadow-sm focus:outline-none transition-colors duration-200 flex items-center gap-1.5 disabled:opacity-75 cursor-pointer"
                >
                  {updateAssetMutation.isLoading ? (
                    <>
                      <Loader2 size={12} className="animate-spin" />
                      <span>Saving Changes...</span>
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

      {/* Modal: Quick Lease Checkout */}
      {showLeaseModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white border border-border-main rounded-2xl w-full max-w-md shadow-2xl flex flex-col">
            <div className="p-6 border-b border-border-main flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-text-main">
                  Allocate Asset
                </h2>
                <p className="text-[10px] text-text-muted mt-0.5">
                  Leasing:{" "}
                  <strong className="text-text-main font-semibold">
                    {asset?.brand} {asset?.model}
                  </strong>
                </p>
              </div>
              <button
                onClick={() => {
                  setShowLeaseModal(false);
                  resetLeaseForm();
                }}
                className="p-1.5 text-text-muted hover:bg-neutral-bg rounded-lg hover:text-text-main transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleLeaseSubmit} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 bg-danger-light border border-danger border-opacity-20 rounded-xl text-xs font-semibold text-danger flex items-center gap-2">
                  <AlertCircle size={14} />
                  <span>{formError}</span>
                </div>
              )}

              <div className="relative">
                <label className="block text-xs font-semibold text-text-muted mb-1 flex items-center justify-between">
                  <span>Select Client <span className="text-danger">*</span></span>
                  <button
                    type="button"
                    onClick={() => setShowQuickClientModal(true)}
                    className="text-[10px] text-primary hover:underline font-bold flex items-center gap-0.5"
                  >
                    <Plus size={10} />
                    <span>Create New Client</span>
                  </button>
                </label>
                <input
                  type="text"
                  placeholder="Type to search client..."
                  value={clientSearch}
                  onChange={(e) => {
                    setClientSearch(e.target.value);
                    setShowClientDropdown(true);
                  }}
                  onFocus={() => setShowClientDropdown(true)}
                  className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                />
                
                {showClientDropdown && (
                  <>
                    <div 
                      className="fixed inset-0 z-40 bg-transparent"
                      onClick={() => setShowClientDropdown(false)}
                    />
                    <div className="absolute left-0 right-0 mt-1 bg-white border border-border-main rounded-lg shadow-lg max-h-48 overflow-y-auto z-50 divide-y divide-neutral-bg">
                      {(() => {
                        const query = clientSearch.toLowerCase();
                        const filtered = (clients || []).filter(cl => 
                          cl.name.toLowerCase().includes(query) ||
                          cl.email.toLowerCase().includes(query) ||
                          cl.phone.toLowerCase().includes(query) ||
                          (cl.contactName && cl.contactName.toLowerCase().includes(query))
                        );
                        
                        if (filtered.length === 0) {
                          return (
                            <div className="p-3 text-center text-xs text-text-muted">
                              No clients found
                            </div>
                          );
                        }
                        
                        return filtered.map(cl => (
                          <div
                            key={cl.id}
                            onClick={() => {
                              setLeaseDetails({ ...leaseDetails, clientId: cl.id });
                              setClientSearch(cl.name);
                              setShowClientDropdown(false);
                            }}
                            className="p-2 hover:bg-neutral-bg text-xs cursor-pointer flex flex-col transition-colors duration-150"
                          >
                            <span className="font-bold text-text-main">{cl.name}</span>
                            <span className="text-[10px] text-text-muted mt-0.5">
                              SPOC: {cl.contactName || 'N/A'} | {cl.email} | {cl.phone}
                            </span>
                          </div>
                        ));
                      })()}
                    </div>
                  </>
                )}
              </div>

              {/* Pricing & Advance months paid */}
              <div className="grid grid-cols-3 gap-3 border-t border-border-main pt-3">
                <div>
                  <label className="block text-[10px] font-semibold text-text-muted mb-1">
                    Negotiated MRC (₹)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={leaseDetails.rentalPrice}
                    onChange={(e) => setLeaseDetails({ ...leaseDetails, rentalPrice: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-text-muted mb-1">
                    Deposit (₹)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={leaseDetails.safetyDeposit}
                    onChange={(e) => setLeaseDetails({ ...leaseDetails, safetyDeposit: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-text-muted mb-1">
                    Advance Months Paid
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={leaseDetails.monthsPaid}
                    onChange={(e) => setLeaseDetails({ ...leaseDetails, monthsPaid: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 border-t border-border-main pt-3">
                <div>
                  <label className="block text-xs font-semibold text-text-muted mb-1">
                    Lease Start Date <span className="text-danger">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={leaseDetails.handoverDate}
                    onChange={(e) =>
                      setLeaseDetails({
                        ...leaseDetails,
                        handoverDate: e.target.value,
                      })
                    }
                    className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-text-muted mb-1 flex items-center justify-between">
                    <span>Expected Return</span>
                    <span className="text-[10px] text-text-muted font-normal italic">(Optional)</span>
                  </label>
                  <input
                    type="date"
                    value={leaseDetails.expectedReturnDate}
                    min={leaseDetails.handoverDate || undefined}
                    onChange={(e) =>
                      setLeaseDetails({
                        ...leaseDetails,
                        expectedReturnDate: e.target.value,
                      })
                    }
                    className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-text-muted mb-1">
                  Handover Condition
                </label>
                <select
                  value={leaseDetails.handoverCondition}
                  onChange={(e) =>
                    setLeaseDetails({
                      ...leaseDetails,
                      handoverCondition: e.target.value,
                    })
                  }
                  className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                >
                  <option value="Excellent">Excellent</option>
                  <option value="Good">Good</option>
                  <option value="Fair">Fair</option>
                  <option value="Damaged">Damaged</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-text-muted mb-1">
                  Handover Notes
                </label>
                <textarea
                  placeholder="Additional conditions, accessories bundled..."
                  value={leaseDetails.notes}
                  onChange={(e) =>
                    setLeaseDetails({ ...leaseDetails, notes: e.target.value })
                  }
                  rows="3"
                  className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowLeaseModal(false);
                    resetLeaseForm();
                  }}
                  className="px-4 py-2 border border-border-main hover:bg-neutral-bg text-text-main rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={leaseAssetMutation.isLoading}
                  className="px-4 py-2 bg-primary hover:bg-primary-hover text-white rounded-lg text-xs font-semibold shadow-sm focus:outline-none transition-colors duration-200 flex items-center gap-1.5 disabled:opacity-75 cursor-pointer"
                >
                  {leaseAssetMutation.isLoading ? (
                    <>
                      <Loader2 size={12} className="animate-spin" />
                      <span>Processing...</span>
                    </>
                  ) : (
                    <span>Allocate Lease</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Quick Client Creation */}
      {showQuickClientModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-[60] p-4">
          <div className="bg-white border border-border-main rounded-2xl w-full max-w-md shadow-2xl flex flex-col max-h-[90vh]">
            <div className="p-4 border-b border-border-main flex items-center justify-between">
              <h3 className="text-xs font-bold text-text-main">Register Client Profile</h3>
              <button 
                type="button" 
                onClick={() => setShowQuickClientModal(false)}
                className="p-1 text-text-muted hover:bg-neutral-bg rounded-lg hover:text-text-main transition-colors"
              >
                <X size={14} />
              </button>
            </div>
            
            <form onSubmit={handleQuickClientSubmit} className="p-4 space-y-3 overflow-y-auto">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-semibold text-text-muted mb-0.5">
                    Client / Company Name <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={quickClient.name}
                    onChange={(e) => setQuickClient({ ...quickClient, name: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-text-muted mb-0.5">
                    Client Type
                  </label>
                  <select
                    value={quickClient.clientType}
                    onChange={(e) => setQuickClient({ ...quickClient, clientType: e.target.value })}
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
                    value={quickClient.contactName}
                    onChange={(e) => setQuickClient({ ...quickClient, contactName: e.target.value })}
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
                    value={quickClient.email}
                    onChange={(e) => setQuickClient({ ...quickClient, email: e.target.value })}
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
                    type="text"
                    required
                    value={quickClient.phone}
                    onChange={(e) => setQuickClient({ ...quickClient, phone: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  {quickClient.clientType === 'Company' ? (
                    <>
                      <label className="block text-[10px] font-semibold text-text-muted mb-0.5">GSTIN / Tax ID</label>
                      <input
                        type="text"
                        value={quickClient.gstin || ''}
                        onChange={(e) => setQuickClient({ ...quickClient, gstin: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                      />
                    </>
                  ) : (
                    <>
                      <label className="block text-[10px] font-semibold text-text-muted mb-0.5">PAN / National ID</label>
                      <input
                        type="text"
                        value={quickClient.nationalId || ''}
                        onChange={(e) => setQuickClient({ ...quickClient, nationalId: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                      />
                    </>
                  )}
                </div>
              </div>

              {quickClient.clientType === 'Company' ? (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-semibold text-text-muted mb-0.5">Company Website</label>
                    <input
                      type="text"
                      placeholder="e.g. www.acme.com"
                      value={quickClient.website || ''}
                      onChange={(e) => setQuickClient({ ...quickClient, website: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-text-muted mb-0.5">Industry Sector</label>
                    <input
                      type="text"
                      placeholder="e.g. Logistics"
                      value={quickClient.industry || ''}
                      onChange={(e) => setQuickClient({ ...quickClient, industry: e.target.value })}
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
                      value={quickClient.alternatePhone || ''}
                      onChange={(e) => setQuickClient({ ...quickClient, alternatePhone: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-text-muted mb-0.5">Designation</label>
                    <input
                      type="text"
                      placeholder="e.g. Consultant"
                      value={quickClient.designation || ''}
                      onChange={(e) => setQuickClient({ ...quickClient, designation: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                    />
                  </div>
                </div>
              )}

              <div className="border-t border-border-main pt-2">
                <h4 className="text-[10px] font-bold text-text-muted mb-1.5">Client Location Address</h4>
                <div className="space-y-2">
                  <div>
                    <label className="block text-[9px] font-semibold text-text-muted mb-0.5">Street Address <span className="text-danger">*</span></label>
                    <input
                      type="text"
                      required
                      value={quickClient.streetAddress}
                      onChange={(e) => setQuickClient({ ...quickClient, streetAddress: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[9px] font-semibold text-text-muted mb-0.5">City <span className="text-danger">*</span></label>
                      <input
                        type="text"
                        required
                        value={quickClient.city}
                        onChange={(e) => setQuickClient({ ...quickClient, city: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] font-semibold text-text-muted mb-0.5">State <span className="text-danger">*</span></label>
                      <input
                        type="text"
                        required
                        value={quickClient.state}
                        onChange={(e) => setQuickClient({ ...quickClient, state: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] font-semibold text-text-muted mb-0.5">Zip Code <span className="text-danger">*</span></label>
                      <input
                        type="text"
                        required
                        value={quickClient.zipCode}
                        onChange={(e) => setQuickClient({ ...quickClient, zipCode: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-border-main">
                <button
                  type="button"
                  onClick={() => setShowQuickClientModal(false)}
                  className="px-3 py-1.5 border border-border-main hover:bg-neutral-bg text-text-main rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-primary hover:bg-primary-hover text-white rounded-lg text-xs font-semibold shadow-sm focus:outline-none transition-colors duration-200 cursor-pointer"
                >
                  Save & Select
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AssetDetail;
