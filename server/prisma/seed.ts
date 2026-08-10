import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting FlowERP database seeding with realistic enterprise data...');

  // 1. Clean existing records in proper dependency order
  await prisma.challanItem.deleteMany();
  await prisma.inventoryMovement.deleteMany();
  await prisma.challan.deleteMany();
  await prisma.customerFollowUp.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.product.deleteMany();
  await prisma.user.deleteMany();

  console.log('🧹 Cleaned up existing database records.');

  // 2. Create Demo Users with hashed passwords
  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash('DemoPass@123', salt);
  const adminPasswordHash = await bcrypt.hash('Admin@123', salt);
  const salesPasswordHash = await bcrypt.hash('Sales@123', salt);
  const warehousePasswordHash = await bcrypt.hash('Warehouse@123', salt);
  const accountsPasswordHash = await bcrypt.hash('Accounts@123', salt);

  const admin = await prisma.user.create({
    data: {
      name: 'Vikramaditya Mehta',
      email: 'admin@flowerp.com',
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
    },
  });

  const sales = await prisma.user.create({
    data: {
      name: 'Pooja Sharma',
      email: 'sales@flowerp.com',
      passwordHash: salesPasswordHash,
      role: 'SALES',
    },
  });

  const warehouse = await prisma.user.create({
    data: {
      name: 'Ramesh Patel',
      email: 'warehouse@flowerp.com',
      passwordHash: warehousePasswordHash,
      role: 'WAREHOUSE',
    },
  });

  const accounts = await prisma.user.create({
    data: {
      name: 'Suresh Iyer',
      email: 'accounts@flowerp.com',
      passwordHash: accountsPasswordHash,
      role: 'ACCOUNTS',
    },
  });

  console.log('✅ Created 4 Demo Users (Admin, Sales, Warehouse, Accounts).');

  // 3. Create Realistic Customers
  const customer1 = await prisma.customer.create({
    data: {
      name: 'Rajesh Khandelwal',
      businessName: 'Khandelwal Electrical & Engineering Co.',
      email: 'rajesh@khandelwalelec.com',
      phone: '+91 98201 45872',
      gstNumber: '27AABCK1234F1Z8',
      customerType: 'WHOLESALE',
      address: 'Plot 42, MIDC Industrial Area, Andheri East, Mumbai, Maharashtra 400093',
      status: 'ACTIVE',
      followUpDate: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000), // in 4 days
      notes: 'Key distributor for Western Region. Prefers monthly bulk dispatches.',
    },
  });

  const customer2 = await prisma.customer.create({
    data: {
      name: 'Anita Deshmukh',
      businessName: 'Deshmukh Power Infra Projects Pvt Ltd',
      email: 'anita.d@deshmukhpower.in',
      phone: '+91 94220 89123',
      gstNumber: '27AAECD5678G2Z1',
      customerType: 'DISTRIBUTOR',
      address: 'Survey No. 118, Pune-Nagar Road, Wagholi, Pune, Maharashtra 412207',
      status: 'ACTIVE',
      followUpDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
      notes: 'EPC contractor executing substations. Regular requirement for MCBs and armored cables.',
    },
  });

  const customer3 = await prisma.customer.create({
    data: {
      name: 'Karthik Narayanan',
      businessName: 'Southern Automation & Controls',
      email: 'karthik@southcontrols.co.in',
      phone: '+91 98840 33412',
      gstNumber: '33AABCS9812M1ZC',
      customerType: 'WHOLESALE',
      address: '14, Industrial Estate, Guindy, Chennai, Tamil Nadu 600032',
      status: 'ACTIVE',
      followUpDate: null,
      notes: 'Industrial panel builder. High volume sensor and relay requirements.',
    },
  });

  const customer4 = await prisma.customer.create({
    data: {
      name: 'Mohit Agarwal',
      businessName: 'Agarwal Hardware & Electrical Stores',
      email: 'mohit.agarwal88@gmail.com',
      phone: '+91 97110 54321',
      gstNumber: '07AAXPA3412K1Z9',
      customerType: 'RETAIL',
      address: 'Shop 12, Bhagirath Palace, Chandni Chowk, Delhi 110006',
      status: 'LEAD',
      followUpDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000),
      notes: 'Looking for 100 units of LED high bay lights. Follow-up scheduled for price quotation negotiation.',
    },
  });

  const customer5 = await prisma.customer.create({
    data: {
      name: 'Harsh Vardhan',
      businessName: 'Vardhan Switchgears & Cables',
      email: 'vardhan@vardhanelec.com',
      phone: '+91 98250 11987',
      gstNumber: '24AAACV1122J1Z3',
      customerType: 'DISTRIBUTOR',
      address: 'GIDC Industrial Estate, Makarpura, Vadodara, Gujarat 390010',
      status: 'INACTIVE',
      followUpDate: null,
      notes: 'Account temporarily paused pending credit limit revision.',
    },
  });

  console.log('✅ Created 5 Realistic Customers across diverse states.');

  // 4. Create Follow-Up notes
  await prisma.customerFollowUp.create({
    data: {
      customerId: customer1.id,
      notes: 'Called regarding Q3 delivery schedule. Client requested early dispatch for Schneider MCBs.',
      nextFollowUpDate: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000),
      status: 'COMPLETED',
      createdById: sales.id,
    },
  });

  await prisma.customerFollowUp.create({
    data: {
      customerId: customer4.id,
      notes: 'Shared product catalog and price list for LED Bay Luminaires. Client requested 5% bulk discount.',
      nextFollowUpDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000),
      status: 'IN_PROGRESS',
      createdById: sales.id,
    },
  });

  // 5. Create Products with realistic SKUs and categories
  const prod1 = await prisma.product.create({
    data: {
      name: 'Schneider Electric 32A 4-Pole MCB Acti9',
      sku: 'SCH-MCB-4P-32A',
      category: 'Switchgear',
      unitPrice: 1450.0,
      currentStock: 120,
      minStockAlert: 25,
      location: 'Rack A-04',
    },
  });

  const prod2 = await prisma.product.create({
    data: {
      name: 'Havells 3-Core 2.5 sq mm Copper Armored Cable (100m Roll)',
      sku: 'HAV-CAB-3C-2.5MM',
      category: 'Industrial Cables',
      unitPrice: 6800.0,
      currentStock: 45,
      minStockAlert: 15,
      location: 'Floor Zone B-01',
    },
  });

  const prod3 = await prisma.product.create({
    data: {
      name: 'Siemens 3TF 3-Pole Power Contactor 45A 220V AC',
      sku: 'SIE-CON-3P-45A',
      category: 'Switchgear',
      unitPrice: 3250.0,
      currentStock: 8, // Low stock on purpose for testing!
      minStockAlert: 12,
      location: 'Rack A-11',
    },
  });

  const prod4 = await prisma.product.create({
    data: {
      name: 'Omron Inductive Proximity Sensor M18 PNP NO (E2E-X5ME1)',
      sku: 'OMR-SEN-M18-PNP',
      category: 'Automation & Sensors',
      unitPrice: 1850.0,
      currentStock: 60,
      minStockAlert: 20,
      location: 'Bin S-02',
    },
  });

  const prod5 = await prisma.product.create({
    data: {
      name: 'Philips 150W IP65 High Bay Industrial LED Fixture',
      sku: 'PHI-LED-HB-150W',
      category: 'Lighting & Fixtures',
      unitPrice: 4200.0,
      currentStock: 4, // Low stock on purpose!
      minStockAlert: 10,
      location: 'Rack L-08',
    },
  });

  const prod6 = await prisma.product.create({
    data: {
      name: 'L&T 63A 4P Changeover Switch (Enclosed)',
      sku: 'LNT-COS-4P-63A',
      category: 'Power Distribution',
      unitPrice: 5100.0,
      currentStock: 35,
      minStockAlert: 10,
      location: 'Rack P-03',
    },
  });

  console.log('✅ Created 6 Products with realistic specifications & 2 low-stock flags.');

  // 6. Create Initial Stock IN Inventory Movements
  const productsList = [
    { prod: prod1, qty: 120 },
    { prod: prod2, qty: 45 },
    { prod: prod3, qty: 8 },
    { prod: prod4, qty: 60 },
    { prod: prod5, qty: 4 },
    { prod: prod6, qty: 35 },
  ];

  for (const item of productsList) {
    await prisma.inventoryMovement.create({
      data: {
        productId: item.prod.id,
        type: 'IN',
        quantity: item.qty,
        reason: 'Initial warehouse intake & procurement shipment',
        referenceType: 'RESTOCK',
        createdById: warehouse.id,
      },
    });
  }

  // 7. Create a Confirmed Challan with snapshot data and corresponding OUT movements
  const challan1Items = [
    { prod: prod1, qty: 10 },
    { prod: prod2, qty: 2 },
  ];

  const subTotal1 = 10 * prod1.unitPrice + 2 * prod2.unitPrice; // 14500 + 13600 = 28100
  const taxAmount1 = (subTotal1 * 18) / 100;
  const grandTotal1 = subTotal1 + taxAmount1;

  const challan1 = await prisma.challan.create({
    data: {
      challanNumber: 'CH-2026-00001',
      customerId: customer1.id,
      status: 'CONFIRMED',
      totalQuantity: 12,
      subTotal: subTotal1,
      taxRate: 18.0,
      taxAmount: taxAmount1,
      grandTotal: grandTotal1,
      notes: 'Delivered via SafeExpress Cargo tracking #SE889102',
      createdById: sales.id,
      confirmedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      items: {
        create: challan1Items.map((ci) => ({
          productId: ci.prod.id,
          productNameSnapshot: ci.prod.name,
          skuSnapshot: ci.prod.sku,
          unitPriceSnapshot: ci.prod.unitPrice,
          quantity: ci.qty,
          lineTotal: ci.prod.unitPrice * ci.qty,
        })),
      },
    },
  });

  // Deduct stock for confirmed challan and log OUT movements
  for (const ci of challan1Items) {
    await prisma.inventoryMovement.create({
      data: {
        productId: ci.prod.id,
        type: 'OUT',
        quantity: ci.qty,
        reason: `Sales delivery via Challan ${challan1.challanNumber}`,
        referenceType: 'CHALLAN_CONFIRMATION',
        referenceId: challan1.id,
        createdById: sales.id,
      },
    });
  }

  // 8. Create a Draft Challan (no stock deducted)
  const challan2Items = [
    { prod: prod4, qty: 5 },
    { prod: prod6, qty: 2 },
  ];

  const subTotal2 = 5 * prod4.unitPrice + 2 * prod6.unitPrice; // 9250 + 10200 = 19450
  const taxAmount2 = (subTotal2 * 18) / 100;
  const grandTotal2 = subTotal2 + taxAmount2;

  await prisma.challan.create({
    data: {
      challanNumber: 'CH-2026-00002',
      customerId: customer2.id,
      status: 'DRAFT',
      totalQuantity: 7,
      subTotal: subTotal2,
      taxRate: 18.0,
      taxAmount: taxAmount2,
      grandTotal: grandTotal2,
      notes: 'Pending purchase order verification from client.',
      createdById: sales.id,
      items: {
        create: challan2Items.map((ci) => ({
          productId: ci.prod.id,
          productNameSnapshot: ci.prod.name,
          skuSnapshot: ci.prod.sku,
          unitPriceSnapshot: ci.prod.unitPrice,
          quantity: ci.qty,
          lineTotal: ci.prod.unitPrice * ci.qty,
        })),
      },
    },
  });

  console.log('✅ Created Challans (1 Confirmed with snapshots & stock movements, 1 Draft).');
  console.log('🎉 FlowERP Database Seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
