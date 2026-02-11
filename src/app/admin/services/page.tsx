'use client';

import { useState, useEffect } from 'react';
import { Package, Plus, Edit2, Trash2, Tag, CheckCircle, XCircle } from 'lucide-react';

interface Service {
    _id: string;
    name: string;
    description: string;
    defaultPrice: number;
    isActive: boolean;
}

export default function ServicesPage() {
    const [services, setServices] = useState<Service[]>([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [formData, setFormData] = useState({ name: '', description: '', defaultPrice: '' });

    useEffect(() => {
        fetchServices();
    }, []);

    const fetchServices = async () => {
        try {
            const res = await fetch('/api/services');
            const data = await res.json();
            if (Array.isArray(data)) {
                setServices(data);
            }
        } catch (err) {
            console.error('Failed to fetch services', err);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const res = await fetch('/api/services', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...formData,
                    defaultPrice: parseFloat(formData.defaultPrice)
                })
            });

            if (res.ok) {
                setShowModal(false);
                setFormData({ name: '', description: '', defaultPrice: '' });
                fetchServices();
            }
        } catch (err) {
            console.error('Failed to create service', err);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-white">Services</h1>
                    <p className="text-gray-400 text-sm">Define the services and base pricing for your clients.</p>
                </div>
                <button
                    onClick={() => setShowModal(true)}
                    className="flex items-center justify-center gap-2 bg-purple-600 hover:bg-purple-500 text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors"
                >
                    <Plus size={18} />
                    Add Service
                </button>
            </div>

            {loading ? (
                <div className="text-center py-10 text-gray-500 animate-pulse">Loading services...</div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {services.map((service) => (
                        <div key={service._id} className="bg-gray-900 border border-gray-800 rounded-xl p-5 hover:border-gray-700 transition-colors group relative overflow-hidden">
                            {/* Accent Line */}
                            <div className="absolute top-0 left-0 w-1 h-full bg-purple-600"></div>

                            <div className="flex justify-between items-start mb-3">
                                <div className="p-2 bg-gray-800 rounded-lg text-purple-400">
                                    <Package size={20} />
                                </div>
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 ${service.isActive ? 'bg-green-900/30 text-green-400' : 'bg-red-900/30 text-red-400'
                                    }`}>
                                    {service.isActive ? <CheckCircle size={10} /> : <XCircle size={10} />}
                                    {service.isActive ? 'Active' : 'Inactive'}
                                </span>
                            </div>

                            <h3 className="text-lg font-bold text-white mb-1">{service.name}</h3>
                            <p className="text-sm text-gray-400 mb-4 line-clamp-2 min-h-[40px]">{service.description || 'No description provided.'}</p>

                            <div className="flex items-center gap-2 text-2xl font-bold text-white mb-6">
                                <span className="text-xs text-gray-500 font-normal self-start mt-2">₹</span>
                                {service.defaultPrice.toLocaleString()}
                                <span className="text-xs text-gray-500 font-normal self-end mb-1">/mo</span>
                            </div>

                            <div className="flex gap-2 pt-4 border-t border-gray-800">
                                <button className="flex-1 py-2 text-sm text-gray-400 hover:text-white hover:bg-gray-800 rounded transition-colors flex items-center justify-center gap-2">
                                    <Edit2 size={14} />
                                    Edit
                                </button>
                                <button className="flex-1 py-2 text-sm text-red-400 hover:text-red-300 hover:bg-red-900/20 rounded transition-colors flex items-center justify-center gap-2">
                                    <Trash2 size={14} />
                                    Delete
                                </button>
                            </div>
                        </div>
                    ))}

                    {services.length === 0 && (
                        <div className="col-span-full py-12 text-center text-gray-500 bg-gray-900/50 rounded-xl border border-dashed border-gray-800">
                            <Tag size={48} className="mx-auto mb-4 opacity-50" />
                            <p>No services found.</p>
                            <button onClick={() => setShowModal(true)} className="text-purple-400 hover:underline mt-2">Create your first service</button>
                        </div>
                    )}
                </div>
            )}

            {/* Modal */}
            {showModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
                    <div className="bg-gray-900 rounded-xl border border-gray-800 w-full max-w-md p-6 shadow-2xl">
                        <h2 className="text-xl font-bold text-white mb-6">Add New Service</h2>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="block text-sm text-gray-400 mb-1">Service Name</label>
                                <input
                                    type="text" required
                                    className="w-full bg-gray-800 border border-gray-700 rounded-lg p-2.5 text-white placeholder-gray-500 outline-none focus:ring-2 focus:ring-blue-600 focus:border-gray-600 transition-all"
                                    value={formData.name}
                                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="block text-sm text-gray-400 mb-1">Description</label>
                                <textarea
                                    className="w-full bg-gray-800 border border-gray-700 rounded-lg p-2.5 text-white placeholder-gray-500 outline-none focus:ring-2 focus:ring-blue-600 focus:border-gray-600 transition-all min-h-[80px]"
                                    rows={3}
                                    value={formData.description}
                                    onChange={e => setFormData({ ...formData, description: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="block text-sm text-gray-400 mb-1">Default Price (₹)</label>
                                <input
                                    type="number" required min="0"
                                    className="w-full bg-gray-800 border border-gray-700 rounded-lg p-2.5 text-white placeholder-gray-500 outline-none focus:ring-2 focus:ring-blue-600 focus:border-gray-600 transition-all"
                                    value={formData.defaultPrice}
                                    onChange={e => setFormData({ ...formData, defaultPrice: e.target.value })}
                                />
                            </div>
                            <div className="flex justify-end gap-3 mt-6">
                                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 rounded text-gray-400 hover:bg-gray-800">Cancel</button>
                                <button type="submit" className="px-4 py-2 bg-purple-600 rounded hover:bg-purple-500 text-white font-medium">Create Service</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
