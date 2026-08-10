import PDFDocument from 'pdfkit';
import { ChallanService } from './challan.service.js';

export class PdfService {
  static async generateChallanPdf(challanId: string): Promise<Buffer> {
    const challan = await ChallanService.getChallanById(challanId);

    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 40, size: 'A4' });
      const buffers: Buffer[] = [];

      doc.on('data', (buffer) => buffers.push(buffer));
      doc.on('end', () => resolve(Buffer.concat(buffers)));
      doc.on('error', (err: any) => reject(err));

      // Header Banner
      doc.rect(40, 40, 515, 60).fill('#1e1b4b');

      doc.fillColor('#ffffff').fontSize(20).font('Helvetica-Bold').text('FlowERP OPERATIONS', 55, 52);
      doc.fontSize(9).font('Helvetica').text('Wholesale & Industrial Distribution Services', 55, 76);

      doc.fillColor('#ffffff').fontSize(14).font('Helvetica-Bold').text('DELIVERY CHALLAN', 380, 55, { align: 'right' });
      doc.fontSize(10).font('Helvetica').text(`# ${challan.challanNumber}`, 380, 75, { align: 'right' });

      // Metadata block
      doc.fillColor('#334155').fontSize(9).font('Helvetica');
      let y = 120;

      // Left Column: Customer Details
      doc.font('Helvetica-Bold').fontSize(11).fillColor('#0f172a').text('CONSIGNEE / BILLED TO:', 40, y);
      y += 16;
      doc.font('Helvetica-Bold').fontSize(10).fillColor('#1e293b').text(challan.customer.businessName, 40, y);
      y += 14;
      doc.font('Helvetica').fontSize(9).fillColor('#475569').text(`Attn: ${challan.customer.name}`, 40, y);
      y += 12;
      doc.text(`Phone: ${challan.customer.phone}`, 40, y);
      y += 12;
      if (challan.customer.email) {
        doc.text(`Email: ${challan.customer.email}`, 40, y);
        y += 12;
      }
      if (challan.customer.gstNumber) {
        doc.text(`GSTIN: ${challan.customer.gstNumber}`, 40, y);
        y += 12;
      }
      doc.text(`Address: ${challan.customer.address}`, 40, y, { width: 220 });

      // Right Column: Challan Details
      let rightY = 120;
      doc.font('Helvetica-Bold').fontSize(11).fillColor('#0f172a').text('CHALLAN METADATA:', 340, rightY);
      rightY += 16;
      doc.font('Helvetica').fontSize(9).fillColor('#475569');
      doc.text(`Status: `, 340, rightY, { continued: true });
      doc.font('Helvetica-Bold').fillColor(challan.status === 'CONFIRMED' ? '#15803d' : '#b45309').text(challan.status);
      rightY += 14;
      doc.font('Helvetica').fillColor('#475569').text(`Date Created: ${new Date(challan.createdAt).toLocaleDateString('en-IN')}`, 340, rightY);
      rightY += 14;
      if (challan.confirmedAt) {
        doc.text(`Date Confirmed: ${new Date(challan.confirmedAt).toLocaleDateString('en-IN')}`, 340, rightY);
        rightY += 14;
      }
      doc.text(`Created By: ${challan.createdBy.name} (${challan.createdBy.role})`, 340, rightY);
      rightY += 14;
      if (challan.notes) {
        doc.text(`Notes: ${challan.notes}`, 340, rightY, { width: 200 });
      }

      // Line items table
      const tableTop = Math.max(y + 30, rightY + 30);
      doc.rect(40, tableTop, 515, 22).fill('#f1f5f9');

      doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(9);
      doc.text('SR', 45, tableTop + 6);
      doc.text('PRODUCT / SKU', 75, tableTop + 6);
      doc.text('QTY', 330, tableTop + 6, { align: 'right', width: 40 });
      doc.text('UNIT PRICE (₹)', 385, tableTop + 6, { align: 'right', width: 75 });
      doc.text('TOTAL (₹)', 470, tableTop + 6, { align: 'right', width: 75 });

      let itemY = tableTop + 26;
      doc.font('Helvetica').fontSize(9).fillColor('#334155');

      challan.items.forEach((item, index) => {
        if (index % 2 === 1) {
          doc.rect(40, itemY - 4, 515, 20).fill('#f8fafc');
        }
        doc.fillColor('#334155');
        doc.text(String(index + 1), 45, itemY);
        doc.font('Helvetica-Bold').text(item.productNameSnapshot, 75, itemY, { width: 240 });
        doc.font('Helvetica').fontSize(8).fillColor('#64748b').text(`SKU: ${item.skuSnapshot}`, 75, itemY + 10);
        doc.fontSize(9).fillColor('#334155');

        doc.text(String(item.quantity), 330, itemY, { align: 'right', width: 40 });
        doc.text(`₹${item.unitPriceSnapshot.toFixed(2)}`, 385, itemY, { align: 'right', width: 75 });
        doc.font('Helvetica-Bold').text(`₹${item.lineTotal.toFixed(2)}`, 470, itemY, { align: 'right', width: 75 });
        doc.font('Helvetica');

        itemY += 24;
      });

      // Totals section
      const totalsY = itemY + 10;
      doc.moveTo(40, totalsY).lineTo(555, totalsY).strokeColor('#cbd5e1').stroke();

      let summaryY = totalsY + 10;
      doc.font('Helvetica').fontSize(9).fillColor('#475569');
      doc.text('Total Quantity:', 330, summaryY, { align: 'right', width: 130 });
      doc.font('Helvetica-Bold').text(String(challan.totalQuantity), 470, summaryY, { align: 'right', width: 75 });

      summaryY += 16;
      doc.font('Helvetica').text('Subtotal:', 330, summaryY, { align: 'right', width: 130 });
      doc.font('Helvetica-Bold').text(`₹${challan.subTotal.toFixed(2)}`, 470, summaryY, { align: 'right', width: 75 });

      summaryY += 16;
      doc.font('Helvetica').text(`GST (${challan.taxRate}%):`, 330, summaryY, { align: 'right', width: 130 });
      doc.font('Helvetica-Bold').text(`₹${challan.taxAmount.toFixed(2)}`, 470, summaryY, { align: 'right', width: 75 });

      summaryY += 18;
      doc.rect(320, summaryY - 4, 235, 24).fill('#e0e7ff');
      doc.fillColor('#1e1b4b').font('Helvetica-Bold').fontSize(11);
      doc.text('GRAND TOTAL:', 330, summaryY + 2, { align: 'right', width: 130 });
      doc.text(`₹${challan.grandTotal.toFixed(2)}`, 470, summaryY + 2, { align: 'right', width: 75 });

      // Signatures
      const footerY = 720;
      doc.fontSize(8).fillColor('#64748b').font('Helvetica');
      doc.text('Terms & Conditions: Goods once dispatched are subject to standard inspection.', 40, footerY);
      doc.text('Authorized Signatory', 430, footerY + 30, { align: 'center', width: 120 });
      doc.moveTo(430, footerY + 28).lineTo(550, footerY + 28).strokeColor('#94a3b8').stroke();

      doc.end();
    });
  }
}
