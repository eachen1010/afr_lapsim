'use client';
import React, { useState, useEffect } from 'react'
import VehicleEditSidebar from '../components/VehicleEditComponents/VehicleEditSidebar/VehicleEditSidebar'
import Navbar from '../components/Navbar/Navbar'
import CSVImporterBox from '../components/CSVImporterBox/CSVImporterBox';

type VehicleData = Record<string, unknown>;

// Helper function to format field names (snake_case to Title Case)
const formatFieldName = (key: string): string => {
  return key
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

// Helper function to format field values
const formatFieldValue = (value: unknown): string => {
  if (value === null || value === undefined) {
    return 'N/A';
  }
  if (typeof value === 'boolean') {
    return value ? 'Yes' : 'No';
  }
  if (typeof value === 'number') {
    return value.toString();
  }
  if (typeof value === 'object') {
    return JSON.stringify(value);
  }
  return String(value);
};

const VehiclesPage: React.FC = () => {
  const [selectedVehicle, setSelectedVehicle] = useState<string | number | null>(null);
  const [vehicleData, setVehicleData] = useState<VehicleData | null>(null);
  const [editedData, setEditedData] = useState<VehicleData | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const maxItemsPerPage = 5; // Max 5 items per page
  const maxPages = 5; // Max 5 pages total

  const handleVehicleSelect = (vehicle_id: number) => {
    setSelectedVehicle(vehicle_id);
  };

  useEffect(() => {
    const getVehicleData = async (vehicle_id: number) => {
      const res = await fetch(`/api/get_vehicle?vehicle_id={vehicle_id}`.replace('{vehicle_id}', vehicle_id.toString()), {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (res.status === 500) {
        // Clear selection on 500 error to show "no vehicle selected" page
        // Unless we're on the select vehicle page (selectedVehicle === -1)
        if (selectedVehicle !== -1) {
          setSelectedVehicle(null);
          setVehicleData(null);
          setEditedData(null);
          setIsEditing(false);
        }
        return;
      }
      
      const data = await res.json();
      setVehicleData(data);
      console.log(data);
      return data;
    };

    if (typeof selectedVehicle === 'number') {
      getVehicleData(selectedVehicle).then((data) => {
        if (data) {
          console.log(data);
          setEditedData({ ...data });
        }
      });
      // Reset to first page when vehicle changes
      setCurrentPage(1);
      // Exit edit mode when vehicle changes
      setIsEditing(false);
    }
  }, [selectedVehicle]);

  const handleFieldChange = (key: string, value: string | number | boolean) => {
    if (!editedData) return;
    
    // Preserve the original type - if original was number, try to parse as number
    const originalValue = vehicleData?.[key];
    let parsedValue: string | number | boolean = value;
    
    if (typeof originalValue === 'number' && typeof value === 'string' && value !== '') {
      const numValue = Number(value);
      if (!isNaN(numValue)) {
        parsedValue = numValue;
      }
    }
    
    setEditedData({
      ...editedData,
      [key]: parsedValue
    });
  };

  const handleEdit = () => {
    if (vehicleData) {
      setEditedData({ ...vehicleData });
      setIsEditing(true);
    }
  };

  const handleSave = async () => {
    if (!editedData || !editedData.id) {
      console.error('No vehicle data or ID');
      setToast({ message: 'Error: No vehicle data to save', type: 'error' });
      setTimeout(() => setToast(null), 3000);
      return;
    }
    
    try {
      const res = await fetch(`/api/edit_vehicle`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(editedData),
      });
      const data = await res.json();
      console.log(data);
      // Update the vehicle data with the saved data
      setVehicleData({ ...editedData });
      setIsEditing(false);
      setToast({ message: 'Vehicle data saved successfully!', type: 'success' });
      setTimeout(() => setToast(null), 3000);
    } catch (error) {
      console.error('Error updating vehicle:', error);
      setToast({ message: 'Error saving vehicle data', type: 'error' });
      setTimeout(() => setToast(null), 3000);
    }
  };

  const handleDeleteClick = () => {
    if (!vehicleData || !vehicleData.id) {
      setToast({ message: 'Error: No vehicle to delete', type: 'error' });
      setTimeout(() => setToast(null), 3000);
      return;
    }
    setShowDeleteModal(true);
  };

  const handleDeleteConfirm = async () => {
    if (!vehicleData || !vehicleData.id) {
      console.error('No vehicle data or ID');
      setToast({ message: 'Error: No vehicle to delete', type: 'error' });
      setTimeout(() => setToast(null), 3000);
      setShowDeleteModal(false);
      return;
    }
    
    try {
      const res = await fetch(`/api/delete_vehicle`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ id: vehicleData.id }),
      });
      const data = await res.json();
      console.log(data);
      
      if (res.ok) {
        setToast({ message: 'Vehicle deleted successfully!', type: 'success' });
        setTimeout(() => setToast(null), 3000);
        // Clear selection and refresh sidebar
        setSelectedVehicle(null);
        setVehicleData(null);
        setEditedData(null);
        setIsEditing(false);
        setRefreshTrigger(prev => prev + 1);
      } else {
        setToast({ message: data.message || 'Error deleting vehicle', type: 'error' });
        setTimeout(() => setToast(null), 3000);
      }
      setShowDeleteModal(false);
    } catch (error) {
      console.error('Error deleting vehicle:', error);
      setToast({ message: 'Error deleting vehicle', type: 'error' });
      setTimeout(() => setToast(null), 3000);
      setShowDeleteModal(false);
    }
  };

  useEffect(() => {
    setSelectedVehicle(3);
  }, []);

  return (
    <>
      {toast && (
        <div className={`toast toast-bottom toast-end z-50 font-mono`}>
          <div 
            className={`alert ${
              toast.type === 'success' 
                ? 'bg-[#20171e] text-yellow-500 border border-yellow-500' 
                : 'bg-red-900 text-yellow-500 border border-yellow-500'
            } text-center`}
          >
            <span>{toast.message}</span>
          </div>
        </div>
      )}
      <div className="fixed right-0 flex h-screen w-3/4 flex-row font-mono" data-theme="luxury">
        <Navbar />
        <div
          className={`flex-grow w-full h-full flex items-center justify-center rounded-3xl`}
          style={{ backgroundColor: '#110e12' }}
        >
            {selectedVehicle === -1 ? (
              <div className="flex flex-col items-center">
                <p>Add a new vehicle</p>
                <CSVImporterBox 
                  type="vehicle" 
                  onUploadComplete={() => {
                    setRefreshTrigger(prev => prev + 1);
                  }}
                />
              </div>
            ) : selectedVehicle ? (
              <div className="flex flex-col items-center">
                <div className="flex items-center gap-4 mb-4">
                  <p>{typeof vehicleData?.vehicle_name === 'string' ? vehicleData.vehicle_name : 'N/A'}</p>
                  {!isEditing ? (
                    <>
                      <button className="btn" onClick={handleEdit}>
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" className="bi bi-pencil-square" viewBox="0 0 16 16">
                          <path d="M15.502 1.94a.5.5 0 0 1 0 .706L14.459 3.69l-2-2L13.502.646a.5.5 0 0 1 .707 0l1.293 1.293zm-1.75 2.456-2-2L4.939 9.21a.5.5 0 0 0-.121.196l-.805 2.414a.25.25 0 0 0 .316.316l2.414-.805a.5.5 0 0 0 .196-.12l6.813-6.814z"/>
                          <path fillRule="evenodd" d="M1 13.5A1.5 1.5 0 0 0 2.5 15h11a1.5 1.5 0 0 0 1.5-1.5v-6a.5.5 0 0 0-1 0v6a.5.5 0 0 1-.5.5h-11a.5.5 0 0 1-.5-.5v-11a.5.5 0 0 1 .5-.5H9a.5.5 0 0 0 0-1H2.5A1.5 1.5 0 0 0 1 2.5z"/>
                        </svg>
                      </button>
                      <button className="btn" onClick={handleDeleteClick}>
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" className="bi bi-trash-fill" viewBox="0 0 16 16">
                          <path d="M2.5 1a1 1 0 0 0-1 1v1a1 1 0 0 0 1 1H3v9a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2V4h.5a1 1 0 0 0 1-1V2a1 1 0 0 0-1-1H10a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1zm3 4a.5.5 0 0 1 .5.5v7a.5.5 0 0 1-1 0v-7a.5.5 0 0 1 .5-.5M8 5a.5.5 0 0 1 .5.5v7a.5.5 0 0 1-1 0v-7A.5.5 0 0 1 8 5m3 .5v7a.5.5 0 0 1-1 0v-7a.5.5 0 0 1 1 0"/>
                        </svg>
                      </button>
                    </>
                  ) : (
                    <button className="btn btn-primary" onClick={handleSave}>
                      Save
                    </button>
                  )}
                </div>
                <div className="w-full max-w-4xl">
                  <div className="overflow-auto" style={{ maxHeight: '70vh' }}>
                    <table className="table-auto mt-4 w-full" style={{ tableLayout: 'fixed', minHeight: '250px' }}>
                      <thead>
                        <tr>
                          <th className="px-4 py-2 sticky top-0 bg-gray-800">Attribute</th>
                          <th className="px-4 py-2 sticky top-0 bg-gray-800">Value</th>
                        </tr>
                      </thead>
                      <tbody>
                        {editedData && (() => {
                          const entries = Object.entries(editedData)
                            .filter(([key]) => key !== 'id' && key !== "vehicle_name")
                            .sort(([a], [b]) => {
                              // Sort: vehicle_name first, then alphabetically
                              if (a === 'vehicle_name') return -1;
                              if (b === 'vehicle_name') return 1;
                              return a.localeCompare(b);
                            });
                          
                          // Calculate itemsPerPage to ensure max 5 pages, but cap at maxItemsPerPage
                          const itemsPerPage = Math.min(maxItemsPerPage, Math.ceil(entries.length / maxPages));
                          const totalPages = Math.min(maxPages, Math.ceil(entries.length / itemsPerPage));
                          const startIndex = (currentPage - 1) * itemsPerPage;
                          const endIndex = startIndex + itemsPerPage;
                          const currentEntries = entries.slice(startIndex, endIndex);
                          
                          // Always render exactly itemsPerPage rows to maintain consistent table height
                          const rowsToRender = Array.from({ length: itemsPerPage }, (_, i) => {
                            return currentEntries[i] || null;
                          });

                          return (
                            <>
                              {rowsToRender.map((entry, index) => {
                                if (entry) {
                                  const [key, value] = entry;
                                  const originalValue = vehicleData?.[key];
                                  const isNumber = typeof originalValue === 'number';
                                  const isBoolean = typeof originalValue === 'boolean';
                                  
                                  return (
                                    <tr key={key} style={{ height: '50px' }}>
                                      <td className="border px-4 py-2">{formatFieldName(key)}</td>
                                      <td className="border px-4 py-2">
                                        {isEditing ? (
                                          isBoolean ? (
                                            <select
                                              className="input input-bordered input-sm w-full"
                                              value={value ? 'true' : 'false'}
                                              onChange={(e) => handleFieldChange(key, e.target.value === 'true')}
                                            >
                                              <option value="true">Yes</option>
                                              <option value="false">No</option>
                                            </select>
                                          ) : (
                                            <input
                                              type={isNumber ? "number" : "text"}
                                              className="input input-bordered input-sm w-full"
                                              value={value?.toString() || ''}
                                              onChange={(e) => handleFieldChange(key, e.target.value)}
                                            />
                                          )
                                        ) : (
                                          formatFieldValue(value)
                                        )}
                                      </td>
                                    </tr>
                                  );
                                } else {
                                  return (
                                    <tr key={`empty-${index}`} style={{ height: '50px' }}>
                                      <td className="border px-4 py-2">&nbsp;</td>
                                      <td className="border px-4 py-2">&nbsp;</td>
                                    </tr>
                                  );
                                }
                              })}
                            </>
                          );
                        })()}
                      </tbody>
                    </table>
                  </div>
                  {editedData && (() => {
                    const entries = Object.entries(editedData)
                      .filter(([key]) => key !== 'id' && key !== "vehicle_name");
                    
                    // Calculate itemsPerPage to ensure max 5 pages, but cap at maxItemsPerPage
                    const itemsPerPage = Math.min(maxItemsPerPage, Math.ceil(entries.length / maxPages));
                    const totalPages = Math.min(maxPages, Math.ceil(entries.length / itemsPerPage));
                    
                    if (totalPages <= 1) return null;

                    return (
                      <div className="flex items-center justify-center gap-2 mt-4">
                        {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                          <button
                            key={pageNum}
                            className={`btn btn-sm w-12 h-12 ${
                              currentPage === pageNum 
                                ? 'btn-active bg-primary text-primary-content' 
                                : 'btn-outline'
                            }`}
                            onClick={() => setCurrentPage(pageNum)}
                          >
                            {pageNum}
                          </button>
                        ))}
                      </div>
                    );
                  })()}
                </div>
              </div>
            ) : (
              <p>Select a Vehicle</p>
            )}
        </div>
        <VehicleEditSidebar onSelect={handleVehicleSelect} refreshTrigger={refreshTrigger} />
      </div>
      {/* Delete Confirmation Modal */}
      <dialog className={`modal ${showDeleteModal ? 'modal-open' : ''}`}>
        <div className="modal-box" style={{ backgroundColor: '#20171e' }}>
          <h3 className="font-bold text-lg mb-4">Confirm Delete</h3>
          <p className="py-4">
            Are you sure you want to delete "{typeof vehicleData?.vehicle_name === 'string' ? vehicleData.vehicle_name : 'this vehicle'}"? 
            This action cannot be undone.
          </p>
          <div className="modal-action">
            <button className="btn btn-error" onClick={handleDeleteConfirm}>
              Delete
            </button>
            <button className="btn" onClick={() => setShowDeleteModal(false)}>
              Cancel
            </button>
          </div>
        </div>
        <form method="dialog" className="modal-backdrop" onClick={() => setShowDeleteModal(false)}>
          <button>close</button>
        </form>
      </dialog>
    </>
  );
};

export default VehiclesPage