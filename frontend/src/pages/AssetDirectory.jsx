import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import api from "../utils/api";
import { useToast } from "../context/ToastContext";
import Topbar from "../components/Topbar";
import {
  Plus,
  Filter,
  Eye,
  Key,
  Trash2,
  X,
  FileImage,
  Upload,
  AlertCircle,
  Loader2,
  CheckCircle,
  Laptop,
  Pencil,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from "lucide-react";

const CATEGORY_SPECS = {
  Laptop: [
    {
      key: "cpu",
      label: "Processor (CPU)",
      placeholder: "e.g. Intel Core i7-12700H / Apple M3",
    },
    {
      key: "ram",
      label: "System Memory (RAM)",
      placeholder: "e.g. 16GB DDR5 / 32GB",
    },
    {
      key: "storage",
      label: "Storage Capacity",
      placeholder: "e.g. 512GB NVMe SSD",
    },
    {
      key: "os",
      label: "Operating System",
      placeholder: "e.g. Windows 11 Pro / macOS",
    },
    {
      key: "display",
      label: "Display Size & Resolution",
      placeholder: 'e.g. 14" WUXGA IPS',
    },
  ],
  CPU: [
    {
      key: "cores",
      label: "Cores / Threads",
      placeholder: "e.g. 8 Cores, 16 Threads",
    },
    { key: "frequency", label: "Base Frequency", placeholder: "e.g. 3.4 GHz" },
    {
      key: "socket",
      label: "Socket Type",
      placeholder: "e.g. LGA1700 / AM5 / FCLGA4677",
    },
    { key: "cache", label: "Cache Size", placeholder: "e.g. 32MB L3 Cache" },
    {
      key: "tdp",
      label: "Thermal Design Power (TDP)",
      placeholder: "e.g. 65W / 125W",
    },
  ],
  Monitor: [
    {
      key: "resolution",
      label: "Resolution",
      placeholder: "e.g. 3840x2160 (4K UHD)",
    },
    {
      key: "refreshRate",
      label: "Refresh Rate",
      placeholder: "e.g. 60Hz / 144Hz / 240Hz",
    },
    {
      key: "panelType",
      label: "Panel Type",
      placeholder: "e.g. IPS / OLED / VA",
    },
    {
      key: "size",
      label: "Screen Size (Inches)",
      placeholder: 'e.g. 27 inches / 34" Ultrawide',
    },
    {
      key: "inputs",
      label: "Port Inputs",
      placeholder: "e.g. 2x HDMI 2.1, 1x DisplayPort 1.4",
    },
  ],
  "CPU with Monitor": [
    {
      key: "cpu",
      label: "Processor (CPU)",
      placeholder: "e.g. Intel Core i7-12700H / Xeon",
    },
    {
      key: "ram",
      label: "System Memory (RAM)",
      placeholder: "e.g. 16GB / 32GB / 64GB",
    },
    {
      key: "storage",
      label: "Storage Capacity",
      placeholder: "e.g. 1TB NVMe SSD",
    },
    {
      key: "monitorSize",
      label: "Monitor Screen Size (Inches)",
      placeholder: 'e.g. 24 inches / 27"',
    },
    {
      key: "monitorResolution",
      label: "Monitor Resolution",
      placeholder: "e.g. 1920x1080 / 2K / 4K",
    },
  ],
};

const AssetDirectory = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { showToast } = useToast();

  // Search & Filters state
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [stateFilter, setStateFilter] = useState("All");
  const [currentPage, setCurrentPage] = useState(1);

  // Sorting state
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState("DESC");

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, categoryFilter, statusFilter, stateFilter, sortBy, sortOrder]);

  // Modals state
  const [showAddModal, setShowAddModal] = useState(false);
  const [showLeaseModal, setShowLeaseModal] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState(null);

  // Forms state
  const [newAsset, setNewAsset] = useState({
    brand: "",
    model: "",
    category: "Laptop",
    serialNumber: "",
    macAddress: "",
    rentalPrice: "",
    safetyDeposit: "",
  });
  const [warrantyInfo, setWarrantyInfo] = useState({
    expiryDate: "",
    contactPerson: "",
    contactInfo: "",
    notes: "",
  });
  const [specFields, setSpecFields] = useState({
    cpu: "",
    ram: "",
    storage: "",
    os: "",
    display: "",
    generalNotes: "",
  });
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);

  // Edit form states
  const [showEditModal, setShowEditModal] = useState(false);
  const [editAssetId, setEditAssetId] = useState(null);
  const [editAsset, setEditAsset] = useState({
    brand: "",
    model: "",
    category: "Laptop",
    serialNumber: "",
    macAddress: "",
    rentalPrice: "",
    safetyDeposit: "",
  });
  const [editWarrantyInfo, setEditWarrantyInfo] = useState({
    expiryDate: "",
    contactPerson: "",
    contactInfo: "",
    notes: "",
  });
  const [editSpecFields, setEditSpecFields] = useState({
    cpu: "",
    ram: "",
    storage: "",
    os: "",
    display: "",
    generalNotes: "",
  });
  const [existingImages, setExistingImages] = useState([]);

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

  const [formError, setFormError] = useState(null);

  const handleSort = (columnKey) => {
    if (sortBy === columnKey) {
      setSortOrder(sortOrder === "ASC" ? "DESC" : "ASC");
    } else {
      setSortBy(columnKey);
      setSortOrder("ASC");
    }
  };

  // Fetch Assets
  const { data: assetsData, isLoading: assetsLoading } = useQuery({
    queryKey: [
      "assets",
      searchQuery,
      categoryFilter,
      statusFilter,
      stateFilter,
      currentPage,
      sortBy,
      sortOrder,
    ],
    queryFn: async () => {
      const response = await api.get("/assets", {
        params: {
          search: searchQuery,
          category: categoryFilter,
          status: statusFilter,
          state: stateFilter,
          page: currentPage,
          limit: 8,
          sortBy,
          sortOrder,
        },
      });
      return response.data;
    },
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

  // Mutations
  const createAssetMutation = useMutation({
    mutationFn: async (formData) => {
      const response = await api.post("/assets", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(["assets"]);
      setShowAddModal(false);
      resetAssetForm();
      showToast("Asset Registered", "The new hardware asset has been added to warehouse inventory.", "success");
    },
    onError: (err) => {
      setFormError(err.response?.data?.message || "Error creating asset.");
      showToast("Creation Failed", err.response?.data?.message || "Error creating asset.", "error");
    },
  });

  const leaseAssetMutation = useMutation({
    mutationFn: async (data) => {
      const response = await api.post("/allocations", data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(["assets"]);
      queryClient.invalidateQueries(["dashboardStats"]);
      setShowLeaseModal(false);
      resetLeaseForm();
      showToast("Asset Allocated", "Lease allocation has been generated and activated.", "success");
    },
    onError: (err) => {
      setFormError(err.response?.data?.message || "Error leasing asset.");
      showToast("Allocation Failed", err.response?.data?.message || "Error leasing asset.", "error");
    },
  });

  const deleteAssetMutation = useMutation({
    mutationFn: async (id) => {
      const response = await api.delete(`/assets/${id}`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(["assets"]);
      queryClient.invalidateQueries(["dashboardStats"]);
      showToast("Asset Deleted", "The hardware asset has been permanently removed.", "success");
    },
    onError: (err) => {
      showToast("Delete Failed", err.response?.data?.message || "Error deleting asset.", "error");
    },
  });

  const updateAssetMutation = useMutation({
    mutationFn: async ({ id, formData }) => {
      const response = await api.put(`/assets/${id}`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(["assets"]);
      setShowEditModal(false);
      resetEditForm();
      showToast("Asset Updated", "Changes to the hardware specifications were successfully saved.", "success");
    },
    onError: (err) => {
      setFormError(err.response?.data?.message || "Error updating asset.");
      showToast("Update Failed", err.response?.data?.message || "Error updating asset.", "error");
    },
  });

  const resetEditForm = () => {
    setEditAssetId(null);
    setEditAsset({
      brand: "",
      model: "",
      category: "Laptop",
      serialNumber: "",
      macAddress: "",
      rentalPrice: "",
      safetyDeposit: "",
    });
    setEditWarrantyInfo({
      expiryDate: "",
      contactPerson: "",
      contactInfo: "",
      notes: "",
    });
    setEditSpecFields({
      cpu: "",
      ram: "",
      storage: "",
      os: "",
      display: "",
      generalNotes: "",
    });
    setSelectedFiles([]);
    setExistingImages([]);
    setFormError(null);
  };

  const handleEditClick = (asset) => {
    setEditAssetId(asset.id);
    setEditAsset({
      brand: asset.brand || "",
      model: asset.model || "",
      category: asset.category || "Laptop",
      serialNumber: asset.serialNumber || "",
      macAddress: asset.macAddress || "",
      rentalPrice: asset.rentalPrice || "",
      safetyDeposit: asset.safetyDeposit || "",
    });

    const specs = asset.specifications || {};
    setEditSpecFields({
      cpu: specs.cpu || "",
      ram: specs.ram || "",
      storage: specs.storage || "",
      os: specs.os || "",
      display: specs.display || "",
      cores: specs.cores || "",
      frequency: specs.frequency || "",
      socket: specs.socket || "",
      cache: specs.cache || "",
      tdp: specs.tdp || "",
      resolution: specs.resolution || "",
      refreshRate: specs.refreshRate || "",
      panelType: specs.panelType || "",
      size: specs.size || "",
      inputs: specs.inputs || "",
      monitorSize: specs.monitorSize || "",
      monitorResolution: specs.monitorResolution || "",
      generalNotes: specs.generalNotes || "",
    });

    const w = specs.warranty || {};
    setEditWarrantyInfo({
      expiryDate: typeof w === "object" ? w.expiryDate || "" : "",
      contactPerson: typeof w === "object" ? w.contactPerson || "" : "",
      contactInfo: typeof w === "object" ? w.contactInfo || "" : "",
      notes:
        typeof w === "object" ? w.notes || "" : typeof w === "string" ? w : "",
    });

    setSelectedFiles([]);
    setExistingImages(asset.images || []);
    setFormError(null);
    setShowEditModal(true);
  };

  const handleDeleteExistingImage = (imageId) => {
    setExistingImages((prev) => prev.filter((img) => img.id !== imageId));
  };

  const handleEditSubmit = (e) => {
    e.preventDefault();
    setFormError(null);

    if (
      !editAsset.brand ||
      !editAsset.model ||
      !editAsset.serialNumber ||
      !editAsset.macAddress ||
      !editAsset.rentalPrice ||
      !editAsset.safetyDeposit
    ) {
      setFormError("Please fill in all required fields.");
      return;
    }

    const formData = new FormData();
    formData.append("brand", editAsset.brand);
    formData.append("model", editAsset.model);
    formData.append("category", editAsset.category);
    formData.append("serialNumber", editAsset.serialNumber);
    formData.append("macAddress", editAsset.macAddress);
    formData.append("rentalPrice", editAsset.rentalPrice);
    formData.append("safetyDeposit", editAsset.safetyDeposit);

    const specifications = {
      ...editSpecFields,
      warranty: {
        expiryDate: editWarrantyInfo.expiryDate,
        contactPerson: editWarrantyInfo.contactPerson,
        contactInfo: editWarrantyInfo.contactInfo,
        notes: editWarrantyInfo.notes,
      },
    };
    formData.append("specifications", JSON.stringify(specifications));

    // Send remaining existing image IDs to retain
    const retainedImageIds = existingImages.map((img) => img.id);
    formData.append("retainedImageIds", JSON.stringify(retainedImageIds));

    selectedFiles.forEach((file) => {
      formData.append("images", file);
    });

    updateAssetMutation.mutate({ id: editAssetId, formData });
  };

  // Helper logic
  const resetAssetForm = () => {
    setNewAsset({
      brand: "",
      model: "",
      category: "Laptop",
      serialNumber: "",
      macAddress: "",
      rentalPrice: "",
      safetyDeposit: "",
    });
    setWarrantyInfo({
      expiryDate: "",
      contactPerson: "",
      contactInfo: "",
      notes: "",
    });
    setSpecFields({
      cpu: "",
      ram: "",
      storage: "",
      os: "",
      display: "",
      generalNotes: "",
    });
    imagePreviews.forEach((url) => URL.revokeObjectURL(url));
    setImagePreviews([]);
    setSelectedFiles([]);
    setFormError(null);
  };

  const resetLeaseForm = () => {
    setLeaseDetails({
      clientId: "",
      handoverDate: new Date().toISOString().split('T')[0],
      expectedReturnDate: "",
      handoverCondition: "Excellent",
      notes: "",
      rentalPrice: "",
      safetyDeposit: "",
      monthsPaid: 1,
    });
    setClientSearch("");
    setShowClientDropdown(false);
    setSelectedAsset(null);
    setFormError(null);
  };

  useEffect(() => {
    if (selectedAsset) {
      setLeaseDetails(prev => ({
        ...prev,
        rentalPrice: selectedAsset.rentalPrice || "",
        safetyDeposit: selectedAsset.safetyDeposit || "",
        monthsPaid: 0,
      }));
    }
  }, [selectedAsset]);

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
      // Invalidate queries to refresh clients dropdown list
      queryClient.invalidateQueries(["clients", "all"]);
      setLeaseDetails(prev => ({ ...prev, clientId: newlyCreatedClient.id }));
      setClientSearch(newlyCreatedClient.name);
      // Close quick client modal
      setShowQuickClientModal(false);
      // Reset form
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

  const handleFileChange = (e) => {
    if (e.target.files) {
      const filesArray = Array.from(e.target.files);
      imagePreviews.forEach((url) => URL.revokeObjectURL(url));
      setSelectedFiles(filesArray);
      setImagePreviews(filesArray.map((file) => URL.createObjectURL(file)));
    }
  };

  const removeFile = (idx) => {
    URL.revokeObjectURL(imagePreviews[idx]);
    setSelectedFiles((prev) => prev.filter((_, i) => i !== idx));
    setImagePreviews((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleAddSubmit = (e) => {
    e.preventDefault();
    setFormError(null);

    if (
      !newAsset.brand ||
      !newAsset.model ||
      !newAsset.serialNumber ||
      !newAsset.macAddress ||
      !newAsset.rentalPrice ||
      !newAsset.safetyDeposit
    ) {
      setFormError("Please fill in all required fields.");
      return;
    }

    const formData = new FormData();
    formData.append("brand", newAsset.brand);
    formData.append("model", newAsset.model);
    formData.append("category", newAsset.category);
    formData.append("serialNumber", newAsset.serialNumber);
    formData.append("macAddress", newAsset.macAddress);
    formData.append("rentalPrice", newAsset.rentalPrice);
    formData.append("safetyDeposit", newAsset.safetyDeposit);

    // Merge specs
    const specifications = {
      ...specFields,
      warranty: {
        expiryDate: warrantyInfo.expiryDate,
        contactPerson: warrantyInfo.contactPerson,
        contactInfo: warrantyInfo.contactInfo,
        notes: warrantyInfo.notes,
      },
    };
    formData.append("specifications", JSON.stringify(specifications));

    selectedFiles.forEach((file) => {
      formData.append("images", file);
    });

    createAssetMutation.mutate(formData);
  };

  const handleLeaseSubmit = (e) => {
    e.preventDefault();
    setFormError(null);

    if (!leaseDetails.clientId) {
      setFormError("Please select a client.");
      return;
    }

    leaseAssetMutation.mutate({
      assetId: selectedAsset.id,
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

  // Compile unique states for location filtering
  const allStates = clients
    ? [
        "All",
        ...new Set(clients.map((c) => c.state).filter((state) => !!state)),
      ]
    : ["All"];

  // Filter assets on server side
  const filteredAssets = assetsData?.data || [];

  return (
    <div className="flex-1 flex flex-col pb-8">
      <Topbar
        title="Asset Directory"
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
      />

      <div className="px-8 mt-6 space-y-6">
        {/* Directory Controls Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          {/* Filtering selectors */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Category Filter */}
            <div className="flex items-center gap-1.5 bg-white border border-border-main rounded-lg px-3 py-1.5 shadow-sm text-xs font-semibold text-text-main">
              <span className="text-text-muted">Category:</span>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="focus:outline-none cursor-pointer font-bold"
              >
                <option value="All">All</option>
                <option value="Laptop">Laptop</option>
                <option value="CPU">CPU</option>
                <option value="Monitor">Monitor</option>
                <option value="CPU with Monitor">CPU with Monitor</option>
              </select>
            </div>

            {/* Status Filter */}
            <div className="flex items-center gap-1.5 bg-white border border-border-main rounded-lg px-3 py-1.5 shadow-sm text-xs font-semibold text-text-main">
              <span className="text-text-muted">Status:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="focus:outline-none cursor-pointer font-bold"
              >
                <option value="All">All Status</option>
                <option value="Available">Available</option>
                <option value="Leased">Leased</option>
                <option value="In Repair">In Repair</option>
                <option value="Retired">Retired</option>
              </select>
            </div>

            {/* Location State Filter */}
            <div className="flex items-center gap-1.5 bg-white border border-border-main rounded-lg px-3 py-1.5 shadow-sm text-xs font-semibold text-text-main">
              <span className="text-text-muted">State:</span>
              <select
                value={stateFilter}
                onChange={(e) => setStateFilter(e.target.value)}
                className="focus:outline-none cursor-pointer font-bold"
              >
                {allStates.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Add Asset trigger */}
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-primary hover:bg-primary-hover text-white rounded-lg text-xs font-semibold shadow-sm focus:outline-none transition-colors duration-200 cursor-pointer"
          >
            <Plus size={16} />
            <span>Add Asset</span>
          </button>
        </div>

        {/* Directory Listing Table */}
        <div className="bg-white border border-border-main rounded-xl shadow-sm flex flex-col">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-neutral-bg border-b border-border-main">
                  <th className="px-6 py-3 text-xs font-semibold text-text-muted w-16">
                    Photo
                  </th>
                  <th 
                    onClick={() => handleSort("brand")}
                    className="px-6 py-3 text-xs font-semibold text-text-muted cursor-pointer hover:bg-neutral-bg select-none transition-colors duration-150"
                  >
                    <div className="flex items-center gap-1">
                      <span>Asset Name</span>
                      <span className={`transition-opacity duration-150 ${sortBy === 'brand' ? 'opacity-100 text-primary' : 'opacity-30 hover:opacity-100'}`}>
                        {sortBy === 'brand' ? (
                          sortOrder === 'ASC' ? <ArrowUp size={10} /> : <ArrowDown size={10} />
                        ) : (
                          <ArrowUpDown size={10} />
                        )}
                      </span>
                    </div>
                  </th>
                  <th className="px-6 py-3 text-xs font-semibold text-text-muted">
                    Category
                  </th>
                  <th 
                    onClick={() => handleSort("serialNumber")}
                    className="px-6 py-3 text-xs font-semibold text-text-muted cursor-pointer hover:bg-neutral-bg select-none transition-colors duration-150"
                  >
                    <div className="flex items-center gap-1">
                      <span>Serial Number</span>
                      <span className={`transition-opacity duration-150 ${sortBy === 'serialNumber' ? 'opacity-100 text-primary' : 'opacity-30 hover:opacity-100'}`}>
                        {sortBy === 'serialNumber' ? (
                          sortOrder === 'ASC' ? <ArrowUp size={10} /> : <ArrowDown size={10} />
                        ) : (
                          <ArrowUpDown size={10} />
                        )}
                      </span>
                    </div>
                  </th>
                  <th 
                    onClick={() => handleSort("macAddress")}
                    className="px-6 py-3 text-xs font-semibold text-text-muted cursor-pointer hover:bg-neutral-bg select-none transition-colors duration-150"
                  >
                    <div className="flex items-center gap-1">
                      <span>MAC Address</span>
                      <span className={`transition-opacity duration-150 ${sortBy === 'macAddress' ? 'opacity-100 text-primary' : 'opacity-30 hover:opacity-100'}`}>
                        {sortBy === 'macAddress' ? (
                          sortOrder === 'ASC' ? <ArrowUp size={10} /> : <ArrowDown size={10} />
                        ) : (
                          <ArrowUpDown size={10} />
                        )}
                      </span>
                    </div>
                  </th>
                  <th 
                    onClick={() => handleSort("currentStatus")}
                    className="px-6 py-3 text-xs font-semibold text-text-muted cursor-pointer hover:bg-neutral-bg select-none transition-colors duration-150"
                  >
                    <div className="flex items-center gap-1">
                      <span>Status</span>
                      <span className={`transition-opacity duration-150 ${sortBy === 'currentStatus' ? 'opacity-100 text-primary' : 'opacity-30 hover:opacity-100'}`}>
                        {sortBy === 'currentStatus' ? (
                          sortOrder === 'ASC' ? <ArrowUp size={10} /> : <ArrowDown size={10} />
                        ) : (
                          <ArrowUpDown size={10} />
                        )}
                      </span>
                    </div>
                  </th>
                  <th className="px-6 py-3 text-xs font-semibold text-text-muted">
                    Leased To / Location
                  </th>
                  <th className="px-6 py-3 text-xs font-semibold text-text-muted text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-main">
                {assetsLoading ? (
                  <tr>
                    <td
                      colSpan="8"
                      className="px-6 py-12 text-center text-xs text-text-muted"
                    >
                      <div className="flex justify-center items-center gap-2">
                        <Loader2
                          size={16}
                          className="animate-spin text-primary"
                        />
                        <span>Loading directory assets...</span>
                      </div>
                    </td>
                  </tr>
                ) : filteredAssets.length > 0 ? (
                  filteredAssets.map((asset) => {
                    const primaryImage =
                      asset.images?.find((img) => img.isPrimary) ||
                      asset.images?.[0];
                    const activeLease =
                      asset.currentStatus === "Leased"
                        ? asset.allocations?.[0]
                        : null;

                    const statusColors = {
                      Available: "bg-success-light text-success border-success",
                      Leased: "bg-primary-light text-primary border-primary",
                      "In Repair":
                        "bg-warning-light text-warning border-warning",
                      Retired: "bg-danger-light text-danger border-danger",
                    };

                    return (
                      <tr
                        key={asset.id}
                        className="hover:bg-neutral-bg transition-colors duration-150"
                      >
                        <td className="px-6 py-3">
                          {primaryImage ? (
                            <img
                              src={primaryImage.imagePath}
                              alt="Asset"
                              className="w-10 h-10 object-cover rounded-lg border border-border-main bg-neutral-bg"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-lg border border-border-main bg-neutral-bg flex items-center justify-center text-text-muted">
                              <Laptop size={18} />
                            </div>
                          )}
                        </td>
                        <td className="px-6 py-3">
                          <p className="text-xs font-semibold text-text-main leading-tight">
                            {asset.brand} {asset.model}
                          </p>
                          <p className="text-[10px] text-text-muted mt-0.5">
                            Rate: ₹
                            {parseFloat(asset.rentalPrice || 0).toFixed(2)}/mo |
                            Deposit: ₹
                            {parseFloat(asset.safetyDeposit || 0).toFixed(2)}
                          </p>
                        </td>
                        <td className="px-6 py-3 text-xs text-text-muted">
                          {asset.category}
                        </td>
                        <td className="px-6 py-3 text-xs text-text-muted font-mono">
                          {asset.serialNumber}
                        </td>
                        <td className="px-6 py-3 text-xs text-text-muted font-mono">
                          {asset.macAddress}
                        </td>
                        <td className="px-6 py-3">
                          <span
                            className={`px-2 py-0.5 text-[10px] font-bold rounded-full border border-opacity-20 ${statusColors[asset.currentStatus] || "bg-slate-100 text-slate-700"}`}
                          >
                            {asset.currentStatus}
                          </span>
                        </td>
                        <td className="px-6 py-3 text-xs text-text-muted">
                          {activeLease ? (
                            <div className="min-w-0">
                              <p className="font-semibold text-text-main leading-tight truncate">
                                {activeLease.client?.name}
                              </p>
                              <span className="text-[10px] text-text-muted">
                                {activeLease.client?.city},{" "}
                                {activeLease.client?.state}
                              </span>
                            </div>
                          ) : (
                            <span className="text-text-muted opacity-60">
                              In Stock
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-3 text-right">
                          <div className="flex items-center justify-end gap-3">
                            {asset.currentStatus === "Available" && (
                              <button
                                onClick={() => {
                                  setSelectedAsset(asset);
                                  setShowLeaseModal(true);
                                }}
                                title="Allocate / Lease out"
                                className="p-1.5 text-primary hover:bg-primary-light rounded-lg transition-colors cursor-pointer"
                              >
                                <Key size={14} />
                              </button>
                            )}
                            <button
                              onClick={() => navigate(`/assets/${asset.id}`)}
                              title="View details"
                              className="p-1.5 text-text-muted hover:bg-neutral-bg rounded-lg hover:text-text-main transition-colors cursor-pointer"
                            >
                              <Eye size={14} />
                            </button>
                            <button
                              onClick={() => handleEditClick(asset)}
                              title="Edit asset"
                              className="p-1.5 text-text-muted hover:bg-neutral-bg rounded-lg hover:text-text-main transition-colors cursor-pointer"
                            >
                              <Pencil size={14} />
                            </button>
                            <button
                              onClick={() => {
                                if (
                                  confirm(
                                    "Are you sure you want to delete this asset?",
                                  )
                                ) {
                                  deleteAssetMutation.mutate(asset.id);
                                }
                              }}
                              title="Delete asset"
                              className="p-1.5 text-danger hover:bg-danger-light rounded-lg transition-colors cursor-pointer"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td
                      colSpan="8"
                      className="px-6 py-12 text-center text-xs text-text-muted"
                    >
                      No assets found matching the filter criteria.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          {assetsData?.pagination && (
            <div className="px-6 py-4 border-t border-border-main flex items-center justify-between bg-neutral-bg/35 text-xs font-semibold text-text-muted">
              <div>
                Showing Page{" "}
                <span className="text-text-main font-bold">
                  {assetsData.pagination.currentPage}
                </span>{" "}
                of{" "}
                <span className="text-text-main font-bold">
                  {assetsData.pagination.totalPages || 1}
                </span>{" "}
                ({" "}
                <span className="text-text-main font-bold">
                  {assetsData.pagination.totalItems}
                </span>{" "}
                items total)
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={currentPage === 1}
                  onClick={() =>
                    setCurrentPage((prev) => Math.max(prev - 1, 1))
                  }
                  className="px-2.5 py-1.5 border border-border-main rounded-lg bg-white text-text-main hover:bg-neutral-bg disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  Previous
                </button>
                {Array.from(
                  { length: assetsData.pagination.totalPages || 1 },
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
                  },
                )}
                <button
                  type="button"
                  disabled={
                    currentPage === assetsData.pagination.totalPages ||
                    assetsData.pagination.totalPages === 0
                  }
                  onClick={() =>
                    setCurrentPage((prev) =>
                      Math.min(prev + 1, assetsData.pagination.totalPages),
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

      {/* Modal: Add New Asset */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white border border-border-main rounded-2xl w-full max-w-2xl shadow-2xl flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-border-main flex items-center justify-between">
              <h2 className="text-sm font-bold text-text-main">
                Add New Hardware Asset
              </h2>
              <button
                onClick={() => {
                  setShowAddModal(false);
                  resetAssetForm();
                }}
                className="p-1.5 text-text-muted hover:bg-neutral-bg rounded-lg hover:text-text-main transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            <form
              onSubmit={handleAddSubmit}
              className="flex-1 overflow-y-auto p-6 space-y-4"
            >
              {formError && (
                <div className="p-3 bg-danger-light border border-danger border-opacity-20 rounded-xl text-xs font-semibold text-danger flex items-center gap-2">
                  <AlertCircle size={14} />
                  <span>{formError}</span>
                </div>
              )}

              {/* Core fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-text-muted mb-1">
                    Brand <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Lenovo, Apple, Dell"
                    value={newAsset.brand}
                    onChange={(e) =>
                      setNewAsset({ ...newAsset, brand: e.target.value })
                    }
                    className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-text-muted mb-1">
                    Model <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. ThinkPad X1 Carbon"
                    value={newAsset.model}
                    onChange={(e) =>
                      setNewAsset({ ...newAsset, model: e.target.value })
                    }
                    className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-text-muted mb-1">
                    Category <span className="text-danger">*</span>
                  </label>
                  <select
                    value={newAsset.category}
                    onChange={(e) => {
                      const newCat = e.target.value;
                      setNewAsset({ ...newAsset, category: newCat });
                      // Reset spec fields for selected category
                      const emptySpecs = {};
                      (CATEGORY_SPECS[newCat] || []).forEach((spec) => {
                        emptySpecs[spec.key] = "";
                      });
                      setSpecFields(emptySpecs);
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
                  <label className="block text-xs font-semibold text-text-muted mb-1">
                    Serial Number <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. LSN-987654-A"
                    value={newAsset.serialNumber}
                    onChange={(e) =>
                      setNewAsset({ ...newAsset, serialNumber: e.target.value })
                    }
                    className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-text-muted mb-1">
                    MAC Address <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 00:1A:2B:3C:4D:5E"
                    value={newAsset.macAddress}
                    onChange={(e) =>
                      setNewAsset({ ...newAsset, macAddress: e.target.value })
                    }
                    className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-text-muted mb-1">
                    Rental Price (MRC) (₹ / month){" "}
                    <span className="text-danger">*</span>
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="e.g. 85.00"
                    value={newAsset.rentalPrice}
                    onChange={(e) =>
                      setNewAsset({ ...newAsset, rentalPrice: e.target.value })
                    }
                    className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-text-muted mb-1">
                    Safety Deposit (₹) <span className="text-danger">*</span>
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="e.g. 200.00"
                    value={newAsset.safetyDeposit}
                    onChange={(e) =>
                      setNewAsset({
                        ...newAsset,
                        safetyDeposit: e.target.value,
                      })
                    }
                    className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              {/* Specs block */}
              <div className="border-t border-border-main pt-4">
                <h4 className="text-xs font-bold text-text-main mb-2">
                  Technical Specifications ({newAsset.category})
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {(CATEGORY_SPECS[newAsset.category] || []).map((spec) => (
                    <div key={spec.key}>
                      <label className="block text-xs font-semibold text-text-muted mb-1">
                        {spec.label}
                      </label>
                      <input
                        type="text"
                        placeholder={spec.placeholder}
                        value={specFields[spec.key] || ""}
                        onChange={(e) =>
                          setSpecFields({
                            ...specFields,
                            [spec.key]: e.target.value,
                          })
                        }
                        className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                      />
                    </div>
                  ))}
                  <div className="sm:col-span-2 border-t border-dashed border-border-main pt-3 mt-1">
                    <h5 className="text-[11px] font-bold text-text-main mb-3 uppercase tracking-wider">
                      Warranty & Support Details
                    </h5>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-text-muted mb-1">
                          Warranty Expiry Date
                        </label>
                        <input
                          type="date"
                          value={warrantyInfo.expiryDate}
                          onChange={(e) =>
                            setWarrantyInfo({
                              ...warrantyInfo,
                              expiryDate: e.target.value,
                            })
                          }
                          className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-text-muted mb-1">
                          Warranty Provider / Contact
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Dell India Support / Lenovo Support"
                          value={warrantyInfo.contactPerson}
                          onChange={(e) =>
                            setWarrantyInfo({
                              ...warrantyInfo,
                              contactPerson: e.target.value,
                            })
                          }
                          className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-text-muted mb-1">
                          Contact Email / Phone
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. support@dell.com / 1800-123-456"
                          value={warrantyInfo.contactInfo}
                          onChange={(e) =>
                            setWarrantyInfo({
                              ...warrantyInfo,
                              contactInfo: e.target.value,
                            })
                          }
                          className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-text-muted mb-1">
                          Warranty Details / Notes
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Covers accidental damage / onsite support"
                          value={warrantyInfo.notes}
                          onChange={(e) =>
                            setWarrantyInfo({
                              ...warrantyInfo,
                              notes: e.target.value,
                            })
                          }
                          className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* File upload */}
              <div className="border-t border-border-main pt-4">
                <label className="block text-xs font-semibold text-text-muted mb-1">
                  Upload Asset Images
                </label>
                <div className="border-2 border-dashed border-border-main rounded-lg p-5 flex flex-col items-center justify-center bg-neutral-bg hover:border-primary transition-colors cursor-pointer relative">
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handleFileChange}
                    className="absolute inset-0 opacity-0 cursor-pointer"
                  />
                  <Upload size={24} className="text-text-muted mb-1" />
                  <span className="text-xs text-text-main font-semibold">
                    Click to select files
                  </span>
                  <span className="text-[10px] text-text-muted mt-0.5">
                    Supports PNG, JPG, JPEG, WEBP
                  </span>
                </div>
                {imagePreviews.length > 0 && (
                  <div className="mt-3">
                    <p className="text-[10px] font-bold text-text-muted uppercase tracking-wider mb-2">
                      Selected Images:
                    </p>
                    <div className="grid grid-cols-4 sm:grid-cols-6 gap-3">
                      {selectedFiles.map((file, idx) => (
                        <div
                          key={idx}
                          className="relative aspect-square border border-border-main rounded-xl overflow-hidden group bg-neutral-bg"
                        >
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
                <label className="block text-xs font-semibold text-text-muted mb-1">
                  General Notes (Optional)
                </label>
                <textarea
                  placeholder="Enter any additional details, condition notes, or comments about this asset..."
                  value={specFields.generalNotes || ""}
                  onChange={(e) =>
                    setSpecFields({
                      ...specFields,
                      generalNotes: e.target.value,
                    })
                  }
                  rows={3}
                  className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary resize-none"
                />
              </div>

              {/* Form submit */}
              <div className="border-t border-border-main pt-4 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddModal(false);
                    resetAssetForm();
                  }}
                  className="px-4 py-2 border border-border-main hover:bg-neutral-bg text-text-main rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createAssetMutation.isLoading}
                  className="px-4 py-2 bg-primary hover:bg-primary-hover text-white rounded-lg text-xs font-semibold shadow-sm focus:outline-none transition-colors duration-200 flex items-center gap-1.5 disabled:opacity-75 cursor-pointer"
                >
                  {createAssetMutation.isLoading ? (
                    <>
                      <Loader2 size={12} className="animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>Save Asset</span>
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
                    {selectedAsset?.brand} {selectedAsset?.model}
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

      {/* Modal: Edit Asset */}
      {showEditModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white border border-border-main rounded-2xl w-full max-w-2xl shadow-2xl flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-border-main flex items-center justify-between">
              <h2 className="text-sm font-bold text-text-main">
                Edit Hardware Asset
              </h2>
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

            <form
              onSubmit={handleEditSubmit}
              className="flex-1 overflow-y-auto p-6 space-y-4"
            >
              {formError && (
                <div className="p-3 bg-danger-light border border-danger border-opacity-20 rounded-xl text-xs font-semibold text-danger flex items-center gap-2">
                  <AlertCircle size={14} />
                  <span>{formError}</span>
                </div>
              )}

              {/* Core fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-text-muted mb-1">
                    Brand <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Lenovo, Apple, Dell"
                    value={editAsset.brand}
                    onChange={(e) =>
                      setEditAsset({ ...editAsset, brand: e.target.value })
                    }
                    className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-text-muted mb-1">
                    Model <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. ThinkPad X1 Carbon"
                    value={editAsset.model}
                    onChange={(e) =>
                      setEditAsset({ ...editAsset, model: e.target.value })
                    }
                    className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-text-muted mb-1">
                    Category <span className="text-danger">*</span>
                  </label>
                  <select
                    value={editAsset.category}
                    onChange={(e) => {
                      const newCat = e.target.value;
                      setEditAsset({ ...editAsset, category: newCat });
                      const emptySpecs = {};
                      (CATEGORY_SPECS[newCat] || []).forEach((spec) => {
                        emptySpecs[spec.key] = "";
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
                  <label className="block text-xs font-semibold text-text-muted mb-1">
                    Serial Number <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. LSN-987654-A"
                    value={editAsset.serialNumber}
                    onChange={(e) =>
                      setEditAsset({
                        ...editAsset,
                        serialNumber: e.target.value,
                      })
                    }
                    className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-text-muted mb-1">
                    MAC Address <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 00:1A:2B:3C:4D:5E"
                    value={editAsset.macAddress}
                    onChange={(e) =>
                      setEditAsset({ ...editAsset, macAddress: e.target.value })
                    }
                    className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-text-muted mb-1">
                    Rental Price (MRC) (₹ / month){" "}
                    <span className="text-danger">*</span>
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="e.g. 85.00"
                    value={editAsset.rentalPrice}
                    onChange={(e) =>
                      setEditAsset({
                        ...editAsset,
                        rentalPrice: e.target.value,
                      })
                    }
                    className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-text-muted mb-1">
                    Safety Deposit (₹) <span className="text-danger">*</span>
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="e.g. 200.00"
                    value={editAsset.safetyDeposit}
                    onChange={(e) =>
                      setEditAsset({
                        ...editAsset,
                        safetyDeposit: e.target.value,
                      })
                    }
                    className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              {/* Specs block */}
              <div className="border-t border-border-main pt-4">
                <h4 className="text-xs font-bold text-text-main mb-2">
                  Technical Specifications ({editAsset.category})
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {(CATEGORY_SPECS[editAsset.category] || []).map((spec) => (
                    <div key={spec.key}>
                      <label className="block text-xs font-semibold text-text-muted mb-1">
                        {spec.label}
                      </label>
                      <input
                        type="text"
                        placeholder={spec.placeholder}
                        value={editSpecFields[spec.key] || ""}
                        onChange={(e) =>
                          setEditSpecFields({
                            ...editSpecFields,
                            [spec.key]: e.target.value,
                          })
                        }
                        className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                      />
                    </div>
                  ))}
                  <div className="sm:col-span-2 border-t border-dashed border-border-main pt-3 mt-1">
                    <h5 className="text-[11px] font-bold text-text-main mb-3 uppercase tracking-wider">
                      Warranty & Support Details
                    </h5>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-text-muted mb-1">
                          Warranty Expiry Date
                        </label>
                        <input
                          type="date"
                          value={editWarrantyInfo.expiryDate}
                          onChange={(e) =>
                            setEditWarrantyInfo({
                              ...editWarrantyInfo,
                              expiryDate: e.target.value,
                            })
                          }
                          className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-text-muted mb-1">
                          Warranty Provider / Contact
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Dell India Support / Lenovo Support"
                          value={editWarrantyInfo.contactPerson}
                          onChange={(e) =>
                            setEditWarrantyInfo({
                              ...editWarrantyInfo,
                              contactPerson: e.target.value,
                            })
                          }
                          className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-text-muted mb-1">
                          Contact Email / Phone
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. support@dell.com / 1800-123-456"
                          value={editWarrantyInfo.contactInfo}
                          onChange={(e) =>
                            setEditWarrantyInfo({
                              ...editWarrantyInfo,
                              contactInfo: e.target.value,
                            })
                          }
                          className="w-full px-3 py-1.5 text-xs border border-border-main rounded-lg focus:outline-none focus:border-primary"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-text-muted mb-1">
                          Warranty Details / Notes
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Covers accidental damage / onsite support"
                          value={editWarrantyInfo.notes}
                          onChange={(e) =>
                            setEditWarrantyInfo({
                              ...editWarrantyInfo,
                              notes: e.target.value,
                            })
                          }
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
                  <label className="block text-xs font-semibold text-text-muted mb-2">
                    Current Images (Saved)
                  </label>
                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-3">
                    {existingImages.map((img) => (
                      <div
                        key={img.id}
                        className="relative aspect-square border border-border-main rounded-xl overflow-hidden group bg-neutral-bg"
                      >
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
                <label className="block text-xs font-semibold text-text-muted mb-1">
                  Add More Images
                </label>
                <div className="border-2 border-dashed border-border-main rounded-lg p-5 flex flex-col items-center justify-center bg-neutral-bg hover:border-primary transition-colors cursor-pointer relative">
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handleFileChange}
                    className="absolute inset-0 opacity-0 cursor-pointer"
                  />
                  <Upload size={24} className="text-text-muted mb-1" />
                  <span className="text-xs text-text-main font-semibold">
                    Click to select files
                  </span>
                  <span className="text-[10px] text-text-muted mt-0.5">
                    Supports PNG, JPG, JPEG, WEBP
                  </span>
                </div>
                {imagePreviews.length > 0 && (
                  <div className="mt-3">
                    <p className="text-[10px] font-bold text-text-muted uppercase tracking-wider mb-2">
                      New Images to Upload:
                    </p>
                    <div className="grid grid-cols-4 sm:grid-cols-6 gap-3">
                      {selectedFiles.map((file, idx) => (
                        <div
                          key={idx}
                          className="relative aspect-square border border-border-main rounded-xl overflow-hidden group bg-neutral-bg"
                        >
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
                <label className="block text-xs font-semibold text-text-muted mb-1">
                  General Notes (Optional)
                </label>
                <textarea
                  placeholder="Enter any additional details, condition notes, or comments about this asset..."
                  value={editSpecFields.generalNotes || ""}
                  onChange={(e) =>
                    setEditSpecFields({
                      ...editSpecFields,
                      generalNotes: e.target.value,
                    })
                  }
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
    </div>
  );
};

export default AssetDirectory;
