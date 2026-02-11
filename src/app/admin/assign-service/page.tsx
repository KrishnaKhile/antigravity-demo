'use client';

import { useState, useEffect } from 'react';
import { Link2, Plus, Calendar, IndianRupee, User, Zap, Clock } from 'lucide-react';

interface Assignment {
    _id: string;
    client: { _id: string; name: string };
    service: { _id: string; name: string; defaultPrice: number };
    customPrice: number;
    billingCycle: string;
    isActive: boolean;
    startDate: string;
    endDate?: string;
    nextBillingDate?: string;
}

interface Option { _id: string; name: string; defaultPrice?: number }

export default function AssignmentsPage() {
    const [assignments, setAssignments] = useState<Assignment[]>([]);
    const [clients, setClients] = useState<Option[]>([]);
    const [services, setServices] = useState<Option[]>([]);

    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);

    const [formData, setFormData] = useState({
        clientId: '',
        serviceId: '',
        customPrice: '',
        billingCycle: 'MONTHLY',
        startDate: new Date().toISOString().split('T')[0], // Default today
        endDate: ''
    });

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [assRes, cliRes, srvRes] = await Promise.all([
                fetch('/api/client-services'),
                fetch('/api/clients'),
                fetch('/api/services')
            ]);

            const assData = await assRes.json();
            const cliData = await cliRes.json();
            const srvData = await srvRes.json();

            if (Array.isArray(assData)) setAssignments(assData);
            if (Array.isArray(cliData)) setClients(cliData);
            if (Array.isArray(srvData)) setServices(srvData);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleServiceChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const srvId = e.target.value;
        const srv = services.find(s => s._id === srvId);
        setFormData({
            ...formData,
            serviceId: srvId,
            customPrice: srv ? (srv.defaultPrice?.toString() || '') : ''
        });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const res = await fetch('/api/client-services', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });

            if (res.ok) {
                setShowModal(false);
                setFormData({
                    clientId: '', serviceId: '', customPrice: '', billingCycle: 'MONTHLY',
                    startDate: new Date().toISOString().split('T')[0], endDate: ''
                });
                fetchData();
            } else {
                const err = await res.json();
                alert(err.error || 'Failed to assign');
            }
        } catch (err) {
            console.error(err);
        }
    };

    // Helper to calculate next invoice period display
    const getInvoicePeriod = (nextDate?: string, cycle?: string) => {
        if (!nextDate) return 'N/A';
        const start = new Date(nextDate);
        const end = new Date(start);

        if (cycle === 'MONTHLY') end.setMonth(end.getMonth() + 1);
        else if (cycle === 'YEARLY') end.setFullYear(end.getFullYear() + 1);
        else return 'One Time'; // One Time

        // Subtract 1 day for inclusive end date? Standard practice: Jan 1 to Jan 31.
        end.setDate(end.getDate() - 1);

        return `${start.toLocaleDateString()} - ${end.toLocaleDateString()}`;
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-white">Service Assignments</h1>
                    <p className="text-gray-400 text-sm">Link services to clients and customize pricing.</p>
                </div>
                <button
                    onClick={() => setShowModal(true)}
                    className="flex items-center justify-center gap-2 bg-pink-600 hover:bg-pink-500 text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors"
                >
                    <Plus size={18} />
                    New Assignment
                </button>
            </div>

            {loading ? (
                <div className="text-center py-10 text-gray-500 animate-pulse">Loading assignments...</div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {assignments.map((item) => (
                        <div key={item._id} className="bg-gray-900 border border-gray-800 rounded-xl p-5 hover:border-gray-700 transition-colors flex flex-col justify-between shadow-lg">
                            <div>
                                <div className="flex justify-between items-start mb-4">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-full bg-gray-800 flex items-center justify-center text-pink-500 border border-gray-700">
                                            <Zap size={20} />
                                        </div>
                                        <div className="overflow-hidden">
                                            <h3 className="text-white font-semibold truncate w-full" title={item.service?.name}>{item.service?.name || 'Unknown Service'}</h3>
                                            <p className="text-gray-400 text-xs flex items-center gap-1 truncate">
                                                <User size={10} />
                                                {item.client?.name || 'Unknown Client'}
                                            </p>
                                        </div>
                                    </div>
                                    <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider ${item.isActive ? 'bg-green-900/30 text-green-400' : 'bg-gray-800 text-gray-500'
                                        }`}>
                                        {item.isActive ? 'Active' : 'Inactive'}
                                    </span>
                                </div>

                                {/* Dates Info */}
                                <div className="bg-gray-800/30 rounded-lg p-3 mb-4 space-y-2 border border-gray-800">
                                    <div className="flex justify-between text-xs">
                                        <span className="text-gray-500 flex items-center gap-1"><Calendar size={10} /> Start Date:</span>
                                        <span className="text-gray-300">{new Date(item.startDate).toLocaleDateString()}</span>
                                    </div>
                                    <div className="flex justify-between text-xs">
                                        <span className="text-gray-500 flex items-center gap-1"><Clock size={10} /> End Date:</span>
                                        <span className="text-gray-300">{item.endDate ? new Date(item.endDate).toLocaleDateString() : 'Never'}</span>
                                    </div>
                                </div>

                                {/* Billing Details */}
                                <div className="grid grid-cols-2 gap-2 mb-4">
                                    <div className="bg-gray-800/50 rounded p-2 border border-gray-800">
                                        <p className="text-gray-500 text-[10px] uppercase tracking-wide mb-1">Price / Cycle</p>
                                        <div className="flex flex-col">
                                            <div className="flex items-center gap-1 text-green-400 font-bold">
                                                <IndianRupee size={12} />
                                                {item.customPrice.toLocaleString()}
                                            </div>
                                            <span className="text-[10px] text-gray-500">{item.billingCycle}</span>
                                        </div>
                                    </div>
                                    <div className="bg-gray-800/50 rounded p-2 border border-gray-800">
                                        <p className="text-gray-500 text-[10px] uppercase tracking-wide mb-1">Next Bill Period</p>
                                        <div className="flex flex-col">
                                            <span className="text-gray-300 font-medium text-xs" title={getInvoicePeriod(item.nextBillingDate, item.billingCycle)}>
                                                {getInvoicePeriod(item.nextBillingDate, item.billingCycle)}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="flex gap-2 pt-2 border-t border-gray-800">
                                <button className="flex-1 py-1.5 text-xs font-medium text-gray-400 hover:text-white hover:bg-gray-800 rounded transition-colors">
                                    Edit
                                </button>
                                <button className="flex-1 py-1.5 text-xs font-medium text-red-400 hover:text-red-300 hover:bg-red-900/20 rounded transition-colors">
                                    End Service
                                </button>
                            </div>
                        </div>
                    ))}

                    {assignments.length === 0 && (
                        <div className="col-span-full py-12 text-center text-gray-500">
                            <Link2 size={48} className="mx-auto mb-4 opacity-50" />
                            <p>No active assignments.</p>
                        </div>
                    )}
                </div>
            )}

            {/* Modal */}
            {showModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
                    <div className="bg-gray-900 rounded-xl border border-gray-800 w-full max-w-lg p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
                        <h2 className="text-xl font-bold text-white mb-6">Assign Service</h2>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm text-gray-400 mb-1">Client</label>
                                    <select
                                        required
                                        className="w-full bg-gray-800 border border-gray-700 rounded-lg p-2.5 text-white placeholder-gray-500 outline-none focus:ring-2 focus:ring-blue-600 focus:border-gray-600 transition-all appearance-none"
                                        value={formData.clientId}
                                        onChange={e => setFormData({ ...formData, clientId: e.target.value })}
                                    >
                                        <option value="">-- Choose Client --</option>
                                        {clients.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm text-gray-400 mb-1">Service</label>
                                    <select
                                        required
                                        className="w-full bg-gray-800 border border-gray-700 rounded-lg p-2.5 text-white placeholder-gray-500 outline-none focus:ring-2 focus:ring-blue-600 focus:border-gray-600 transition-all appearance-none"
                                        value={formData.serviceId}
                                        onChange={handleServiceChange}
                                    >
                                        <option value="">-- Choose Service --</option>
                                        {services.map(s => <option key={s._id} value={s._id}>{s.name} (₹{s.defaultPrice})</option>)}
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm text-gray-400 mb-1">Billing Start Date</label>
                                    <input
                                        type="date" required
                                        className="w-full bg-gray-800 border border-gray-700 rounded-lg p-2.5 text-white placeholder-gray-500 outline-none focus:ring-2 focus:ring-blue-600 focus:border-gray-600 transition-all"
                                        value={formData.startDate}
                                        onChange={e => setFormData({ ...formData, startDate: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm text-gray-400 mb-1">End Date (Optional)</label>
                                    <input
                                        type="date"
                                        className="w-full bg-gray-800 border border-gray-700 rounded-lg p-2.5 text-white placeholder-gray-500 outline-none focus:ring-2 focus:ring-blue-600 focus:border-gray-600 transition-all"
                                        value={formData.endDate}
                                        onChange={e => setFormData({ ...formData, endDate: e.target.value })}
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm text-gray-400 mb-1">Custom Price (₹)</label>
                                    <input
                                        type="number" required
                                        className="w-full bg-gray-800 border border-gray-700 rounded-lg p-2.5 text-white placeholder-gray-500 outline-none focus:ring-2 focus:ring-blue-600 focus:border-gray-600 transition-all"
                                        value={formData.customPrice}
                                        onChange={e => setFormData({ ...formData, customPrice: e.target.value })}
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm text-gray-400 mb-1">Billing Cycle</label>
                                    <select
                                        className="w-full bg-gray-800 border border-gray-700 rounded-lg p-2.5 text-white placeholder-gray-500 outline-none focus:ring-2 focus:ring-blue-600 focus:border-gray-600 transition-all appearance-none"
                                        value={formData.billingCycle}
                                        onChange={e => setFormData({ ...formData, billingCycle: e.target.value })}
                                    >
                                        <option value="MONTHLY">Monthly</option>
                                        <option value="YEARLY">Yearly</option>
                                        <option value="ONE_TIME">One Time</option>
                                    </select>
                                </div>
                            </div>

                            <div className="flex justify-end gap-3 mt-6">
                                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 rounded text-gray-400 hover:bg-gray-800">Cancel</button>
                                <button type="submit" className="px-4 py-2 bg-pink-600 rounded hover:bg-pink-500 text-white font-medium">Assign</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
