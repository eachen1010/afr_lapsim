'use client';
import React, { useState, useEffect } from 'react';

type VehicleData = Record<string, unknown>;

interface VehicleEditModalProps {
    isOpen: boolean;
    onClose: () => void;
    initVehicleData: Record<string, unknown> | null;
}

// Helper function to format field names (snake_case to Title Case)
const formatFieldName = (key: string): string => {
  return key
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

const VehicleEditModal: React.FC<VehicleEditModalProps> = ({ isOpen, onClose, initVehicleData }) => {
    const [vehicleData, setVehicleData] = useState<VehicleData | null>(null);

    const editVehicleData = async () => {
        if (!vehicleData || !vehicleData.id) {
            console.error('No vehicle data or ID');
            return;
        }
        
        console.log("vehicle submit\n", vehicleData.id);
        console.log(vehicleData);
        try {
            const res = await fetch(`/api/edit_vehicle`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(vehicleData),
            });
            const data = await res.json();
            console.log(data);
            // Close modal after successful save
            const modal = document.getElementById('edit_modal') as HTMLDialogElement;
            if (modal) {
                modal.close();
            }
            // Reload the page to show updated data
            window.location.reload();
            return data;
        } catch (error) {
            console.error('Error updating vehicle:', error);
        }
    };

    useEffect(() => {
        console.log('initVehicleData:', initVehicleData);
        if (initVehicleData) {
            setVehicleData({ ...initVehicleData });
        }
    }, [initVehicleData]);

    const handleFieldChange = (key: string, value: string | number | boolean) => {
        if (!vehicleData) return;
        
        // Preserve the original type - if original was number, try to parse as number
        const originalValue = vehicleData[key];
        let parsedValue: string | number | boolean = value;
        
        if (typeof originalValue === 'number' && typeof value === 'string' && value !== '') {
            const numValue = Number(value);
            if (!isNaN(numValue)) {
                parsedValue = numValue;
            }
        }
        
        setVehicleData({
            ...vehicleData,
            [key]: parsedValue
        });
    };

    if (!vehicleData) return null;

    // Get all fields except id, sorted alphabetically
    const fields = Object.entries(vehicleData)
        .filter(([key]) => key !== 'id')
        .sort(([a], [b]) => a.localeCompare(b));

  return (
    <div>
        <dialog id="edit_modal" className="modal bg-[#20171e] items-center justify-center p-4 w-[90vw] max-w-2xl max-h-[90vh] rounded-2xl overflow-y-auto">
            <div className="modal-box max-w-2xl">
                <h3 className="font-bold text-lg mb-4">Edit Vehicle</h3>
                <form onSubmit={(e) => {
                    e.preventDefault();
                    editVehicleData();
                }}>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[60vh] overflow-y-auto">
                        {fields.map(([key, value]) => {
                            const isNumber = typeof value === 'number';
                            const isBoolean = typeof value === 'boolean';
                            
                            return (
                                <div key={key} className="form-control">
                                    <label className="label">
                                        <span className="label-text text-sm">{formatFieldName(key)}</span>
                                    </label>
                                    {isBoolean ? (
                                        <select
                                            className="select select-bordered"
                                            value={value ? 'true' : 'false'}
                                            onChange={(e) => handleFieldChange(key, e.target.value === 'true')}
                                        >
                                            <option value="true">Yes</option>
                                            <option value="false">No</option>
                                        </select>
                                    ) : (
                                        <input
                                            type={isNumber ? "number" : "text"}
                                            placeholder={formatFieldName(key)}
                                            className="input input-bordered input-sm"
                                            value={value?.toString() || ''}
                                            onChange={(e) => handleFieldChange(key, e.target.value)}
                                        />
                                    )}
                                </div>
                            );
                        })}
                    </div>
                    <div className="modal-action mt-4">
                        <button type="submit" className="btn btn-primary">Save</button>
                        <button 
                            type="button" 
                            className="btn" 
                            onClick={() => {
                                const modal = document.getElementById('edit_modal') as HTMLDialogElement;
                                if (modal) {
                                    modal.close();
                                }
                            }}
                        >
                            Cancel
                        </button>
                    </div>
                </form>
            </div>
        </dialog>
    </div>
  );
};

export default VehicleEditModal