'use client';
import React, { useState, useEffect } from 'react'
import TrackEditSidebar from '../components/TrackEditSidebar/TrackEditSidebar';
import Navbar from '../components/Navbar/Navbar'
import CSVImporterBox from '../components/CSVImporterBox/CSVImporterBox';

type TrackData = Record<string, unknown>;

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

const TracksPage: React.FC = () => {
  const [selectedTrack, setSelectedTrack] = useState<string | number | null>(null);
  const [trackData, setTrackData] = useState<TrackData | null>(null);
  const [editedData, setEditedData] = useState<TrackData | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const itemsPerPage = 7; // Always 7 items per page

  const handleTrackSelect = (id: number) => {
    setSelectedTrack(id);
  };

  useEffect(() => {
    const getTrackData = async (id: number) => {
      const res = await fetch(`/api/get_track?track_id={id}`.replace('{id}', id.toString()), {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (res.status === 500) {
        // Clear selection on 500 error to show "no track selected" page
        // Unless we're on the select track page (selectedTrack === -1)
        if (selectedTrack !== -1) {
          setSelectedTrack(null);
          setTrackData(null);
          setEditedData(null);
          setIsEditing(false);
        }
        return;
      }
      
      const data = await res.json();
      setTrackData(data);
      console.log(data);
      return data;
    };

    if (typeof selectedTrack === 'number') {
      getTrackData(selectedTrack).then((data) => {
        if (data) {
          console.log(data);
          setEditedData({ ...data });
        }
      });
      // Reset to first page when track changes
      setCurrentPage(1);
      // Exit edit mode when track changes
      setIsEditing(false);
    }
  }, [selectedTrack]);

  const handleFieldChange = (key: string, value: string | number | boolean) => {
    if (!editedData) return;
    
    // Preserve the original type - if original was number, try to parse as number
    const originalValue = trackData?.[key];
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
    if (trackData) {
      setEditedData({ ...trackData });
      setIsEditing(true);
    }
  };

  const handleSave = async () => {
    if (!editedData || !editedData.id) {
      console.error('No track data or ID');
      setToast({ message: 'Error: No track data to save', type: 'error' });
      setTimeout(() => setToast(null), 3000);
      return;
    }
    
    try {
      const res = await fetch(`/api/edit_track`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(editedData),
      });
      const data = await res.json();
      console.log(data);
      // Update the track data with the saved data
      setTrackData({ ...editedData });
      setIsEditing(false);
      setToast({ message: 'Track data saved successfully!', type: 'success' });
      setTimeout(() => setToast(null), 3000);
    } catch (error) {
      console.error('Error updating track:', error);
      setToast({ message: 'Error saving track data', type: 'error' });
      setTimeout(() => setToast(null), 3000);
    }
  };

  const handleDeleteClick = () => {
    if (!trackData || !trackData.id) {
      setToast({ message: 'Error: No track to delete', type: 'error' });
      setTimeout(() => setToast(null), 3000);
      return;
    }
    setShowDeleteModal(true);
  };

  const handleDeleteConfirm = async () => {
    if (!trackData || !trackData.id) {
      console.error('No track data or ID');
      setToast({ message: 'Error: No track to delete', type: 'error' });
      setTimeout(() => setToast(null), 3000);
      setShowDeleteModal(false);
      return;
    }
    
    try {
      const res = await fetch(`/api/delete_track`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ id: trackData.id }),
      });
      const data = await res.json();
      console.log(data);
      
      if (res.ok) {
        setToast({ message: 'Track deleted successfully!', type: 'success' });
        setTimeout(() => setToast(null), 3000);
        // Clear selection and refresh sidebar
        setSelectedTrack(null);
        setTrackData(null);
        setEditedData(null);
        setIsEditing(false);
        setRefreshTrigger(prev => prev + 1);
      } else {
        setToast({ message: data.message || 'Error deleting track', type: 'error' });
        setTimeout(() => setToast(null), 3000);
      }
      setShowDeleteModal(false);
    } catch (error) {
      console.error('Error deleting track:', error);
      setToast({ message: 'Error deleting track', type: 'error' });
      setTimeout(() => setToast(null), 3000);
      setShowDeleteModal(false);
    }
  };

  useEffect(() => {
    setSelectedTrack(1);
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
            {selectedTrack === -1 ? (
              <div className="flex flex-col items-center">
                <p>Add a new track</p>
                <CSVImporterBox 
                  type="track" 
                  onUploadComplete={() => {
                    setRefreshTrigger(prev => prev + 1);
                  }}
                />
              </div>
            ) : selectedTrack ? (
              <div className="flex flex-col items-center">
                <div className="flex items-center gap-4 mb-4">
                  <p>{typeof trackData?.track_name === 'string' ? trackData.track_name : 'N/A'}</p>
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
                    <table className="table-auto mt-4 w-full" style={{ tableLayout: 'fixed', minHeight: '350px' }}>
                      <thead>
                        <tr>
                          <th className="px-4 py-2 sticky top-0 bg-gray-800">Attribute</th>
                          <th className="px-4 py-2 sticky top-0 bg-gray-800">Value</th>
                        </tr>
                      </thead>
                      <tbody>
                        {editedData && (() => {
                          const entries = Object.entries(editedData)
                            .filter(([key]) => key !== 'id' && key !== "track_name")
                            .sort(([a], [b]) => {
                              // Sort: track_name first, then alphabetically
                              if (a === 'track_name') return -1;
                              if (b === 'track_name') return 1;
                              return a.localeCompare(b);
                            });
                          
                          // Always 7 items per page
                          const totalPages = Math.ceil(entries.length / itemsPerPage);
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
                                  const originalValue = trackData?.[key];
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
                      .filter(([key]) => key !== 'id' && key !== "track_name");
                    
                    // Always 7 items per page
                    const totalPages = Math.ceil(entries.length / itemsPerPage);
                    
                    if (totalPages <= 1) return null;

                    // Show up to 10 page tabs, or all pages if less than 10
                    const maxTabsToShow = 10;
                    const tabsToShow = Math.min(maxTabsToShow, totalPages);

                    return (
                      <div className="flex items-center justify-center gap-2 mt-4">
                        {Array.from({ length: tabsToShow }, (_, i) => i + 1).map((pageNum) => (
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
                        {totalPages > maxTabsToShow && (
                          <span className="text-sm px-2">... {totalPages}</span>
                        )}
                      </div>
                    );
                  })()}
                </div>
              </div>
            ) : (
              <p>Select a Track</p>
            )}
        </div>
        <TrackEditSidebar onSelect={handleTrackSelect} refreshTrigger={refreshTrigger} />
      </div>
      {/* Delete Confirmation Modal */}
      <dialog className={`modal ${showDeleteModal ? 'modal-open' : ''}`}>
        <div className="modal-box" style={{ backgroundColor: '#20171e' }}>
          <h3 className="font-bold text-lg mb-4">Confirm Delete</h3>
          <p className="py-4">
            Are you sure you want to delete "{typeof trackData?.track_name === 'string' ? trackData.track_name : 'this track'}"? 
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

export default TracksPage