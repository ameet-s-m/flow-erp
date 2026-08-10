import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Challan } from '../types';
import { formatDate } from './formatters';

export function exportChallanPdfClient(challan: Challan) {
  const doc = new jsPDF();

  // Header Banner
  doc.setFillColor(30, 27, 75); // Dark Indigo
  doc.rect(14, 14, 182, 22, 'F');

  doc.setFontSize(14);
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.text('FlowERP OPERATIONS', 20, 24);

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.text('Wholesale & Distribution Delivery Challan', 20, 31);

  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text(`# ${challan.challanNumber}`, 190, 26, { align: 'right' });

  // Consignee Information
  doc.setTextColor(30, 41, 59);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('CONSIGNEE / BILLED TO:', 14, 46);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text(challan.customer.businessName, 14, 53);

  doc.setFont('helvetica', 'normal');
  doc.text(`Attn: ${challan.customer.name}`, 14, 58);
  doc.text(`Phone: ${challan.customer.phone}`, 14, 63);
  if (challan.customer.gstNumber) {
    doc.text(`GSTIN: ${challan.customer.gstNumber}`, 14, 68);
  }
  doc.text(`Address: ${challan.customer.address}`, 14, 73, { maxWidth: 85 });

  // Challan Info (Right side)
  doc.setFont('helvetica', 'bold');
  doc.text('METADATA:', 120, 46);

  doc.setFont('helvetica', 'normal');
  doc.text(`Status: ${challan.status}`, 120, 53);
  doc.text(`Date Created: ${formatDate(challan.createdAt)}`, 120, 58);
  if (challan.confirmedAt) {
    doc.text(`Date Confirmed: ${formatDate(challan.confirmedAt)}`, 120, 63);
  }
  doc.text(`Created By: ${challan.createdBy.name} (${challan.createdBy.role})`, 120, 68);
  if (challan.notes) {
    doc.text(`Notes: ${challan.notes}`, 120, 73, { maxWidth: 75 });
  }

  // Items Table
  const tableData = challan.items.map((item, index) => [
    index + 1,
    `${item.productNameSnapshot}\n(SKU: ${item.skuSnapshot})`,
    item.quantity,
    `INR ${item.unitPriceSnapshot.toFixed(2)}`,
    `INR ${item.lineTotal.toFixed(2)}`,
  ]);

  autoTable(doc, {
    startY: 86,
    head: [['#', 'Item Description & SKU', 'Qty', 'Unit Price', 'Line Total']],
    body: tableData,
    theme: 'grid',
    headStyles: {
      fillColor: [79, 70, 229],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 9,
    },
    bodyStyles: {
      fontSize: 8,
      textColor: [51, 65, 85],
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 90 },
      2: { cellWidth: 18, halign: 'right' },
      3: { cellWidth: 32, halign: 'right' },
      4: { cellWidth: 32, halign: 'right' },
    },
  });

  const finalY = (doc as any).lastAutoTable.finalY || 150;

  // Summary Totals
  doc.setFont('helvetica', 'normal');
  doc.text(`Total Quantity: ${challan.totalQuantity}`, 130, finalY + 10);
  doc.text(`Subtotal: INR ${challan.subTotal.toFixed(2)}`, 130, finalY + 16);
  doc.text(`GST (${challan.taxRate}%): INR ${challan.taxAmount.toFixed(2)}`, 130, finalY + 22);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(79, 70, 229);
  doc.text(`Grand Total: INR ${challan.grandTotal.toFixed(2)}`, 130, finalY + 30);

  // Footer
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.setFont('helvetica', 'normal');
  doc.text('This is a computer-generated delivery challan generated via FlowERP Portal.', 14, 280);

  doc.save(`${challan.challanNumber}.pdf`);
}
