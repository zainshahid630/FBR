"use client";

import React, { useState, useEffect, useRef } from "react";
import DashboardShell from "@/components/DashboardShell";
import { useParams, useRouter } from "next/navigation";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import { QRCodeSVG } from "qrcode.react";
import styles from "./Invoice.module.css";
import UserDashboard from "@/components/UserDashboard";

export default function DetailInvoice() {
  const params = useParams();
  const router = useRouter();
  const [invoiceData, setInvoiceData] = useState<any>(null);
  const [sellerData, setSellerData] = useState<any>(null);
  const [customerData, setCustomerData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const invoiceRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        const resSeller = await fetch("/api/settings/");
        const jsonSeller = await resSeller.json();
        setSellerData(jsonSeller.settings);

        const resInvoice = await fetch(`/api/invoices/${params.id}`);
        const jsonInvoice = await resInvoice.json();
        setInvoiceData(jsonInvoice);

        if (jsonInvoice.invoice?.customer_id) {
          const resCustomer = await fetch(`/api/customers/${jsonInvoice.invoice.customer_id}`);
          const jsonCustomer = await resCustomer.json();
          setCustomerData(jsonCustomer.customer);
        }

        setLoading(false);
      } catch (err) {
        console.error("Error fetching data:", err);
        setError("Failed to load invoice data");
        setLoading(false);
      }
    }
    fetchData();
  }, [params.id]);

  const calculateTotals = () => {
    if (!invoiceData?.items) return { subtotal: 0, gstAmount: 0, extraTaxAmount: 0, total: 0 };

    const gstPercent = parseFloat(invoiceData.invoice.gst_percent) || 0;
    const extraTax = parseFloat(invoiceData.invoice.extra_tax) || 0;

    const items = invoiceData.items.map((item: any) => {
      const quantity = parseFloat(item.quantity) || 0;
      const unitPrice = parseFloat(item.unit_price) || 0;
      const amountExclTax = quantity * unitPrice;
      const salesTax = amountExclTax * (gstPercent / 100);
      const totalInclTax = amountExclTax + salesTax;
      return { ...item, amountExclTax, salesTax, totalInclTax };
    });

    const subtotal = items.reduce((sum: number, item: any) => sum + item.amountExclTax, 0);
    const gstAmount = items.reduce((sum: number, item: any) => sum + item.salesTax, 0);
    const extraTaxAmount = extraTax;
    const total = subtotal + gstAmount + extraTaxAmount;

    return { items, subtotal, gstAmount, extraTaxAmount, total };
  };

  const handleDownloadPDF = async () => {
    if (invoiceRef.current) {
      try {
        const canvas = await html2canvas(invoiceRef.current, { scale: 2 });
        const imgData = canvas.toDataURL("image/png");
        const pdf = new jsPDF("p", "mm", "a4");
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
        pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);
        pdf.save(`invoice_${invoiceData.invoice.invoice_no}.pdf`);
      } catch (err) {
        console.error("PDF generation error:", err);
        alert("Failed to generate PDF");
      }
    }
  };

  const handleMarkVerified = async () => {
    // alert("hello")
    console.log("Conss")
    try {
      const response = await fetch(`/api/invoices/${params.id}/verified`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_verified: true }),
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok) {
        console.log(data,'response' )

        setInvoiceData((prev: any) => ({
          ...prev,
          invoice: { ...prev.invoice, is_verified: data.verified },
        }));
        alert("Invoice marked as verified");
      } else {
        throw new Error("Failed to verify invoice");
      }
    } catch (err) {
      console.error("Error verifying invoice:", err);
      alert("Failed to verify invoice");
    }
  };

  const handleSendWhatsApp = async () => {
    if (!customerData?.phone) {
      alert("Customer phone number not available");
      return;
    }

    try {
      // First generate PDF
      const canvas = await html2canvas(invoiceRef.current!, { scale: 2 });
      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF("p", "mm", "a4");
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);
      const pdfBlob = pdf.output("blob");

      // Convert to base64
      const reader = new FileReader();
      reader.readAsDataURL(pdfBlob);
      reader.onloadend = async () => {
        const base64data = reader.result?.toString().split(",")[1];
        
        // Send to WhatsApp API (you'll need to implement this endpoint)
        const response = await fetch("/api/send-whatsapp", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            phone: customerData.phone,
            invoiceNo: invoiceData.invoice.invoice_no,
            pdf: base64data,
          }),
        });

        if (response.ok) {
          alert("Invoice sent via WhatsApp");
        } else {
          throw new Error("Failed to send WhatsApp message");
        }
      };
    } catch (err) {
      console.error("Error sending WhatsApp:", err);
      alert("Failed to send invoice via WhatsApp");
    }
  };

  const handleEditInvoice = () => {
    router.push(`/invoices/edit/${params.id}`);
  };

  const handleDeleteInvoice = async () => {
    if (!confirm("Are you sure you want to delete this invoice?")) return;

    try {
      const response = await fetch(`/api/invoices/${params.id}/delete`, {
        method: "POST",
      });
      if (response.ok) {
        alert("Invoice deleted successfully");
        // router.push("/invoices");
      } else {
        throw new Error("Failed to delete invoice");
      }
    } catch (err) {
      console.error("Error deleting invoice:", err);
      alert("Failed to delete invoice");
    }
  };


  const handleFbrSubission = async () => {
    if (!confirm("Are you sure you want to delete this invoice?")) return;

    try {
      const response = await fetch(`/api/invoices/${params.id}/fbr-submit`, {
        method: "POST",
      });
      if (response.ok) {
        alert("Invoice fbr-submit successfully");
        // router.push("/invoices");
      } else {
        throw new Error("Failed to delete invoice");
      }
    } catch (err) {
      console.error("Error deleting invoice:", err);
      alert("Failed to delete invoice");
    }
  };


  const handleMarkedAsPaid = async () => {
    if (!confirm("Are you sure you want to Paid this invoice?")) return;

    try {
      const response = await fetch(`/api/invoices/${params.id}/paid`, {
        method: "POST",
      });
      if (response.ok) {
        alert("Invoice fbr-submit successfully");
        // router.push("/invoices");
      } else {
        throw new Error("Failed to delete invoice");
      }
    } catch (err) {
      console.error("Error deleting invoice:", err);
      alert("Failed to delete invoice");
    }
  };

  if (loading) return <div className="text-center text-gray-500">Loading...</div>;

  if (error || !invoiceData || !sellerData || !customerData)
    return <div className="text-center text-red-500">{error || "Data not found"}</div>;

  const { items, subtotal, gstAmount, extraTaxAmount, total } = calculateTotals();

  return (
    <UserDashboard>
      <div className="flex justify-center p-6 bg-gradient-to-br from-[#f4f7fa] to-[#dfe6e9] min-h-screen">
        <div ref={invoiceRef} className={styles.invoiceContainer}>
          {/* Header */}
          <div className={styles.invoiceHeader}>
            <img
              src={sellerData.logo || "https://via.placeholder.com/100x30?text=Logo"}
              alt="Company Logo"
            />
            <h1>INvoice</h1>
            <p>
              Invoice #{invoiceData.invoice.invoice_no} | Date:{" "}
              {new Date(invoiceData.invoice.date_created).toLocaleDateString("en-US", {
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
              {invoiceData.invoice.is_verified && (
                <span className="ml-4 text-green-600 font-semibold">[Verified]</span>
              )}
            </p>
          </div>

          {/* Invoice Details */}
          <div className={styles.invoiceDetails}>
            <div>
              <h3>From:</h3>
              <p>
                {sellerData.business_name}
                <br />
                {sellerData.address}
                <br />
                Email: {sellerData.email || "N/A"}
                <br />
                Phone: {sellerData.phone || "N/A"}
                <br />
                GST No: {sellerData.gst || "N/A"}
                <br />
                NTN No: {sellerData.ntn || "N/A"}
              </p>
            </div>
            <div>
              <h3>Billed To:</h3>
              <p>
                {customerData.name}
                <br />
                {customerData.business_name}
                <br />
                {customerData.address}
                <br />
                Email: {customerData.email || "N/A"}
                <br />
                Phone: {customerData.phone || "N/A"}
              </p>
            </div>
          </div>

          {/* Items Table */}
          <table className={styles.itemsTable}>
            <thead>
              <tr>
                <th>Description</th>
                <th>Unit</th>
                <th>Qty</th>
                <th>Rate</th>
                <th>Amount Excl. Tax</th>
                <th>Rate %</th>
                <th>Sales Tax</th>
                <th>Total Incl. Tax</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item: any, index: number) => (
                <tr key={index}>
                  <td>{item.name}</td>
                  <td>{invoiceData.invoice.uom || "N/A"}</td>
                  <td>{item.quantity}</td>
                  <td>Rs {parseFloat(item.unit_price)}</td>
                  <td>Rs {item.amountExclTax}</td>
                  <td>{invoiceData.invoice.gst_percent}%</td>
                  <td>Rs {item.salesTax}</td>
                  <td>Rs {item.totalInclTax}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Summary */}
          <div className={styles.summary}>
            <p>Subtotal: Rs {subtotal}</p>
            <p>Tax ({invoiceData.invoice.gst_percent}%): Rs {gstAmount}</p>
            <p>Extra Tax: Rs {extraTaxAmount}</p>
            <p className={styles.total}>Total: Rs {total}</p>
          </div>

          {/* QR Code and FBR Logo */}
          <div className={styles.qrFbrContainer}>
            <div className={styles.qrCode}>
              <div>
                <QRCodeSVG
                  value={`https://www.yoursoftware.com/pay/invoice-${invoiceData.invoice.invoice_no}`}
                  size={80}
                  bgColor="#ffffff"
                  fgColor="#2c3e50"
                  level="H"
                />
              </div>
              <p>Scan to View on web</p>
            </div>
            <div className={styles.fbrLogo}>
              <img
                src="https://via.placeholder.com/80x80?text=FBR+Logo"
                alt="FBR Logo"
              />
              <p>FBR Approved</p>
            </div>
          </div>

          {/* Footer */}
          <div className={styles.invoiceFooter}>
            <p>Innovative Invoice Software v2.0</p>
            <p>Like this? Contact us!</p>
            <p>
              Email:{" "}
              <a href={`mailto:${sellerData.email || "support@yoursoftware.com"}`}>
                {sellerData.email || "support@yoursoftware.com"}
              </a>{" "}
              | Phone: {sellerData.phone || "+1 (555) 123-4567"}
            </p>
            <p>
              Visit: <a href="https://www.yoursoftware.com">www.yoursoftware.com</a> | X: @YourSoftware
            </p>
            <p>Beyond Imagination Invoicing!</p>
          </div>
             {/* Action Buttons */}

        </div>
        <div className="mt-6 text-center space-x-4">
          <button
            onClick={handleDownloadPDF}
            className="px-6 mt-4 py-2 bg-gradient-to-r from-[#e74c3c] to-[#c0392b] text-white font-semibold rounded-lg shadow-md hover:from-[#c0392b] hover:to-[#e74c3c] transition duration-200"
          >
            Download PDF
          </button>
          {!invoiceData.invoice.is_verified ? (
            <button
              onClick={()=>{handleMarkVerified()}}
              className="px-6 mt-4 py-2 bg-gradient-to-r from-[#2ecc71] to-[#27ae60] text-white font-semibold rounded-lg shadow-md hover:from-[#27ae60] hover:to-[#2ecc71] transition duration-200"
            >
              Mark as Verified
            </button>
                ) 
              :
           ( <button
            onClick={()=>{handleMarkVerified()}}
            className="px-6 mt-4 py-2 bg-gradient-to-r from-[#2ecc71] to-[#27ae60] text-white font-semibold rounded-lg shadow-md hover:from-[#27ae60] hover:to-[#2ecc71] transition duration-200"
          >
            Mark as  Un-Verified
          </button>
              ) }
          <button
            onClick={handleSendWhatsApp}
            className="px-6 mt-4 py-2 bg-gradient-to-r from-[#25D366] to-[#128C7E] text-white font-semibold rounded-lg shadow-md hover:from-[#128C7E] hover:to-[#25D366] transition duration-200"
          >
            Send via WhatsApp
          </button>
          <button
            onClick={handleEditInvoice}
            className="px-6 mt-4 py-2 bg-gradient-to-r from-[#3498db] to-[#2980b9] text-white font-semibold rounded-lg shadow-md hover:from-[#2980b9] hover:to-[#3498db] transition duration-200"
          >
            Edit Invoice
          </button>
          <button
            onClick={handleDeleteInvoice}
            className="px-6 mt-4 py-2 bg-gradient-to-r from-[#e67e22] to-[#d35400] text-white font-semibold rounded-lg shadow-md hover:from-[#d35400] hover:to-[#e67e22] transition duration-200"
          >
            Delete Invoice
          </button>

          <button
            onClick={handleFbrSubission}
            className="px-6 mt-4 py-2 bg-gradient-to-r from-[#e67e22] to-[#d35400] text-white font-semibold rounded-lg shadow-md hover:from-[#d35400] hover:to-[#e67e22] transition duration-200"
          >
            Send to FBR
          </button>

          <button
            onClick={handleMarkedAsPaid}
            className="px-6 mt-4 py-2 bg-gradient-to-r from-[#e67e22] to-[#d35400] text-white font-semibold rounded-lg shadow-md hover:from-[#d35400] hover:to-[#e67e22] transition duration-200"
          >
            Mark as Paid
          </button>
        </div>
     
      </div>
    </UserDashboard>
  );
}