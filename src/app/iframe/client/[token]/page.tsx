'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';

interface Invoice {
    _id: string;
    invoiceNumber: string;
    totalAmount: number;
    status: string;
    dueDate: string;
    pdfUrl?: string;
    items: any[];
}

interface DueService {
    _id: string;
    service: { name: string; defaultPrice: number };
    customPrice: number;
    billingCycle: string;
    nextBillingDate?: string;
    startDate?: string;
    endDate?: string;
}

export default function IframePage() {
    const { token } = useParams();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [activeTab, setActiveTab] = useState<'invoices' | 'renewals'>('renewals');
    const [clientInfo, setClientInfo] = useState<{ _id: string, name: string, email: string, phone: string } | null>(null);
    const [invoices, setInvoices] = useState<Invoice[]>([]);
    const [dueServices, setDueServices] = useState<DueService[]>([]);

    // Selection States
    const [selectedInvoices, setSelectedInvoices] = useState<string[]>([]);
    const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);

    const [processing, setProcessing] = useState(false);

    useEffect(() => {
        // Load Razorpay Script
        const script = document.createElement('script');
        script.src = 'https://checkout.razorpay.com/v1/checkout.js';
        script.async = true;
        document.body.appendChild(script);

        if (token) {
            validateAndFetch(token as string);
        }
    }, [token]);

    const validateAndFetch = async (t: string) => {
        try {
            // 1. Auth Check & Client Info
            const authRes = await fetch('/api/iframe-auth', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ token: t })
            });

            if (!authRes.ok) {
                const err = await authRes.json();
                throw new Error(err.error || 'Access Denied');
            }

            const authData = await authRes.json();
            setClientInfo(authData.client);

            // 2. Fetch Invoices
            const invRes = await fetch(`/api/iframe-data?token=${t}`);
            const invData = await invRes.json();
            if (Array.isArray(invData.invoices)) {
                setInvoices(invData.invoices);
            }

            // 3. Fetch Due Services (Renewals)
            const dueRes = await fetch(`/api/iframe/services?token=${t}`);
            const dueData = await dueRes.json();
            if (Array.isArray(dueData)) {
                setDueServices(dueData);
                // Auto-select all due services by default
                setSelectedServiceIds(dueData.map(d => d._id));
            }

        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    // Toggle Selections
    const toggleInvoice = (id: string) => {
        if (selectedInvoices.includes(id)) {
            setSelectedInvoices(selectedInvoices.filter(i => i !== id));
        } else {
            setSelectedInvoices([...selectedInvoices, id]);
        }
    };

    const toggleService = (id: string) => {
        if (selectedServiceIds.includes(id)) {
            setSelectedServiceIds(selectedServiceIds.filter(s => s !== id));
        } else {
            setSelectedServiceIds([...selectedServiceIds, id]);
        }
    };

    // --- PAYMENT LOGIC ---

    const initiatePayment = async (invoicesToPay: any[]) => {
        if (invoicesToPay.length === 0) return;
        setProcessing(true);

        try {
            // 1. Create Order
            const res = await fetch('/api/payments/create-order', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    invoiceIds: invoicesToPay.map(i => i._id),
                    token: token // Pass token context if needed
                })
            });
            const data = await res.json();

            if (!res.ok) {
                alert("Order Creation Failed: " + data.error);
                setProcessing(false);
                return;
            }

            // 2. Open Razorpay
            const options = {
                key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || data.keyId,
                amount: data.amount,
                currency: data.currency,
                name: "TransPro Billing",
                description: `Payment for ${invoicesToPay.length} Invoices`,
                order_id: data.orderId,
                handler: async function (response: any) {
                    try {
                        const verifyRes = await fetch('/api/payments/verify', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                razorpay_payment_id: response.razorpay_payment_id,
                                razorpay_order_id: response.razorpay_order_id,
                                razorpay_signature: response.razorpay_signature
                            })
                        });

                        const verifyData = await verifyRes.json();
                        if (verifyRes.ok) {
                            alert("Payment Verified & Successful!");
                            window.location.reload();
                        } else {
                            alert("Payment verification failed: " + verifyData.error);
                        }
                    } catch (e) {
                        alert("Error verifying payment");
                    }
                },
                prefill: {
                    name: clientInfo?.name,
                    email: clientInfo?.email,
                    contact: clientInfo?.phone
                },
                theme: {
                    color: "#2563EB"
                }
            };

            const rzp = new (window as any).Razorpay(options);
            rzp.open();

        } catch (e) {
            console.error(e);
            alert("Payment failed to initialize");
        } finally {
            setProcessing(false);
        }
    };

    const handleRenewAndPay = async () => {
        if (selectedServiceIds.length === 0) return;
        if (!clientInfo) return;

        setProcessing(true);
        try {
            // Generate 'Just-in-Time' Invoice
            const invRes = await fetch('/api/invoices', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    clientId: clientInfo._id,
                    serviceIds: selectedServiceIds
                })
            });

            const invoice = await invRes.json();
            if (!invRes.ok) {
                alert("Failed to generate renewal invoice: " + invoice.error);
                setProcessing(false);
                return;
            }

            // Immediately Pay
            await initiatePayment([invoice]);

        } catch (e) {
            alert("Error initiating renewal");
            setProcessing(false);
        }
    };


    if (loading) {
        return (
            <div className="min-h-screen bg-transparent flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
                <div className="bg-white p-8 rounded-lg shadow-xl text-center max-w-md w-full border-t-4 border-red-500">
                    <h1 className="text-2xl font-bold text-gray-800 mb-2">Access Denied</h1>
                    <p className="text-red-500 mb-6">{error}</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col font-sans text-gray-900">
            {/* Header */}
            <div className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-10">
                <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold">
                            {clientInfo?.name ? clientInfo.name[0] : 'C'}
                        </div>
                        <span className="font-semibold text-lg tracking-tight text-gray-900">{clientInfo?.name || 'Loading...'}</span>
                    </div>

                    {/* Tabs */}
                    <div className="flex bg-gray-100 rounded-lg p-1 gap-1">
                        <button
                            onClick={() => setActiveTab('renewals')}
                            className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all ${activeTab === 'renewals' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                        >
                            Renewal Center
                        </button>
                        <button
                            onClick={() => setActiveTab('invoices')}
                            className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all ${activeTab === 'invoices' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                        >
                            Invoice History
                        </button>
                    </div>
                </div>
            </div>

            <main className="flex-1 max-w-4xl mx-auto w-full p-4 space-y-6">

                {/* RENEWALS TAB */}
                {activeTab === 'renewals' && (
                    <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-blue-50/50">
                                <div>
                                    <h2 className="text-xl font-bold text-gray-900">Service Renewals</h2>
                                    <p className="text-sm text-gray-500">Select expiring services to renew instantly.</p>
                                </div>
                            </div>

                            {dueServices.length === 0 ? (
                                <div className="p-12 text-center text-gray-500">
                                    <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4 text-green-600">
                                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-8 h-8"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" /></svg>
                                    </div>
                                    <p className="font-medium text-gray-900">All services are up to date!</p>
                                    <p className="text-sm">No renewals due in the next 30 days.</p>
                                </div>
                            ) : (
                                <div className="p-4 space-y-2">
                                    {dueServices.map(service => (
                                        <div
                                            key={service._id}
                                            onClick={() => toggleService(service._id)}
                                            className={`flex items-center gap-4 p-4 rounded-xl border transition-all cursor-pointer ${selectedServiceIds.includes(service._id)
                                                ? 'bg-blue-50 border-blue-200 shadow-sm'
                                                : 'bg-white border-gray-200 hover:border-blue-200 hover:bg-gray-50'
                                                }`}
                                        >
                                            <div className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors ${selectedServiceIds.includes(service._id) ? 'bg-blue-600 border-blue-600' : 'border-gray-300 bg-white'
                                                }`}>
                                                {selectedServiceIds.includes(service._id) && <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                                            </div>

                                            <div className="flex-1">
                                                <div className="flex justify-between items-center">
                                                    <h3 className="font-semibold text-gray-900">{service.service.name}</h3>
                                                    <span className="font-bold text-gray-900">₹{service.customPrice.toLocaleString()}</span>
                                                </div>

                                                <div className="text-xs text-gray-500 mt-1 mb-1">
                                                    <span>
                                                        {service.startDate ? new Date(service.startDate).toLocaleDateString() : 'Start'}
                                                        {' - '}
                                                        {service.endDate ? new Date(service.endDate).toLocaleDateString() : 'Never Expire'}
                                                    </span>
                                                </div>

                                                <div className="flex justify-between items-center mt-1">
                                                    <p className="text-xs text-red-500 font-medium bg-red-50 px-2 py-0.5 rounded">
                                                        Next Due: {service.nextBillingDate ? new Date(service.nextBillingDate).toLocaleDateString() : 'Immediate'}
                                                    </p>
                                                    <span className="text-xs text-gray-400 uppercase tracking-wider">{service.billingCycle}</span>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {dueServices.length > 0 && selectedServiceIds.length > 0 && (
                                <div className="p-4 bg-gray-50 border-t border-gray-200 flex justify-between items-center">
                                    <div className="text-sm">
                                        <span className="text-gray-600">Total Selection:</span>
                                        <span className="ml-2 text-xl font-bold text-blue-600">
                                            ₹{dueServices.filter(s => selectedServiceIds.includes(s._id)).reduce((a, b) => a + b.customPrice, 0).toLocaleString()}
                                            <span className="text-xs font-normal text-gray-400 ml-1">+ GST</span>
                                        </span>
                                    </div>
                                    <button
                                        onClick={handleRenewAndPay}
                                        disabled={processing}
                                        className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-lg font-medium shadow-md hover:shadow-lg transition-all transform active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        {processing ? 'Processing...' : `Pay & Renew (${selectedServiceIds.length})`}
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* INVOICES TAB */}
                {activeTab === 'invoices' && (
                    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                        {/* Pending Invoices */}
                        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                            <div className="p-4 bg-gray-50 border-b border-gray-100 font-semibold text-gray-700 flex justify-between items-center">
                                <span>Pending Invoices</span>
                                {selectedInvoices.length > 0 && (
                                    <button
                                        onClick={() => initiatePayment(invoices.filter(i => selectedInvoices.includes(i._id)))}
                                        disabled={processing}
                                        className="bg-orange-600 text-white px-4 py-1.5 rounded-full text-sm font-medium shadow hover:bg-orange-700 transition"
                                    >
                                        {processing ? '...' : `Pay Selected (${selectedInvoices.length})`}
                                    </button>
                                )}
                            </div>
                            {invoices.filter(i => i.status === 'PENDING').length === 0 ? (
                                <div className="p-8 text-center text-gray-400 text-sm">No pending invoices.</div>
                            ) : (
                                <div className="divide-y divide-gray-100">
                                    {invoices.filter(i => i.status === 'PENDING').map(inv => (
                                        <div key={inv._id} className={`p-4 flex items-center gap-4 ${selectedInvoices.includes(inv._id) ? 'bg-orange-50' : 'hover:bg-gray-50'}`}>
                                            <input
                                                type="checkbox"
                                                className="w-5 h-5 rounded border-gray-300 text-orange-600 focus:ring-orange-500 cursor-pointer"
                                                checked={selectedInvoices.includes(inv._id)}
                                                onChange={() => toggleInvoice(inv._id)}
                                            />
                                            <div className="flex-1">
                                                <div className="flex justify-between">
                                                    <span className="font-mono text-gray-700 font-medium">{inv.invoiceNumber}</span>
                                                    <span className="font-bold text-gray-900">₹{inv.totalAmount.toLocaleString()}</span>
                                                </div>
                                                <div className="flex justify-between mt-1 text-sm text-gray-500">
                                                    <span>Due: {new Date(inv.dueDate).toLocaleDateString()}</span>
                                                    <a href={`/api/invoices/download?id=${inv._id}`} target="_blank" className="text-blue-600 hover:underline">Download</a>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Paid History */}
                        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden opacity-80 hover:opacity-100 transition-opacity">
                            <div className="p-4 bg-gray-50 border-b border-gray-100 font-semibold text-gray-700">Payment History</div>
                            {invoices.filter(i => i.status === 'PAID').length === 0 ? (
                                <div className="p-8 text-center text-gray-400 text-sm">No payment history yet.</div>
                            ) : (
                                <div className="divide-y divide-gray-100">
                                    {invoices.filter(i => i.status === 'PAID').map(inv => (
                                        <div key={inv._id} className="p-4 flex justify-between items-center hover:bg-gray-50 transition">
                                            <div>
                                                <span className="font-mono text-gray-500 text-sm block">{inv.invoiceNumber}</span>
                                                <span className="text-xs text-green-600 font-bold bg-green-100 px-2 py-0.5 rounded-full mt-1 inline-block">PAID</span>
                                            </div>
                                            <div className="text-right">
                                                <span className="font-bold text-gray-700 block">₹{inv.totalAmount.toLocaleString()}</span>
                                                <a href={`/api/invoices/download?id=${inv._id}`} target="_blank" className="text-xs text-blue-500 hover:text-blue-700">Receipt</a>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}
